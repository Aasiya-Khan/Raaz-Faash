# Redesign v2: progress

Branch `redesign-v2`. Nothing here is pushed to `main`.

## Rules that must not break

Re-read before every stage.

- Photos never leave the device. No backend, analytics, AI calls, external fonts or third-party requests.
- Don't loosen the Content Security Policy in `csp.ts` or `vercel.json`.
- Don't weaken cleaning, verification or risk logic in `src/lib`. "Verified clean" only after the re-scan passes.
- Never delete, skip or weaken a test to make it pass. Change one only when the intended interface changed.
- No file names, coordinates or other photo details in the URL, page title or browser storage. Only theme, light/dark and language may be stored.
- Keyboard and screen reader use, WCAG AA contrast, visible focus, 44px targets, reduced motion.
- Keep the stickers, the loud stretched lettering and the playful tone.
- Add a dependency only if it's really needed, and bundle it.
- After each stage: `npm test`, `npm run build`, `npm run test:browser`, commit, push.

## Stages

- [x] 1. Navigation
- [x] 2. Drag and drop
- [x] 3. Three designs
- [x] 4. The reveal
- [x] 5. Standout features
- [x] 6. Polish and GitHub

## Decisions

**Navigation**

- `#/photo/2` holds the photo's number on this page, not its position. It still means the same photo after another one is removed.
- Previous, Next, arrow keys, swipe and the strip replace the current history step. Back leaves the photos in one go instead of replaying each one.
- Removing one photo also offers Undo, not only "Clear all". Undo has no timer, because timed messages are hard for some people to use. "Forget for good" drops the photos at once, and so does adding or removing more.
- The bottom bar shows on everything narrower than 1024px, so tablets get it too.
- Arrow keys are ignored while a button, link or scrolling region has focus.

**Drag and drop**

- The overlay hides 100 ms after the drag leaves unless it comes back, so moving between elements can't make it flicker. Mouse, touch and key events also clear it: browsers never send them during a drag, so one arriving means the drag ended.
- Things dragged from this page itself, such as the hero photo, are ignored.
- Clicking the hero photo does nothing, because people tap its stickers and would open the picker by mistake. Dropping on it works.
- The page holds 200 photos at a time. Each one is in memory twice, as the original and the clean copy. Anything over that is reported, not silently dropped.
- "Checking 3 of 8" is the overview's heading, with a thin bar under the header on every view. Screen readers hear the start and the result, not every photo.

**Three looks**

- A look is a set of attributes on `<html>` plus one stylesheet. Switching never touches the photos, the view or the scroll position.
- Saved under `raaz-faash` in local storage: look, light/dark and language only. Anything unexpected in there falls back to the defaults.
- Textures (torn edges, dots, felt) ship inside the script instead of as files. Otherwise, changing the look with the internet off would lose the paper behind the words. Fonts still load only when a look is used, so offline they fall back to system fonts.
- Devanagari font files load only when there is Hindi text, such as a name in the metadata. The राज़ फ़ाश title and the गोपनीय ("confidential") stamp are outlines, so they always look right.
- Special Elite is under the Apache License; the other fonts are under the Open Font License. All are in `public/font-licenses.txt`.
- The peeking figure in Filmi is drawn from scratch and is nobody in particular.
- Case file's red string goes behind captions so that they stay readable. It is decoration: "Together, they say even more" says the same in words.
- On small screens "Together" shows its most important line, with the rest behind a button.
- The skipped-files message now gives each reason with its own files.

**The reveal**

- It lasts at most 1.4 seconds and is only styling. Every word is on the page, and readable by a screen reader, from the first moment. With reduced motion it never starts.
- Any key, tap or scroll ends it. "Once per photo" is remembered in memory, not in storage.
- Each look has its own: stickers slap on, a poster rips in two, or black bars lift off typed labels.
- The "Raaz safe" stamp needs a copy that passed the re-scan. The example on Home doesn't get one, because nothing was verified there.
- "Hide stickers" is called "Hide tickets" in Filmi and "Hide labels" in Case file, to match what people see.

**What a stranger could work out**

- One fixed rule per kind of detail, in `src/lib/story.ts`. Each line says "could", and the weekday is the only thing added, because the date gives it for certain.
- A test goes through all 8192 mixes of details and checks that no line appears without its source in the file.
- It lives beside "Everything we found". When the clean copy is on show, it says there is nothing to tell.

**Share card**

- The drawing code only receives counts, so no detail of a photo can reach it. Two different photos with the same counts give exactly the same file, which a test checks.
- "Secrets" are the rows under "Everything we found". Damaged data is listed there but isn't counted.
- The photo is drawn face down, and Case file's black bars follow the counts, never the length of what was there.
- The card goes through the same cleaning and re-scan as a photo, because some browsers add details of their own to a PNG. If anything is found, it is held back.
- It is offered on a photo and, for all photos together, under the overview. It uses the current look, light or dark, and language.
- There is only a download, no share button: handing a file to another app should be a step people take themselves.

**Languages**

- Hinglish is Hindi in Latin letters, marked `hi-Latn`. It says "tum", and avoids verbs that would have to guess the reader's gender.
- Names, dates of the month, file formats and the risk levels stay in English, as people really say them. The list of shared words is in `tests/text.test.ts`.
- Each privacy promise and warning is checked in both languages for the same claims.
- The raw metadata table keeps the technical English names, and so does the reason a copy was held back, because that is for bug reports.

**How do I know it's private?**

- It names the one exception, "Open in map", instead of claiming that nothing ever leaves.
- Look and language can be picked on Home too, not only in Settings, so people find them.

**Polish**

- Every view was looked at in all three looks, light and dark, at 390x844, 768x1024 and 1366x768, in English and partly in Hinglish. Then also at 320, 360, 600, 1024, 1180 and 1920 pixels wide, and on phones held sideways.
- A photo that couldn't be checked gets the same layout as a report, with a print torn in two. It says what went wrong, what to do next, and that nothing was removed.
- When the clean copy is on show, "What a stranger could work out" shrinks to a strip, because there is nothing left to tell.
- With reduced motion, animations are off, not just very short. Lettering is measured as soon as it is set, and even the shortest transition gave it a wrong size.
- The wording is now "recompressed", without a hyphen. It means the same.
- Phones held sideways show the photo and the verdict side by side.
- Checked with no photos, 1, 5 and 30, including 30 of 12 megapixels each (72 MB): about half a second per photo, and the page never froze. Also long names, portrait and panoramic photos, damaged, empty and unsupported files, all in one go.
- Object URLs: each photo holds two or three, the open clean copy one more, and a download one for a minute. All are released. Seven small textures stay for as long as the page is open, on purpose.

**README and GitHub**

- All pictures in `docs/` are taken by `docs/pictures.mjs` from the built app, with only the sample photo in it. `npm run pictures` takes them again after a change in design.
- Screenshots are WebP, which is much smaller than PNG. The social preview is a PNG, because GitHub asks for one.
- The README says what is stored (look, light or dark, language) instead of "nothing is saved".
- The workflow runs the unit tests and the build, as planned. The browser tests stay local.

**Bugs found and fixed on the way**

- Filmi's painted rays let Home scroll far past the footer. Decoration can no longer make the page longer.
- For people with reduced motion, Sticker's big lettering ran off the screen.
- Case file's stamp covered a button or a word at some widths. It now finds its place by the size of the envelope, and a test checks 59 widths.
- Case file's brown envelope was a little too dark for its text.
- A long file name stretched the overview past the edge of a phone screen, and a long author name was cut off in the report. Both now wrap, and a test looks for anything sticking out of the screen, even if it is clipped.
- Tabbing to the sticky header scrolled the page up. Chrome counted the header as out of view because of the page's scroll padding.

**Code**

- All wording is in `src/text.ts`. The rules in `riskRules.ts` kept their conditions and ids; only their sentences moved.
- Files that aren't photos are found by looking inside them, before anything opens. They are listed in one message instead of becoming cards. System files such as `.DS_Store` are skipped silently.
- `src/library.ts` is the only place that creates and releases photos.

**Tests changed because the interface changed**

- `app.test.ts`, mixed files: the "doesn't make the photo anonymous" text is now checked on that photo's own view.
- `themes.test.ts`: looks for the pickers inside the Settings panel, because Home now has them as well, and expects `language` in what is stored.
- Tests written in Stage 1 that measure positions on a photo's view now wait for the reveal to end first.
- `text.test.ts`: expects "recompressed" instead of "re-compressed".
- `drop.test.ts`, opening the picker: listens for the picker before measuring and clicking. It sometimes failed on a busy computer, because the click overtook Playwright. What it checks is the same.

## Problems

None that block anything. To know about:

- No pull request was opened, because the `gh` CLI isn't installed here. Open one at https://github.com/Aasiya-Khan/Raaz-Faash/compare/main...redesign-v2
- GitHub's social preview can't be set from the repository. Upload `docs/social-preview.png` under Settings, General, Social preview.
- Automatic accessibility checks report the contrast of Sticker's big lettering. That is a false alarm: they mistake the white cut-out edge for the colour of the letters. Measured from the pixels, everything passes.
- Everything was tested in Chrome only. Safari and Firefox haven't been tried.

## Next

Nothing planned. Everything in the brief is done, apart from opening the pull request.
