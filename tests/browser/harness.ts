import { readFileSync } from 'node:fs';
import { chromium, type Browser, type BrowserContextOptions, type Locator, type Page } from 'playwright';
import { preview, type PreviewServer } from 'vite';
import { afterAll, afterEach, beforeAll, beforeEach, expect } from 'vitest';
import { exifSegment, insertIntoJpeg, type ExifInput } from '../../src/lib/exifWriter';
import * as fx from '../fixtures';

export const LAPTOP = { viewport: { width: 1366, height: 768 } };
export const PHONE = { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true };

type File = [name: string, bytes: Uint8Array];

/** A JPEG with the given metadata. Without any, it is a plain picture. */
export const photo = (exif?: ExifInput) => (exif ? insertIntoJpeg(fx.plainJpeg(), exifSegment(exif)) : fx.plainJpeg());
/** Three photos that rate high, low and nothing found. */
export const THREE: File[] = [
  ['holiday-with-sam.jpg', photo(fx.fullExif)],
  ['edited.jpg', photo({ ifd0: { 0x0131: 'Editor 9' } })],
  ['plain.jpg', photo()],
];

/** Opens the built app in Chrome before each test, and fails the test on any page error. `saved` is what an earlier visit stored. */
export function openApp(options: BrowserContextOptions = LAPTOP, saved?: object) {
  let server: PreviewServer;
  let browser: Browser;
  const app = {
    page: undefined as unknown as Page,
    requests: [] as string[],
    errors: [] as string[],
    origin: 'http://localhost:4319/',
    add: (...files: File[]) =>
      app.page.setInputFiles('input[type=file]', files.map(([name, b]) => ({ name, mimeType: '', buffer: Buffer.from(b) }))),
    /** Waits until every photo has been checked. */
    checked: () => app.page.waitForFunction(() => !document.querySelector('[aria-busy="true"]')),
    /** Waits until an opened photo has finished its entrance, so that things can be measured. */
    revealed: () => app.page.locator('[data-reveal="false"]').waitFor(),
    /** Settings, or whichever panel is open. */
    get panel() {
      return app.page.getByRole('dialog');
    },
    button: (name: string | RegExp) => app.page.getByRole('button', { name, exact: typeof name === 'string' }),
    hash: () => app.page.evaluate(() => location.hash),
    focused: () => app.page.evaluate(() => document.activeElement?.textContent ?? ''),
    async downloaded(button: Locator) {
      const [file] = await Promise.all([app.page.waitForEvent('download'), button.click()]);
      return { name: file.suggestedFilename(), bytes: new Uint8Array(readFileSync(await file.path())) };
    },
  };

  beforeAll(async () => {
    server = await preview({ preview: { port: 4319, strictPort: true }, logLevel: 'silent' });
    browser = await chromium.launch({ channel: 'chrome' });
  });
  afterAll(async () => {
    await browser?.close();
    await server?.close();
  });
  beforeEach(async () => {
    app.requests.length = app.errors.length = 0;
    const context = await browser.newContext(options);
    if (saved) await context.addInitScript((s) => localStorage.setItem('raaz-faash', s), JSON.stringify(saved));
    app.page = await context.newPage();
    app.page.on('request', (r) => app.requests.push(r.url()));
    app.page.on('console', (m) => m.type() === 'error' && app.errors.push(m.text()));
    app.page.on('pageerror', (e) => app.errors.push(String(e)));
    await app.page.goto(app.origin);
    await app.page.getByRole('heading', { level: 1 }).waitFor();
    await app.page.waitForTimeout(100); // for the listeners, which are added after the first paint
  });
  afterEach(async () => {
    await app.page.context().close();
    expect(app.errors).toEqual([]);
  });
  return app;
}

/** Goes from Settings to the other language. */
export async function speak(app: ReturnType<typeof openApp>, language: 'English' | 'Hinglish') {
  await app.button('Settings').click();
  await app.panel.getByRole('radio', { name: language }).check({ force: true });
  await app.page.keyboard.press('Escape');
}

/** True if the whole element is on screen and nothing covers its middle. */
export const onScreen = (element: Locator) =>
  element.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth && el.contains(top);
  });

/** Names anything that sticks out of the side of the screen. The page clips what sticks out, so its scroll width can't tell. */
export const sticksOut = (page: Page) =>
  page.evaluate(() =>
    [...document.querySelectorAll<HTMLElement>('.bar *, .messages *, main *, .footer, .thumb-bar *')].flatMap((el) => {
      if (el.closest('[aria-hidden="true"], .strip, .raw-scroll, dialog:not([open]), .sr-only, .example-scene')) return [];
      const { left, right, width } = el.getBoundingClientRect();
      return width && (left < -1 || right > innerWidth + 1) ? [`${el.tagName.toLowerCase()}.${el.className}: ${Math.round(left)} to ${Math.round(right)}`] : [];
    }),
  );
