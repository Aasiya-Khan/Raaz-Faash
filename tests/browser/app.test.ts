import { readFileSync } from 'node:fs';
import { unzipSync } from 'fflate';
import jpeg from 'jpeg-js';
import { chromium, type Browser, type Page } from 'playwright';
import { preview, type PreviewServer } from 'vite';
import { afterAll, beforeAll, beforeEach, afterEach, expect, it } from 'vitest';
import { buildExif, exifSegment, insertIntoJpeg } from '../../src/lib/exifWriter';
import { ascii, concat } from '../../src/lib/formats/bytes';
import { readMetadata } from '../../src/lib/readMetadata';
import { verifyClean } from '../../src/lib/verify';
import * as fx from '../fixtures';

let server: PreviewServer;
let browser: Browser;
let page: Page;
let origin: string;
let requests: string[];
let errors: string[];

beforeAll(async () => {
  server = await preview({ preview: { port: 4319, strictPort: true }, logLevel: 'silent' });
  origin = 'http://localhost:4319/';
  browser = await chromium.launch({ channel: 'chrome' });
});
afterAll(async () => {
  await browser?.close();
  await server?.close();
});
beforeEach(async () => {
  requests = [];
  errors = [];
  page = await browser.newPage();
  page.on('request', (r) => requests.push(r.url()));
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(String(e)));
  await page.goto(origin);
});
afterEach(() => page.close());

const add = (...files: [name: string, bytes: Uint8Array][]) =>
  page.setInputFiles('input[type=file]', files.map(([name, b]) => ({ name, mimeType: '', buffer: Buffer.from(b) })));

async function downloaded(button: RegExp, index = 0) {
  const [file] = await Promise.all([
    page.waitForEvent('download'),
    page.getByRole('button', { name: button }).nth(index).click(),
  ]);
  return { name: file.suggestedFilename(), bytes: new Uint8Array(readFileSync(await file.path())) };
}

it('checks and cleans the sample without any outside request or policy error', async () => {
  await page.getByRole('button', { name: /try a sample/i }).click();
  await page.getByText('This photo shows where you were.').waitFor();
  await page.getByText('Verified clean').waitFor();
  const { name, bytes } = await downloaded(/download clean copy/i);
  expect(name).toBe('photo-1-clean.jpg');
  expect((await verifyClean(bytes)).clean).toBe(true);
  expect(requests.filter((u) => !u.startsWith(origin) && !u.startsWith('blob:'))).toEqual([]);
  expect(errors).toEqual([]);
});

it('blocks network requests from the page', async () => {
  const result = await page.evaluate(async () => {
    const beacon = await fetch('/').then(() => 'sent', () => 'blocked');
    const image = await new Promise((done) => {
      const i = new Image();
      i.onload = () => done('sent');
      i.onerror = () => done('blocked');
      i.src = 'https://example.com/x.png';
    });
    return [beacon, image];
  });
  expect(result).toEqual(['blocked', 'blocked']);
});

it('swaps in the clean copy and peels the stickers off', async () => {
  await page.getByRole('button', { name: /try a sample/i }).click();
  await page.getByRole('button', { name: 'Clean copy', exact: true }).click();
  const shown = page.getByAltText(/^Clean copy of/);
  expect(await shown.evaluate((i: HTMLImageElement) => i.decode().then(() => i.naturalWidth))).toBe(1200);
  expect(await page.locator('article .sticker:not(.peeled)').count()).toBe(0);
  await page.getByRole('button', { name: /^Remove/ }).click();
  await page.getByRole('heading', { name: /telling on you/ }).waitFor();
});

it('asks before opening the map', async () => {
  await page.getByRole('button', { name: /try a sample/i }).click();
  await page.getByRole('button', { name: /open in map/i }).click();
  const link = page.getByRole('dialog').getByRole('link');
  expect(await link.getAttribute('href')).toContain('openstreetmap.org');
  expect(await link.getAttribute('rel')).toContain('noreferrer');
  await page.getByRole('button', { name: 'Cancel' }).click();
  expect(page.context().pages()).toHaveLength(1);
});

it('turns rotated photos upright with a real canvas', async () => {
  await add(['IMG_20260503.jpg', insertIntoJpeg(fx.plainJpeg(), fx.orientedExif(6, fx.fullExif))]);
  const { bytes } = await downloaded(/download clean copy/i);
  expect((await verifyClean(bytes)).clean).toBe(true);
  const { width, height, data } = jpeg.decode(bytes, { useTArray: true });
  expect([width, height]).toEqual([fx.HEIGHT, fx.WIDTH]);
  const blue = data[(4 * width + 4) * 4 + 2]!; // stored bottom left is now top left
  const red = data[(4 * width + width - 5) * 4]!;
  expect(blue).toBeGreaterThan(200);
  expect(red).toBeGreaterThan(200);
});

it('handles good, empty, damaged and unsupported files together', async () => {
  const damaged = fx.plainJpeg();
  await add(
    ['gps.png', fx.makePng(fx.pngChunk('eXIf', buildExif(fx.fullExif)))],
    ['gps.webp', concat([fx.plainWebp()])],
    ['cut.jpg', insertIntoJpeg(damaged, exifSegment(fx.fullExif)).slice(0, 500)],
    ['phone.heic', ascii('\0\0\0\x18ftypheic\0\0\0\0')],
  );
  await page.getByText(/HEIC photos aren't supported/).waitFor();
  await page.getByText(/damaged or incomplete/).waitFor();
  const { name, bytes } = await downloaded(/as zip/i);
  expect(name).toBe('clean-photos.zip');
  const files = unzipSync(bytes);
  expect(Object.keys(files)).toEqual(['photo-1-clean.png', 'photo-2-clean.webp']);
  for (const f of Object.values(files)) expect((await readMetadata(new Uint8Array(f))).hasMetadata).toBe(false);
  // Each photo's report is now on its own view.
  await page.getByRole('link', { name: /gps\.webp/ }).click();
  await page.getByText(/doesn’t make the photo anonymous/).waitFor();
});
