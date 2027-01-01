import { describe, expect, it } from 'vitest';
import { LAPTOP, openApp, photo, THREE } from './harness';

const LOOKS = ['sticker', 'filmi', 'casefile'];

describe.each(LOOKS)('the reveal in %s', (theme) => {
  const app = openApp(LAPTOP, { theme });
  const playing = () => app.page.locator('[data-reveal="true"]').count();
  const sample = async () => {
    await app.button('Try a sample photo').click();
    await app.page.locator('.report').waitFor();
  };

  it('plays once, ends by itself, and hides nothing from a screen reader', async () => {
    await sample();
    expect(await playing()).toBe(1);
    // All of it is in the accessibility tree from the first moment.
    const tree = await app.page.locator('main').ariaSnapshot();
    expect(tree).toContain('This photo shows where you were.');
    expect(tree).toContain('It contains GPS coordinates');
    expect(tree).toContain('Download clean copy');
    expect(tree).toContain('Sam Sample');
    const longest = await app.page.evaluate(() =>
      Math.max(...document.getAnimations().map((a) => Number(a.effect!.getComputedTiming().endTime))),
    );
    expect(longest).toBeGreaterThan(600);
    expect(longest).toBeLessThanOrEqual(1400);
    await app.page.waitForTimeout(1500);
    expect(await playing()).toBe(0);
    expect(await app.page.evaluate(() => document.getAnimations().length)).toBe(0);

    await app.page.getByRole('link', { name: /home/ }).click();
    await app.page.getByRole('link', { name: 'Back to your photo' }).click();
    await app.page.locator('.report').waitFor();
    expect(await playing()).toBe(0);
  });

  it('is skipped by a key, a tap or a scroll', async () => {
    await app.add(...THREE);
    await app.checked();
    const skips = [
      () => app.page.keyboard.press('ArrowDown'),
      () => app.page.mouse.click(5, 400),
      () => app.page.mouse.wheel(0, 40),
    ];
    for (const [i, skip] of skips.entries()) {
      await app.page.getByRole('link', { name: new RegExp(`^Photo ${i + 1}\\.`) }).click();
      await app.page.locator('.report').waitFor();
      expect(await playing()).toBe(1);
      await skip();
      await expect.poll(playing, { timeout: 300 }).toBe(0);
      await app.page.getByRole('link', { name: 'All photos' }).click();
      await app.page.locator('.cards').waitFor();
    }
  });

  it('stamps the clean copy, and only the clean copy', async () => {
    await sample();
    const stamp = app.page.locator('.safe');
    expect(await stamp.count()).toBe(0);
    await app.button('Clean copy').click();
    await stamp.waitFor();
    await app.page.getByText('Verified clean').waitFor();
    await app.button('Original').click();
    expect(await stamp.count()).toBe(0);
    await app.downloaded(app.button('Download clean copy'));
    await stamp.waitFor();
  });
});

describe('with reduced motion', () => {
  const app = openApp({ ...LAPTOP, reducedMotion: 'reduce' });
  it('shows everything at once', async () => {
    await app.button('Try a sample photo').click();
    await app.page.locator('.report').waitFor();
    expect(await app.page.locator('[data-reveal="true"]').count()).toBe(0);
    await app.button('Clean copy').click();
    await app.page.waitForTimeout(60);
    expect(await app.page.locator('[data-peeling]').count()).toBe(0);
    expect(await app.page.locator('.safe').evaluate((el) => getComputedStyle(el).opacity)).toBe('1');
    await app.page.getByRole('link', { name: /home/ }).click();
    await app.page.locator('.example .sticker').first().click();
    expect(await app.page.locator('.example .peeled').count()).toBe(1);
  });
  it('still fits the lettering to its column, on arrival and on the way back', async () => {
    // Letters are measured right after they are stretched, so even a very short transition gives a wrong answer.
    const fits = () =>
      app.page.locator('h1.shout').evaluate((h1) => [...h1.children].every((line) => Math.abs(line.getBoundingClientRect().width - h1.clientWidth) < 6));
    await app.page.evaluate(() => document.fonts.ready);
    await expect.poll(fits).toBe(true);
    await app.button('Try a sample photo').click();
    await app.page.getByText('Verified clean').waitFor();
    await app.page.getByRole('link', { name: /home/ }).click();
    await app.page.locator('h1.shout').waitFor();
    expect(await fits()).toBe(true);
  });
});

describe('a photo with nothing to hide', () => {
  const app = openApp();
  it('goes straight to the verdict', async () => {
    await app.add(['plain.jpg', photo()]);
    await app.page.locator('.report').waitFor();
    const longest = await app.page.evaluate(() =>
      Math.max(...document.getAnimations().map((a) => Number(a.effect!.getComputedTiming().endTime))),
    );
    expect(longest).toBeLessThan(900);
  });
});
