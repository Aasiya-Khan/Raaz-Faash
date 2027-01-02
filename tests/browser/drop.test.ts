import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { CDPSession, Locator } from 'playwright';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import * as fx from '../fixtures';
import { onScreen, openApp, PHONE, THREE } from './harness';

/** Real files on disk, because that is what gets dragged. */
let folder: string;
beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), 'raaz-faash-'));
  const inside = join(folder, 'trip');
  mkdirSync(join(inside, 'day 2'), { recursive: true });
  for (const [name, bytes] of THREE) writeFileSync(join(folder, name), bytes);
  writeFileSync(join(inside, 'IMG_10.jpg'), THREE[2]![1]);
  writeFileSync(join(inside, 'IMG_9.jpg'), THREE[0]![1]);
  writeFileSync(join(inside, 'day 2', 'IMG_11.jpg'), THREE[1]![1]);
  writeFileSync(join(inside, '.DS_Store'), 'clutter');
  writeFileSync(join(inside, 'notes.txt'), 'hello');
  writeFileSync(join(inside, 'phone.heic'), '\0\0\0\x18ftypheic\0\0\0\0');
  mkdirSync(join(folder, 'empty'));
});
afterAll(() => rmSync(folder, { recursive: true }));

describe('dropping files', () => {
  const app = openApp();
  let client: CDPSession;
  beforeEach(async () => {
    client = await app.page.context().newCDPSession(app.page);
  });

  const overlay = () => app.page.getByText('Drop it.');
  const shown = () => overlay().isVisible();
  type Drag = 'dragEnter' | 'dragOver' | 'drop';
  const files = (...names: string[]) => ({ items: [], files: names.map((n) => join(folder, n)), dragOperationsMask: 1 });
  const text = { items: [{ mimeType: 'text/plain', data: 'hello' }], dragOperationsMask: 1 };
  const drag = (type: Drag, x: number, y: number, data: typeof text | ReturnType<typeof files>) =>
    client.send('Input.dispatchDragEvent', { type, x, y, data });
  async function dropOn(target: Locator, ...names: string[]) {
    const box = (await target.boundingBox())!;
    const at = [box.x + box.width / 2, box.y + box.height / 2] as const;
    await drag('dragEnter', ...at, files(...names));
    await drag('dragOver', ...at, files(...names));
    await overlay().waitFor();
    await drag('drop', ...at, files(...names));
  }
  /** What a page receives when the files leave the window, or when Escape cancels the drag. */
  const leave = () =>
    app.page.evaluate(() => void document.querySelector('main')!.dispatchEvent(new DragEvent('dragleave', { bubbles: true })));
  const heading = (name: string | RegExp) => app.page.getByRole('heading', { level: 1, name }).waitFor();

  it('accepts a photo dropped on the hero photo', async () => {
    await dropOn(app.page.getByAltText('Illustration of a lighthouse by the sea'), 'holiday-with-sam.jpg');
    await heading('This photo shows where you were.');
    await overlay().waitFor({ state: 'hidden' });
  });

  it('accepts drops on the overview, on a photo and over an open dialog', async () => {
    await app.add(THREE[0]!, THREE[1]!);
    await app.checked();
    await dropOn(app.page.locator('.cards'), 'plain.jpg', 'edited.jpg');
    await heading('1 of 4 photos are telling on you.');
    await app.page.getByRole('link', { name: /^Photo 1\./ }).click();
    await heading('This photo shows where you were.');
    await dropOn(app.page.locator('.verdict'), 'plain.jpg');
    await heading('No hidden details found.');
    await app.button('Settings').click();
    await dropOn(app.page.getByRole('dialog'), 'edited.jpg');
    await heading('This photo gives away very little.');
    expect(await app.page.getByRole('dialog').count()).toBe(0);
    expect(await app.page.locator('.strip li').count()).toBe(6);
  });

  it('shows the overlay steadily while files move over the page, and clears it when they leave', async () => {
    await drag('dragEnter', 100, 100, files('plain.jpg'));
    await overlay().waitFor();
    const changes = app.page.evaluate(
      () =>
        new Promise<number>((done) => {
          let count = 0;
          const el = document.querySelector('.overlay')!;
          el.addEventListener('toggle', () => count++);
          setTimeout(() => done(count), 900);
        }),
    );
    // Across headings, buttons, the photo and back, with a pause long enough for a slow browser.
    for (const [x, y] of [[200, 200], [500, 300], [900, 300], [1000, 600], [300, 650], [300, 660]] as const) {
      await drag('dragOver', x, y, files('plain.jpg'));
      await app.page.waitForTimeout(60);
    }
    await app.page.waitForTimeout(300);
    expect(await shown()).toBe(true);
    expect(await changes).toBe(0);
    await leave();
    await overlay().waitFor({ state: 'hidden' });
    await drag('dragOver', 300, 400, files('plain.jpg')); // and back in again
    await overlay().waitFor();
    await leave();
    await overlay().waitFor({ state: 'hidden' });
    expect(await app.hash()).toBe('');
  });

  it('clears the overlay even if the browser never says the drag ended', async () => {
    await drag('dragEnter', 100, 100, files('plain.jpg'));
    await overlay().waitFor();
    await app.page.evaluate(() => window.dispatchEvent(new PointerEvent('pointermove')));
    await overlay().waitFor({ state: 'hidden' });
  });

  it('ignores dragged text', async () => {
    await drag('dragEnter', 300, 300, text);
    await drag('dragOver', 320, 300, text);
    expect(await shown()).toBe(false);
    await drag('drop', 320, 300, text);
    expect(await app.hash()).toBe('');
    expect(await app.page.getByRole('alert').count()).toBe(0);
  });

  it('reads folders, in order, and lists what it skipped once', async () => {
    await dropOn(app.page.locator('.drop'), 'trip', 'plain.jpg');
    await heading('1 of 4 photos are telling on you.');
    expect(await app.page.locator('.card-name').allInnerTexts()).toEqual(['IMG_11.jpg', 'IMG_9.jpg', 'IMG_10.jpg', 'plain.jpg']);
    const message = await app.page.getByRole('alert').innerText();
    expect(message).toContain('We skipped 2 files.');
    expect(message).toContain("notes.txt: This doesn't look like a JPEG, PNG or WebP photo.");
    expect(message).toContain("phone.heic: HEIC photos aren't supported yet.");
    expect(message).not.toContain('DS_Store');
    await app.button('Close this message').click();
    expect(await app.page.getByRole('alert').count()).toBe(0);
  });

  it('says so when there was nothing to check, and stays where it was', async () => {
    await dropOn(app.page.locator('.drop'), 'empty');
    await app.page.getByText('We didn’t find any photos in there.').waitFor();
    await heading(/telling on you$/);
  });

  it('opens the picker from anywhere in the drop area', async () => {
    // Listen first, then measure: on a busy computer, a click sent right away arrives before Chrome hands over its picker.
    const picker = app.page.waitForEvent('filechooser');
    const box = (await app.page.locator('.drop').boundingBox())!;
    const [chooser] = await Promise.all([picker, app.page.mouse.click(box.x + box.width - 90, box.y + 30)]);
    await chooser.setFiles(join(folder, 'edited.jpg'));
    await heading('This photo gives away very little.');
  });

  it('accepts a pasted photo', async () => {
    await app.page.evaluate((bytes) => {
      const clipboardData = new DataTransfer();
      clipboardData.items.add(new File([Uint8Array.from(bytes)], 'image.png', { type: 'image/png' }));
      document.body.dispatchEvent(new ClipboardEvent('paste', { clipboardData, bubbles: true }));
    }, [...fx.makePng()]);
    await heading('No hidden details found.');
  });

  it('counts the photos as it checks them', async () => {
    await app.page.evaluate(() => {
      const seen = ((window as unknown as { seen: string[] }).seen = []) as string[];
      new MutationObserver(() => {
        const text = document.querySelector('h1')?.textContent ?? '';
        if (seen.at(-1) !== text) seen.push(text);
      }).observe(document.body, { subtree: true, childList: true, characterData: true });
    });
    await app.add(...THREE, ...THREE, THREE[0]!, THREE[1]!);
    await heading('3 of 8 photos are telling on you.');
    const seen = await app.page.evaluate(() => (window as unknown as { seen: string[] }).seen);
    expect(seen).toEqual(expect.arrayContaining(['Checking 1 of 8', 'Checking 3 of 8', 'Checking 8 of 8']));
    expect(await app.page.getByRole('progressbar').count()).toBe(0);
  });

  it('takes as many photos as fit, and says how many were left', async () => {
    const tiny = (n: number) => Array.from({ length: n }, (_, i): [string, Uint8Array] => [`${i}.webp`, fx.plainWebp()]);
    await app.add(...tiny(150));
    await app.checked();
    await app.add(...tiny(60));
    await app.page.getByText(/holds 200 photos at a time, so 10 photos didn’t fit/).waitFor();
    expect(await app.page.locator('.card').count()).toBe(200);
  });
});

describe('on a touch screen', () => {
  const app = openApp(PHONE);
  it('talks about choosing photos, not dropping them', async () => {
    await app.page.getByRole('heading', { name: 'Choose your photos' }).waitFor();
    expect(await app.page.locator('main').innerText()).not.toMatch(/drop/i);
    expect(await onScreen(app.button('Choose photos'))).toBe(true);
  });
});

describe('on a laptop', () => {
  const app = openApp();
  it('shows the whole drop area without scrolling', async () => {
    const box = (await app.page.locator('.drop').boundingBox())!;
    expect(box.y + box.height).toBeLessThanOrEqual(768);
  });
});
