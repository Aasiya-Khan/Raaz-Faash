import { describe, expect, it } from 'vitest';
import * as fx from '../fixtures';
import { LAPTOP, onScreen, openApp, PHONE, photo, THREE } from './harness';

describe('moving around', () => {
  const app = openApp();
  const heading = (name: string | RegExp) => app.page.getByRole('heading', { level: 1, name });
  const position = (text: string) => app.page.getByText(text, { exact: true }).first().waitFor();
  const openFirst = async () => {
    await app.add(...THREE);
    await app.checked();
    await app.page.getByRole('link', { name: /^Photo 1\./ }).click();
    await position('1 of 3');
  };

  it('opens one photo on its own and several in the overview', async () => {
    await app.add(THREE[0]!);
    await heading('This photo shows where you were.').waitFor();
    expect(await app.hash()).toBe('#/photo/1');
    await app.add(THREE[1]!, THREE[2]!);
    await heading('1 of 3 photos are telling on you.').waitFor();
    expect(await app.hash()).toBe('#/photos');
    expect(await app.page.locator('.card').count()).toBe(3);
  });

  it('filters the overview by risk', async () => {
    await app.add(...THREE);
    await app.checked();
    await app.button(/^Low 1/).click();
    expect(await app.page.locator('.card').allInnerTexts()).toEqual([expect.stringContaining('gives away very little')]);
    await app.button(/^All 3/).click();
    expect(await app.page.locator('.card').count()).toBe(3);
  });

  it('keeps the photos when you go Home, and shows the way back', async () => {
    await app.add(...THREE);
    await app.checked();
    await app.page.getByRole('link', { name: 'Raaz Faash, home' }).click();
    await heading(/telling on you/).waitFor();
    await app.page.getByRole('link', { name: 'Back to your 3 photos' }).click();
    await heading('1 of 3 photos are telling on you.').waitFor();
    expect(await app.page.locator('.card').count()).toBe(3);
  });

  it('moves with Previous, Next and the strip', async () => {
    await openFirst();
    expect(await app.button('Previous').isDisabled()).toBe(true);
    await app.button('Next').click();
    await position('2 of 3');
    await heading('This photo gives away very little.').waitFor();
    await app.button('Photo 3, Nothing found').click();
    await position('3 of 3');
    expect(await app.button('Next').isDisabled()).toBe(true);
    await app.button('Previous').click();
    await position('2 of 3');
  });

  it('moves with the arrow keys, unless something else is using them', async () => {
    await openFirst();
    await app.page.keyboard.press('ArrowRight');
    await position('2 of 3');
    await app.page.keyboard.press('ArrowLeft');
    await position('1 of 3');

    await app.page.keyboard.press('Alt+ArrowRight');
    await app.button('Hide stickers').focus();
    await app.page.keyboard.press('ArrowRight');
    await app.page.getByText(/All raw metadata/).click();
    await app.page.getByRole('region', { name: 'Raw metadata' }).focus();
    await app.page.keyboard.press('ArrowRight');
    await app.button('Settings').click();
    await app.page.keyboard.press('ArrowRight');
    await app.page.keyboard.press('Escape');
    await position('1 of 3');
  });

  it('goes Back and Forward between views, and returns to the same place in the overview', async () => {
    await app.page.setViewportSize({ width: 390, height: 500 });
    await app.add(...THREE, ...THREE, ...THREE);
    await app.checked();
    const last = app.page.getByRole('link', { name: /^Photo 9\./ });
    await last.scrollIntoViewIfNeeded();
    const scrolled = await app.page.evaluate(() => scrollY);
    expect(scrolled).toBeGreaterThan(200);
    await last.click();
    await position('9 of 9');
    expect(await app.page.evaluate(() => scrollY)).toBe(0);
    await app.page.keyboard.press('ArrowLeft');
    await position('8 of 9');

    await app.page.goBack();
    await heading('3 of 9 photos are telling on you.').waitFor();
    expect(await app.page.evaluate(() => scrollY)).toBe(scrolled);
    await app.page.goBack();
    await heading(/telling on you$/).waitFor();
    await app.page.goForward();
    await app.page.goForward();
    await position('8 of 9');
  });

  it('can reach the header with the keyboard without moving the page', async () => {
    await app.add(...THREE, ...THREE, ...THREE, ...THREE, ...THREE, ...THREE);
    await app.checked();
    await app.page.evaluate(() => window.scrollTo(0, 400));
    await app.page.evaluate(() => document.querySelector<HTMLElement>('.logo')!.focus({ preventScroll: true }));
    for (const name of ['All photos', 'Add photos', 'Settings']) {
      await app.page.keyboard.press('Tab');
      expect(await app.focused()).toContain(name);
      expect(await app.page.evaluate(() => scrollY)).toBe(400);
    }
  });

  it('starts every view at its heading', async () => {
    await openFirst();
    expect(await app.focused()).toBe('This photo shows where you were.');
    await app.button('Next').click();
    await position('2 of 3');
    expect(await app.focused()).toBe('This photo gives away very little.');
    await app.page.getByRole('link', { name: /^All photos/ }).click();
    await heading('1 of 3 photos are telling on you.').waitFor();
    expect(await app.focused()).toBe('1 of 3 photos are telling on you.');
  });

  it('returns Home after a reload, and from addresses with nothing to show', async () => {
    await openFirst();
    await app.page.reload();
    await heading(/telling on you$/).waitFor();
    expect(await app.hash()).toBe('#/');
    await app.page.goto(`${app.origin}#/photo/7`);
    await app.page.reload();
    await heading(/telling on you$/).waitFor();
    expect(await app.hash()).toBe('#/');
  });

  it('shows the next photo after a removal, and Home after the last one', async () => {
    await openFirst();
    await app.button('Next').click();
    await position('2 of 3');
    await app.button('Remove edited.jpg').click();
    await position('2 of 2');
    await heading('No hidden details found.').waitFor();
    await app.button('Remove plain.jpg').click();
    await heading('This photo shows where you were.').waitFor();
    await app.button('Remove holiday-with-sam.jpg').click();
    await heading(/telling on you$/).waitFor();
    expect(await app.hash()).toBe('#/');

    await app.button('Undo').click();
    await heading('This photo shows where you were.').waitFor();
  });

  it('clears everything, and brings it back with Undo', async () => {
    await openFirst();
    await app.page.goBack();
    await app.button('Clear all').click();
    await heading(/telling on you$/).waitFor();
    expect(await app.page.getByRole('link', { name: /^Back to your/ }).count()).toBe(0);
    await app.button('Undo').click();
    await heading('1 of 3 photos are telling on you.').waitFor();
    expect(await app.page.locator('.card').count()).toBe(3);

    await app.button('Clear all').click();
    await app.button('Forget for good').click();
    expect(await app.button('Undo').count()).toBe(0);
  });

  it('keeps photo details out of the address, the page title and storage', async () => {
    await openFirst();
    const seen: string[] = [];
    const look = async () =>
      seen.push(await app.page.evaluate(() => [location.href, document.title, JSON.stringify(localStorage), JSON.stringify(sessionStorage), document.cookie].join(' ')));
    await look();
    await app.button('Next').click();
    await position('2 of 3');
    await look();
    await app.page.goBack();
    await look();
    expect(seen.join(' ')).not.toMatch(/holiday|sam|edited|\.jpg|51\.4|2026|Acme|SN-/i);
    expect(seen[1]).toContain('Photo 2 of 3 | Raaz Faash');
  });
});

describe.each([['laptop', LAPTOP], ['phone', PHONE]])('on a %s', (name, options) => {
  const app = openApp(options);

  it('shows the verdict and Download without scrolling', async () => {
    await app.add(['a.jpg', photo({ ...fx.fullExif, thumbnail: fx.plainJpeg() })], ['b.jpg', photo()]);
    await app.checked();
    await app.page.getByRole('link', { name: /^Photo 1\./ }).click();
    await app.revealed();
    expect(await onScreen(app.page.getByRole('heading', { level: 1 }))).toBe(true);
    expect(await onScreen(app.button('Download clean copy'))).toBe(true);
    for (const step of ['Previous', 'Next']) expect(await onScreen(app.button(step)), step).toBe(true);
  });

  if (name === 'phone') {
    it('moves with a swipe, but not with a scroll or a drag along the strip', async () => {
      await app.add(...THREE);
      await app.checked();
      await app.page.getByRole('link', { name: /^Photo 1\./ }).click();
      await app.revealed();
      const client = await app.page.context().newCDPSession(app.page);
      const drag = async (from: [number, number], to: [number, number]) => {
        const at = ([x, y]: [number, number]) => [{ x, y }];
        await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: at(from) });
        for (let i = 1; i <= 5; i++) {
          const between = (n: 0 | 1) => from[n] + ((to[n] - from[n]) * i) / 5;
          await client.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: at([between(0), between(1)]) });
        }
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
      };
      const image = (await app.page.locator('.print img').boundingBox())!;
      const y = image.y + image.height / 2;
      const strip = (await app.page.locator('.strip').boundingBox())!;
      const position = app.page.locator('.pager-position');
      await drag([300, y], [80, y + 10]);
      await app.page.getByText('2 of 3').waitFor();
      await drag([80, y], [300, y + 10]);
      await app.page.getByText('1 of 3').waitFor();
      await drag([300, strip.y + 20], [150, strip.y + 20]);
      await drag([380, y], [150, y]); // starts at the edge, where phones have their own gesture
      await drag([300, y], [250, y - 200]);
      await app.page.waitForTimeout(200);
      expect(await app.page.evaluate(() => scrollY)).toBeGreaterThan(50);
      expect(await position.innerText()).toBe('1 of 3');
    });
  }
});
