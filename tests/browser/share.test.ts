import { describe, expect, it } from 'vitest';
import { gpsIfd } from '../../src/lib/exifWriter';
import { view } from '../../src/lib/formats/bytes';
import { readMetadata } from '../../src/lib/readMetadata';
import { verifyClean } from '../../src/lib/verify';
import { THEMES } from '../../src/settings';
import * as fx from '../fixtures';
import { openApp, photo, speak, THREE } from './harness';

/** The names of a PNG's chunks. Anything a picture carries besides its pixels has one of its own. */
function chunks(png: Uint8Array): string[] {
  const names: string[] = [];
  for (let at = 8; at < png.length; ) {
    names.push(String.fromCharCode(...png.slice(at + 4, at + 8)));
    at += 12 + view(png).getUint32(at);
  }
  return [...new Set(names)];
}

/** Notes everything that is painted on a canvas from now on. */
const watchCanvas = () => {
  const painted = { words: [] as string[], pictures: 0 };
  Object.assign(window, { painted });
  const brush = CanvasRenderingContext2D.prototype;
  for (const name of ['fillText', 'strokeText'] as const) {
    const original = brush[name];
    brush[name] = function (this: CanvasRenderingContext2D, ...args: Parameters<typeof original>) {
      painted.words.push(args[0]);
      return original.apply(this, args);
    };
  }
  for (const name of ['drawImage', 'putImageData', 'createPattern'] as const) {
    const original = brush[name] as (...args: unknown[]) => unknown;
    (brush as unknown as Record<string, unknown>)[name] = function (this: CanvasRenderingContext2D, ...args: unknown[]) {
      painted.pictures += 1;
      return original.apply(this, args);
    };
  }
};
const painted = () => (window as unknown as { painted: { words: string[]; pictures: number } }).painted;

describe('the share card', () => {
  const app = openApp();
  const open = async (button = 'Make a share card') => {
    await app.button(button).click();
    await app.page.locator('.share-card img').waitFor();
  };
  const card = async () => {
    await open();
    const file = await app.downloaded(app.button('Download card'));
    await app.button('Close').click();
    return file;
  };
  const wear = (theme: string) => app.page.locator('.looks').locator(`input[value=${theme}]`).check({ force: true });

  it('carries no metadata, in any look', async () => {
    for (const theme of THEMES) {
      await app.page.evaluate(() => (location.hash = '#/'));
      await wear(theme);
      await app.add(['holiday-with-sam.jpg', photo({ ...fx.fullExif, thumbnail: fx.plainJpeg() })]);
      await app.checked();
      const { name, bytes } = await card();
      expect(name).toBe('raaz-faash-card.png');
      expect([view(bytes).getUint32(16), view(bytes).getUint32(20)]).toEqual([1080, 1350]);
      expect(chunks(bytes).filter((c) => !['IHDR', 'sRGB', 'gAMA', 'cHRM', 'iCCP', 'IDAT', 'IEND'].includes(c))).toEqual([]);
      const { hasMetadata, raw } = await readMetadata(bytes);
      expect(hasMetadata).toBe(false);
      expect(raw.filter((r) => r.group !== 'Colour')).toEqual([]);
      expect(await verifyClean(bytes)).toEqual({ clean: true, problems: [] });
      const text = Buffer.from(bytes).toString('latin1');
      for (const secret of ['Bloggs', 'Acme', 'SN-0099', 'Editor', 'holiday', '2026', '51.4']) expect(text).not.toContain(secret);
    }
  });

  it('shows counts and categories, and nothing else', async () => {
    await app.add(['holiday-with-sam.jpg', photo({ ...fx.fullExif, thumbnail: fx.plainJpeg() })]);
    await app.checked();
    await app.page.evaluate(watchCanvas);
    for (const look of ['Filmi', 'Case file', 'Sticker']) {
      await app.button('Settings').click();
      await app.panel.getByRole('radio', { name: look }).check({ force: true });
      await app.page.keyboard.press('Escape');
      await app.page.evaluate(() => Object.assign((window as unknown as { painted: object }).painted, { words: [], pictures: 0 }));
      await open();
      const { words, pictures } = await app.page.evaluate(painted);
      const allowed = [
        'My photo', 'was hiding', 'My photo was hiding', '8 secrets', 'Where', 'When', 'Who', 'Device', 'Hidden extras', '1', '2',
        'What are yours hiding?', 'What are', 'yours hiding?', 'Raaz Faash',
      ];
      expect(words.filter((w) => !allowed.includes(w)), look).toEqual([]);
      for (const needed of ['8 secrets', 'Where', 'Hidden extras']) expect(words, look).toContain(needed);
      expect(pictures, look).toBe(0);
      const described = await app.page.locator('.share-card img').getAttribute('alt');
      expect(described).toBe('My photo was hiding 8 secrets. Where: 1, When: 1, Who: 2, Device: 2, Hidden extras: 2.');
      await app.button('Close').click();
    }
  });

  it('is the same for any two photos with the same counts', async () => {
    await app.add(['me-at-home.jpg', photo(fx.fullExif)]);
    await app.checked();
    const one = await card();
    await app.add(['x.jpg', photo({
      ifd0: { 0x010f: 'Other', 0x0110: 'Other Z9 with a much longer name', 0x0131: 'Tool', 0x013b: 'Somebody Else Entirely', 0x8298: 'Nobody' },
      exif: { 0x9003: '1999:12:31 23:59:59', 0xa431: '7' },
      gps: gpsIfd(-33.8568, 151.2153),
    })]);
    await app.checked();
    const other = await card();
    expect(Buffer.from(one.bytes).equals(Buffer.from(other.bytes))).toBe(true);
  });

  it('adds up all photos from the overview', async () => {
    await app.add(...THREE);
    await app.checked();
    await app.page.getByText('My 3 photos were hiding 8 secrets.').waitFor();
    await open();
    expect(await app.page.locator('.share-card img').getAttribute('alt')).toMatch(/^My 3 photos were hiding 8 secrets\. Where: 1,/);
    await app.page.keyboard.press('Escape');
    expect(await app.panel.count()).toBe(0);
    expect(await app.focused()).toBe('Make a share card');
    await speak(app, 'Hinglish');
    await open('Share card banao');
    expect(await app.page.locator('.share-card img').getAttribute('alt')).toMatch(/^Meri 3 photos 8 raaz chhupa rahi thi\. Kahan: 1,/);
  });

  it('isn’t offered when there was nothing to hide', async () => {
    await app.add(['plain.jpg', photo()]);
    await app.checked();
    expect(await app.button('Make a share card').count()).toBe(0);
    await app.add(['plain.jpg', photo()], ['plain-too.jpg', photo()]);
    await app.checked();
    expect(await app.button('Make a share card').count()).toBe(0);
  });

  /** Makes the browser add something of its own to every PNG, right after the first part of the file. */
  const meddle = (extra: number[]) =>
    app.page.evaluate((bytes) => {
      const original = HTMLCanvasElement.prototype.toBlob;
      HTMLCanvasElement.prototype.toBlob = function (done, type, quality) {
        original.call(this, (blob) => done(blob && type === 'image/png' ? new Blob([blob.slice(0, 33), new Uint8Array(bytes), blob.slice(33)]) : blob), type, quality);
      };
    }, extra);

  it('removes what a browser adds by itself', async () => {
    await app.add(['a.jpg', photo(fx.fullExif)]);
    await app.checked();
    await meddle([...fx.pngChunk('tEXt', new TextEncoder().encode('Author\0Jo Bloggs'))]);
    const { bytes } = await card();
    expect(chunks(bytes)).not.toContain('tEXt');
    expect(Buffer.from(bytes).toString('latin1')).not.toContain('Bloggs');
  });

  it('is held back if the re-scan finds anything', async () => {
    await app.add(['a.jpg', photo(fx.fullExif)]);
    await app.checked();
    await meddle([...fx.pngChunk('IDAT', new TextEncoder().encode('Exif\0\0'))]);
    await app.button('Make a share card').click();
    await app.page.getByText('The card failed the re-scan, so it was held back.').waitFor();
    expect(await app.button('Download card').count()).toBe(0);
    expect(await app.page.locator('.share-card img').count()).toBe(0);
  });
});

describe('with the internet off', () => {
  const app = openApp();
  it('says so, and still checks, cleans, verifies and makes a card', async () => {
    expect(await app.page.getByText('You’re offline right now.').count()).toBe(0);
    await app.page.evaluate(() => document.fonts.ready);
    await app.page.context().setOffline(true);
    await app.page.getByText('You’re offline right now.').waitFor();
    app.requests.length = 0;
    await app.button('Try a sample photo').click();
    await app.page.getByText('Verified clean').waitFor();
    const clean = await app.downloaded(app.button('Download clean copy'));
    expect((await verifyClean(clean.bytes)).clean).toBe(true);
    await app.button('Make a share card').click();
    const made = await app.downloaded(app.button('Download card'));
    expect((await verifyClean(made.bytes)).clean).toBe(true);
    // Chrome itself asks for the tab's icon again. The page asks for nothing.
    const icon = `${app.origin}icon.svg`;
    expect(app.requests.filter((u) => !u.startsWith('blob:') && u !== icon)).toEqual([]);
    expect(app.errors.splice(0).filter((e) => !e.includes('ERR_INTERNET_DISCONNECTED'))).toEqual([]);
  });
});
