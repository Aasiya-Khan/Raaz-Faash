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
- [ ] 3. Three designs
- [ ] 4. The reveal
- [ ] 5. Standout features
- [ ] 6. Polish and GitHub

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

**Code**

- All wording is in `src/text.ts`. The rules in `riskRules.ts` kept their conditions and ids; only their sentences moved.
- Files that aren't photos are found by looking inside them, before anything opens. They are listed in one message instead of becoming cards. System files such as `.DS_Store` are skipped silently.
- `src/library.ts` is the only place that creates and releases photos.

**Tests changed because the interface changed**

- `app.test.ts`, mixed files: the "doesn't make the photo anonymous" text is now checked on that photo's own view.

## Problems

- None open.

## Next

Stage 3.
