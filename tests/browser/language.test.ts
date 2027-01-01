import { describe, expect, it } from 'vitest';
import { THEMES } from '../../src/settings';
import { en, hinglish } from '../../src/text';
import * as fx from '../fixtures';
import { LAPTOP, onScreen, openApp, PHONE, photo, speak, sticksOut, THREE } from './harness';

/** Everything on screen or read aloud, piece by piece. */
const wordsOnPage = () => {
  const words = [document.title];
  for (const el of document.querySelectorAll('body *')) {
    for (const name of ['aria-label', 'alt', 'title', 'placeholder']) if (el.getAttribute(name)) words.push(el.getAttribute(name)!);
    for (const node of el.childNodes) if (node.nodeType === 3 && node.nodeValue!.trim()) words.push(node.nodeValue!.trim());
  }
  return [...new Set(words)];
};
/** Plain strings of one language that the other doesn't share. */
function strings(node: unknown, other: unknown): string[] {
  if (typeof node === 'string') return node === other ? [] : [node];
  if (typeof node !== 'object' || !node) return [];
  return Object.entries(node).flatMap(([key, value]) => strings(value, (other as Record<string, unknown>)[key]));
}

describe('languages', () => {
  const app = openApp();

  it('switches every word, and keeps the photos and the place', async () => {
    await app.add(...THREE);
    await app.checked();
    await app.page.getByRole('link', { name: /^Photo 1\./ }).click();
    await app.revealed();
    await speak(app, 'Hinglish');
    await app.page.getByRole('heading', { level: 1, name: 'Ye photo bata rahi hai ki kahan li gayi.' }).waitFor();
    expect(await app.hash()).toBe('#/photo/1');
    expect(await app.page.evaluate(() => document.documentElement.lang)).toBe('hi-Latn');
    expect(await app.page.title()).toBe('Photo 1/3 | Raaz Faash');
    await app.button('Clean copy download karo').waitFor();
    await app.page.getByText('Verified clean').waitFor();
    await app.page.getByText('3 May 2026, 14:22 baje').first().waitFor();
    // What the photo itself says is never translated.
    await app.page.getByText('Jo Bloggs', { exact: true }).first().waitFor();

    await speak(app, 'English');
    await app.page.getByRole('heading', { level: 1, name: 'This photo shows where you were.' }).waitFor();
    expect(await app.page.evaluate(() => document.documentElement.lang)).toBe('en');
    expect(await app.page.locator('.strip-item').count()).toBe(3);
  });

  it('leaves no English behind in any view', async () => {
    const english = new Set(strings(en, hinglish));
    expect(english.size).toBeGreaterThan(150);
    const check = async (view: string) => {
      const words = await app.page.evaluate(wordsOnPage);
      expect(words.length, view).toBeGreaterThan(20);
      expect(words.filter((w) => english.has(w)), view).toEqual([]);
    };
    await speak(app, 'Hinglish');
    await check('home');
    await app.add(...THREE, ['damaged.jpg', photo(fx.fullExif).slice(0, 400)], ['notes.txt', new Uint8Array(9)]);
    await app.checked();
    await check('all photos');
    for (const n of [1, 2, 3, 4]) {
      await app.page.getByRole('link', { name: new RegExp(`^Photo ${n}\\.`) }).click();
      await app.page.getByRole('heading', { level: 1 }).waitFor();
      await check(`photo ${n}`);
      if (n === 1) {
        await app.button('Clean copy').click();
        await check('clean copy');
        await app.button('Share card banao').click();
        await app.page.locator('.share-card img').waitFor();
        await check('share card');
        await app.button('Band karo').click();
      }
      await app.page.goBack();
    }
    await app.button('Sab hatao').click();
    await app.button('Wapas lao').waitFor();
    await check('undo');
  });

  it('remembers the language, and nothing else', async () => {
    await app.add(...THREE);
    await app.checked();
    await speak(app, 'Hinglish');
    const saved = await app.page.evaluate(() => ({ ...localStorage, ...sessionStorage }));
    expect(Object.keys(saved)).toEqual(['raaz-faash']);
    expect(JSON.parse(saved['raaz-faash']!)).toEqual({ theme: 'sticker', mode: 'system', language: 'hinglish' });
    await app.page.goto(app.origin);
    await app.page.getByRole('heading', { level: 1, name: 'Tumhari photos pol khol rahi hain' }).waitFor();
  });

  it('can be chosen on Home too', async () => {
    await app.page.locator('.looks').getByRole('radio', { name: 'Hinglish' }).check({ force: true });
    await app.page.getByRole('heading', { name: 'Kaise pata chale ki ye private hai?' }).waitFor();
    await app.page.locator('.looks').getByRole('radio', { name: 'Case file' }).check({ force: true });
    expect(await app.page.evaluate(() => document.documentElement.dataset.theme)).toBe('casefile');
  });
});

describe.each(THEMES.flatMap((theme) => [[theme, 'laptop', LAPTOP], [theme, 'phone', PHONE]] as const))('%s in Hinglish on a %s', (theme, _, screen) => {
  const app = openApp(screen, { theme, mode: 'light', language: 'hinglish' });
  it('still fits, with the verdict and Download in view', async () => {
    await app.page.evaluate(() => document.fonts.ready);
    expect(await sticksOut(app.page)).toEqual([]);
    expect(await onScreen(app.button('Photos chuno'))).toBe(true);
    await app.add(...THREE);
    await app.checked();
    expect(await sticksOut(app.page)).toEqual([]);
    await app.page.getByRole('link', { name: /^Photo 1\./ }).click();
    await app.revealed();
    expect(await onScreen(app.page.getByRole('heading', { level: 1 }))).toBe(true);
    expect(await onScreen(app.button('Clean copy download karo'))).toBe(true);
    expect(await sticksOut(app.page)).toEqual([]);
  });
});
