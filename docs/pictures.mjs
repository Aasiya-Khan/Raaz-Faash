/**
 * Retakes every picture in this folder: the README's screenshots and the social preview.
 * They come from the built app, with nothing in it but its own sample photo.
 * Run it with `npm run pictures`. It needs Google Chrome, like the browser tests.
 */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { chromium } from 'playwright';
import { preview } from 'vite';

const LAPTOP = { viewport: { width: 1366, height: 768 }, deviceScaleFactor: 1.5 };
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const here = (path) => new URL(path, import.meta.url);

const server = await preview({ preview: { port: 4320, strictPort: true }, logLevel: 'silent' });
const browser = await chromium.launch({ channel: 'chrome' });
const darkroom = await browser.newPage();
mkdirSync(here('screenshots/'), { recursive: true });

/** Opens the app in a given look. */
async function open(screen, settings = {}) {
  const context = await browser.newContext({ reducedMotion: 'reduce', ...screen });
  const saved = JSON.stringify({ theme: 'sticker', mode: 'light', language: 'en', ...settings });
  await context.addInitScript((s) => localStorage.setItem('raaz-faash', s), saved);
  const page = await context.newPage();
  await page.goto('http://localhost:4320/');
  await page.locator('.home').waitFor();
  return page;
}

/** Opens the app and checks the sample photo. */
async function openSample(screen, settings) {
  const page = await open(screen, settings);
  await page.locator('.drop .btn-line').click();
  await page.locator('.report[data-reveal]').waitFor();
  return page;
}

async function shoot(page) {
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(400);
  const png = await page.screenshot();
  await page.context().close();
  return png;
}

/** Saves a picture as WebP, which is a fraction of the size of a PNG. */
async function save(name, png, width) {
  const webp = await darkroom.evaluate(
    async ([base64, width]) => {
      const picture = new Image();
      picture.src = `data:image/png;base64,${base64}`;
      await picture.decode();
      const canvas = document.createElement('canvas');
      canvas.width = width ?? picture.naturalWidth;
      canvas.height = (picture.naturalHeight * canvas.width) / picture.naturalWidth;
      const context = canvas.getContext('2d');
      context.imageSmoothingQuality = 'high';
      context.drawImage(picture, 0, 0, canvas.width, canvas.height);
      return canvas.toDataURL('image/webp', 0.9).split(',')[1];
    },
    [png.toString('base64'), width],
  );
  writeFileSync(here(`screenshots/${name}.webp`), Buffer.from(webp, 'base64'));
}

// The report, as the README's reader would see it: light or dark.
for (const mode of ['light', 'dark']) await save(`report-${mode}`, await shoot(await openSample(LAPTOP, { mode })));

// The three looks.
for (const theme of ['sticker', 'filmi', 'casefile']) await save(theme, await shoot(await open(LAPTOP, { theme })), 1366);

// Phones, one feature on each.
const clean = await openSample(PHONE);
await clean.locator('.stage .switch button').last().click();
await save('phone-clean', await shoot(clean));

const story = await openSample(PHONE, { theme: 'filmi', mode: 'dark' });
await story.evaluate(() => document.querySelector('.story').scrollIntoView());
await save('phone-story', await shoot(story));

await save('phone-hinglish', await shoot(await openSample(PHONE, { theme: 'casefile', language: 'hinglish' })));

// A share card, exactly as it downloads.
const sharing = await openSample(LAPTOP, { theme: 'filmi' });
await sharing.locator('.story .btn').click();
const [card] = await Promise.all([sharing.waitForEvent('download'), sharing.locator('.share-buttons .btn-solid').click()]);
await save('share-card', readFileSync(await card.path()), 780);
await sharing.context().close();

// The social preview is Home, rearranged to read well at the size of a stamp.
const social = await open({ viewport: { width: 1280, height: 640 }, bypassCSP: true });
await social.addStyleTag({
  content: `
    .bar-nav, .bar .paper, .lede, .drop-buttons, .privacy, .looks, .footer, .example figcaption { display: none !important; }
    .app { height: 640px; }
    .bar { position: relative; background: none !important; }
    .bar-inner, main { max-width: none; padding-inline: 64px; }
    .bar-inner { height: 104px; padding-top: 28px; }
    .logo { min-height: 0 !important; padding: 0.3rem 1rem !important; border-width: 5px !important; font-size: 2rem !important; }
    .home { grid-template: 'words example' auto 'drop example' auto / 630px 1fr !important; gap: 14px 50px; align-items: start; padding: 8px 0 0; }
    .home .shout { font-size: 108px !important; }
    .drop { padding: 32px 0 120px !important; }
    .drop-words { max-width: none; }
    .drop-title { font-size: 33px !important; font-stretch: 84% !important; line-height: 1.16 !important; white-space: pre-line; }
    .drop-words p { margin-top: 2px; font-size: 22px; font-weight: 600; }
    .example { margin-top: -56px; }
    .example .sticker { font-size: 26px !important; }
    .example .tray { gap: 10px !important; margin-top: -78px !important; }
  `,
});
await social.evaluate(() => {
  document.querySelector('.drop-title').textContent = 'See what they give away.\nGet a copy that keeps quiet.';
  document.querySelector('.drop-words p').textContent = 'Works in your browser. Nothing is uploaded.';
});
writeFileSync(here('social-preview.png'), await shoot(social)); // GitHub wants a PNG here

await browser.close();
await server.close();
