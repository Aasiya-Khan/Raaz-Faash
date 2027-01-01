import { describe, expect, it } from 'vitest';
import * as fx from '../fixtures';
import { LAPTOP, onScreen, openApp, PHONE, photo, sticksOut, THREE } from './harness';

const LOOKS = { sticker: 'Sticker', filmi: 'Filmi', casefile: 'Case file' } as const;
const FONTS = { sticker: /anybody|instrument/, filmi: /ranga|khand|hind/, casefile: /stardos|special-elite|courier/ };

describe('themes', () => {
  const app = openApp();
  const root = (name: 'theme' | 'mode') => app.page.evaluate((n) => document.documentElement.dataset[n], name);
  const stored = () => app.page.evaluate(() => ({ ...localStorage, ...sessionStorage }));
  const wear = async (name: string) => {
    await app.button('Settings').click();
    await app.panel.getByRole('radio', { name, exact: true }).check({ force: true });
  };
  const fonts = () => [...new Set(app.requests.filter((u) => u.endsWith('.woff2')).map((u) => u.split('/').pop()!))];

  it('keeps the photos and the place when the look changes', async () => {
    await app.add(...THREE, ...THREE, ...THREE, ...THREE, ...THREE, ...THREE, ...THREE, ...THREE);
    await app.checked();
    const topOf = (n: number) => app.page.locator('.card').nth(n).evaluate((el) => el.getBoundingClientRect().top);
    await app.page.evaluate(() => window.scrollTo(0, 500));
    const before = await topOf(8);
    for (const [theme, name] of Object.entries(LOOKS).reverse()) {
      await wear(name);
      expect(await root('theme')).toBe(theme);
      await app.button('Done').click();
      expect(await app.hash()).toBe('#/photos');
      expect(await app.page.locator('.card').count()).toBe(24);
      expect(await app.page.evaluate(() => scrollY)).toBeGreaterThan(200);
    }
    // Back in the first look, the same photos are on screen.
    expect(Math.abs((await topOf(8)) - before)).toBeLessThan(80);
    await app.page.getByRole('link', { name: /^Photo 2\./ }).click();
    await wear('Case file');
    await app.button('Done').click();
    expect(await app.hash()).toMatch(/^#\/photo\/2$/);
    await app.page.getByRole('heading', { level: 1, name: 'This photo gives away very little.' }).waitFor();
  });

  it('can be changed with the arrow keys alone', async () => {
    await app.button('Settings').focus();
    await app.page.keyboard.press('Enter');
    await app.panel.getByRole('radio', { name: 'Sticker' }).focus();
    await app.page.keyboard.press('ArrowRight');
    expect(await root('theme')).toBe('filmi');
    await app.page.keyboard.press('Escape');
    expect(await app.page.getByRole('dialog').count()).toBe(0);
    expect(await app.focused()).toContain('Settings');
  });

  it('remembers the look, and nothing else', async () => {
    await app.add(...THREE);
    await app.checked();
    await wear('Filmi');
    await app.panel.getByRole('radio', { name: 'Dark' }).check({ force: true });
    const saved = await stored();
    expect(Object.keys(saved)).toEqual(['raaz-faash']);
    expect(JSON.parse(saved['raaz-faash']!)).toEqual({ theme: 'filmi', mode: 'dark', language: 'en' });
    await app.page.goto(app.origin);
    await app.page.getByRole('heading', { level: 1 }).waitFor();
    expect([await root('theme'), await root('mode')]).toEqual(['filmi', 'dark']);
  });

  it('falls back to the defaults when the saved settings make no sense', async () => {
    for (const nonsense of ['{"theme":"<b>","mode":7}', 'null', '[1', '"filmi"']) {
      await app.page.evaluate((v) => localStorage.setItem('raaz-faash', v), nonsense);
      await app.page.reload();
      await app.page.getByRole('heading', { level: 1 }).waitFor();
      expect(await root('theme')).toBe('sticker');
    }
  });

  it('follows the device between light and dark until told otherwise', async () => {
    await app.page.emulateMedia({ colorScheme: 'dark' });
    await expect.poll(() => root('mode')).toBe('dark');
    await app.page.emulateMedia({ colorScheme: 'light' });
    await expect.poll(() => root('mode')).toBe('light');
    await app.button('Settings').click();
    await app.panel.getByRole('radio', { name: 'Dark' }).check({ force: true });
    expect(await root('mode')).toBe('dark');
  });

  it('loads a font only when its look is used', async () => {
    await app.page.waitForTimeout(300);
    expect(fonts().every((f) => FONTS.sticker.test(f))).toBe(true);
    for (const theme of ['filmi', 'casefile'] as const) {
      app.requests.length = 0;
      await wear(LOOKS[theme]);
      await app.button('Done').click();
      await app.page.waitForTimeout(500);
      expect(fonts().length).toBeGreaterThan(0);
      expect(fonts().filter((f) => !FONTS[theme].test(f))).toEqual([]);
      expect(fonts().filter((f) => f.includes('devanagari'))).toEqual([]); // no Hindi on the page yet
    }
  });

  it('ties related photos together in Case file', async () => {
    await app.add(THREE[0]!, THREE[2]!, THREE[0]!);
    await app.checked();
    expect(await app.page.locator('.red-string').count()).toBe(0);
    await wear('Case file');
    await app.button('Done').click();
    expect(await app.page.locator('.red-string path[stroke="var(--string)"]').count()).toBe(1);
  });
});

describe('peeling', () => {
  const app = openApp();
  const sticker = (n: number) => app.page.locator('.example .sticker').nth(n);
  const off = () => app.page.locator('.example .peeled').count();
  async function pull(n: number, dx: number, dy: number) {
    const box = (await sticker(n).boundingBox())!;
    const from = [box.x + box.width - 12, box.y + box.height - 12] as const;
    await app.page.mouse.move(...from);
    await app.page.mouse.down();
    await app.page.mouse.move(from[0] + dx, from[1] + dy, { steps: 8 });
    await app.page.mouse.up();
  }

  it('comes off when pulled far enough, and sticks back down when not', async () => {
    await pull(0, -40, -12);
    await app.page.waitForTimeout(600);
    expect(await off()).toBe(0);
    await pull(0, -170, -40);
    await expect.poll(off).toBe(1);
    await pull(1, 60, 30); // pulled away from the sticker, where nothing can fold
    expect(await off()).toBe(1);
    await app.page.waitForTimeout(100);
    await sticker(1).click();
    await sticker(2).focus();
    await app.page.keyboard.press('Enter');
    await expect.poll(off).toBe(3);
    await sticker(3).click();
    await app.page.getByText('Nothing left to tell.').waitFor();
    await app.button('Put them back').click();
    expect(await off()).toBe(0);
    // Nothing is left half folded once it has settled.
    await app.page.waitForTimeout(1300);
    expect(await app.page.locator('[data-peeling]').count()).toBe(0);
  });
});

for (const theme of Object.keys(LOOKS)) {
  for (const [screen, size] of Object.entries({ laptop: LAPTOP, phone: PHONE })) {
    describe(`${theme} on a ${screen}`, () => {
      const app = openApp(size, { theme });
      it('shows the drop area, then the verdict and Download, without scrolling', async () => {
        const { height } = size.viewport;
        const fits = async (selector: string) => {
          const box = (await app.page.locator(selector).first().boundingBox())!;
          return box.y >= 0 && box.y + box.height <= height;
        };
        await app.page.evaluate(() => document.fonts.ready);
        expect(await fits('.drop')).toBe(true);
        expect(await sticksOut(app.page)).toEqual([]);
        await app.button('Try a sample photo').click();
        await app.page.getByText('Verified clean').waitFor();
        await app.page.evaluate(() => document.fonts.ready);
        await app.revealed();
        expect(await onScreen(app.page.getByRole('heading', { level: 1 }))).toBe(true);
        expect(await onScreen(app.button('Download clean copy').filter({ visible: true }))).toBe(true);
        expect(await sticksOut(app.page)).toEqual([]);
      });
      it('copes with very long names', async () => {
        const long = `${'a-very-long-name-without-any-spaces-'.repeat(5)}.jpg`;
        await app.add([long, photo(fx.fullExif)], [long, photo({ ifd0: { 0x013b: 'W'.repeat(90) } })], [`x ${long}.txt`, new Uint8Array(40)]);
        await app.checked();
        expect(await sticksOut(app.page)).toEqual([]);
        await app.page.getByRole('link', { name: /^Photo 2\./ }).click();
        await app.revealed();
        expect(await sticksOut(app.page)).toEqual([]);
      });
    });
  }
}
