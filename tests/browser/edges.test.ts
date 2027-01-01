import { describe, expect, it } from 'vitest';
import { LANGUAGES, THEMES } from '../../src/settings';
import * as fx from '../fixtures';
import { LAPTOP, openApp, PHONE, photo, sticksOut, THREE } from './harness';

const damaged = photo(fx.fullExif).slice(0, 400);

describe('a file that can’t be checked', () => {
  const app = openApp();

  it('says what went wrong, what to do, and that there is no clean copy', async () => {
    await app.add(THREE[0]!, ['broken.jpg', damaged]);
    await app.checked();
    await app.page.getByRole('link', { name: /^Photo 2\./ }).click();
    await app.page.getByRole('heading', { level: 1, name: 'We couldn’t check this file' }).waitFor();
    for (const words of [/damaged or incomplete/, /export it as a new JPEG/, /no clean copy, so anything hidden in this file is still there/]) {
      await app.page.locator('.verdict').getByText(words).waitFor();
    }
    expect(await app.button(/Download/).count()).toBe(0);
    expect(await app.page.getByText('Verified clean').count()).toBe(0);
    await app.button('Previous').filter({ visible: true }).click();
    await app.page.getByText('Verified clean').waitFor();
  });
});

describe('many photos', () => {
  const app = openApp(PHONE);

  it('shows 30 at once, and goes through them one by one', async () => {
    const thirty = Array.from({ length: 30 }, (_, i) => [`${i + 1}.jpg`, THREE[i % 3]![1]] as [string, Uint8Array]);
    await app.add(...thirty);
    await app.checked();
    expect(await app.page.locator('.card').count()).toBe(30);
    expect(await sticksOut(app.page)).toEqual([]);
    await app.page.getByRole('link', { name: /^Photo 1\./ }).click();
    for (let n = 2; n <= 30; n++) await app.button('Next').filter({ visible: true }).click();
    await app.page.getByText('30 of 30').first().waitFor();
    expect(await app.button('Next').filter({ visible: true }).isDisabled()).toBe(true);
  });
});

describe('memory', () => {
  const app = openApp();

  it('lets go of every picture once the photos are forgotten', async () => {
    await app.page.addInitScript(() => {
      const held = new Set<string>();
      const { createObjectURL, revokeObjectURL } = URL;
      URL.createObjectURL = (source) => {
        const url = createObjectURL.call(URL, source);
        held.add(url);
        return url;
      };
      URL.revokeObjectURL = (url) => {
        held.delete(url);
        revokeObjectURL.call(URL, url);
      };
      Object.assign(window, { held });
    });
    await app.page.reload();
    await app.page.getByRole('heading', { level: 1 }).waitFor();
    const held = () => app.page.evaluate(() => (window as unknown as { held: Set<string> }).held.size);
    const textures = await held(); // drawn once, and kept for as long as the page is open

    await app.add(...THREE, ['broken.jpg', damaged]);
    await app.checked();
    await app.page.getByRole('link', { name: /^Photo 1\./ }).click();
    await app.button('Clean copy').click();
    await app.button('Make a share card').click();
    await app.panel.getByRole('img').waitFor();
    expect(await held()).toBeGreaterThan(textures + 6);
    await app.button('Close').click();

    await app.page.getByRole('link', { name: /All photos/ }).click();
    await app.button('Clear all').click();
    expect(await held()).toBeGreaterThan(textures); // still there for Undo
    await app.button('Forget for good').click();
    await expect.poll(held).toBe(textures);
  });
});

describe.each(THEMES.flatMap((theme) => [[theme, 'laptop', LAPTOP], [theme, 'phone', PHONE]] as const))('%s on a %s', (theme, _, screen) => {
  const app = openApp(screen, { theme });

  it('ends every page at its footer', async () => {
    // Decoration once made Home far longer than what was on it.
    const spare = () =>
      app.page.evaluate(() => {
        const bar = document.querySelector('.thumb-bar')?.getBoundingClientRect().height ?? 0;
        const footer = document.querySelector('.footer')!.getBoundingClientRect().bottom + scrollY;
        return Math.round(document.documentElement.scrollHeight - footer - bar);
      });
    expect(await spare()).toBeLessThanOrEqual(1);
    await app.add(...THREE);
    await app.checked();
    expect(await spare()).toBeLessThanOrEqual(1);
    await app.page.getByRole('link', { name: /^Photo 1\./ }).click();
    await app.revealed();
    expect(await spare()).toBeLessThanOrEqual(1);
  });
});

describe.each(LANGUAGES)('Case file’s envelope in %s', (language) => {
  const app = openApp(LAPTOP, { theme: 'casefile', language });

  it('keeps its stamp off the words and buttons at every width', async () => {
    await app.page.evaluate(() => document.fonts.ready);
    const covered: string[] = [];
    for (let width = 320; width <= 1480; width += 20) {
      await app.page.setViewportSize({ width, height: 800 });
      const words = await app.page.evaluate(() => {
        const stamp = document.querySelector('.drop .confidential')!.getBoundingClientRect();
        const text = document.createRange();
        return [...document.querySelectorAll('.drop-words > *, .drop button')].flatMap((el) => {
          text.selectNodeContents(el);
          const boxes = el.matches('button') ? [el.getBoundingClientRect()] : [...text.getClientRects()];
          const under = boxes.some((b) => b.left < stamp.right && b.right > stamp.left && b.top < stamp.bottom && b.bottom > stamp.top);
          return under ? [el.textContent] : [];
        });
      });
      covered.push(...words.map((w) => `${width}: ${w}`));
    }
    expect(covered).toEqual([]);
  });
});
