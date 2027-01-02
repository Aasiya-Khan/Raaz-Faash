# Raaz Faash

**Your photos can tell strangers where you live.** Raaz Faash shows you what each one gives away, then makes a copy that keeps quiet. It all happens in your browser, and nothing is uploaded.

Raaz Faash (राज़ फ़ाश) means "secret revealed".

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/report-dark.webp">
  <img src="docs/screenshots/report-light.webp" alt="A photo of a lighthouse covered in stickers: its coordinates, a name, a date, the phone and a serial number. Beside it, the verdict: high risk, this photo shows where you were.">
</picture>

The pictures on this page show the app's own sample photo. Every detail in it is made up.

## What it does

- **Finds what's hidden.** Location, date, device, serial numbers, names, captions, hidden thumbnails and attached videos, in JPEG, PNG and WebP photos.
- **Says what it means.** You get a risk rating with the reason, and "What a stranger could work out": a few plain sentences, built by fixed rules from what is in the file. There is no guessing and no AI.
- **Makes a clean copy, then checks it.** The copy is scanned again, and "Verified clean" appears only if nothing is left.
- **Takes one photo or many.** Drop photos or whole folders anywhere on the page, or paste them. Filter them by risk, see what they reveal together, and download every clean copy as a ZIP.
- **Makes a share card.** For example, "My photo was hiding 8 secrets". It is drawn on your device and shows only counts and categories, never the photo or its details.
- **Speaks English and Hinglish.**
- **Works by keyboard and screen reader,** follows your light or dark setting, and keeps still if you prefer reduced motion.

### Three looks

| Sticker | Filmi | Case file |
| :---: | :---: | :---: |
| <img src="docs/screenshots/sticker.webp" alt="Home in the Sticker look: stretched lettering, torn paper, and stickers on a photo"> | <img src="docs/screenshots/filmi.webp" alt="Home in the Filmi look: a painted राज़ फ़ाश title, and someone peeking over a photo"> | <img src="docs/screenshots/casefile.webp" alt="Home in the Case file look: a manila folder, a clipped photo and a rubber stamp"> |
| Die-cut stickers, torn paper and lettering that shouts | A hand-painted Hindi thriller poster | A detective's dossier, stamped and blacked out |

All the artwork is original, drawn with SVG and CSS.

### On a phone

| The clean copy | What it adds up to | In Hinglish | The share card |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/phone-clean.webp" alt="The clean copy with a Raaz safe stamp on it"> | <img src="docs/screenshots/phone-story.webp" alt="What a stranger could work out, told in six short sentences"> | <img src="docs/screenshots/phone-hinglish.webp" alt="The report in Hinglish, in the Case file look"> | <img src="docs/screenshots/share-card.webp" alt="A poster that says: My photo was hiding 8 secrets. Where 1, when 1, who 2, device 2, hidden extras 2."> |

## How the privacy works

- **There is nowhere to send photos to.** No server, account, analytics, AI calls or third-party requests. Fonts are bundled with the site. Whoever hosts the page can see that you opened it, as with any website, but nothing about your photos.
- **The browser enforces it.** The built page has a Content Security Policy (`csp.ts`) with `default-src 'none'` and `connect-src 'none'`. The browser refuses `fetch`, `XMLHttpRequest`, WebSocket and beacon requests, and images from other sites. The policy is not applied by `npm run dev`, which needs a connection for live reload.
- **Photos are never saved.** They stay in the tab's memory, so closing or reloading it forgets them. The only things stored in your browser are your choices of look, light or dark, and language.
- **Your browser history learns nothing.** File names, places and dates never appear in this page's address or title. Addresses look like `#/photo/2`.
- **One link leaves the page.** A policy can't stop a page from opening a link. The only one is "Open in map", which first warns that the coordinates and your IP address go to OpenStreetMap. The map's address, with the coordinates, then also stays in your browser history.

**Don't take our word for it.** Open the app, turn off the internet, then check a photo and download the clean copy. It still works, because nothing has to be sent.

## How cleaning works

1. The file is split into its parts. Only the parts needed to draw the picture are copied, including its colour profile. Everything else is left behind: EXIF, GPS, XMP, IPTC, comments, thumbnails, unknown data, and anything attached after the picture, such as a Motion Photo video.
2. The picture data is copied as it is, without recompressing it.
3. If the photo relies on an orientation tag to look upright, it is redrawn upright instead. This is the only case that re-encodes the picture.
4. The result is read again with the same reader and also searched for known metadata markers. "Verified clean" and the download appear only if both checks pass.

Clean copies get neutral names such as `photo-1-clean.jpg`, because original names often contain a date. Share cards go through the same cleaning and checks before you can download them.

## Risk ratings

All rules are in `src/lib/riskRules.ts`.

| Rating | When |
| --- | --- |
| High | Any GPS data |
| Medium | A serial number, a named person or place, a hidden thumbnail, an attached video, damaged metadata, or date and device together |
| Low | Any other metadata |
| Nothing found | No metadata, apart from a colour profile |

## Setup

You need Node.js 22.12 or newer.

```sh
npm install
npm run dev           # local development
npm test              # unit tests
npm run test:browser  # builds, then tests the build in Google Chrome (must be installed)
npm run build         # type-checks and writes the site to dist/
npm run preview       # serves dist/ locally
npm run pictures      # retakes the pictures in docs/, also in Google Chrome
```

GitHub runs the unit tests and the build on every push.

### Where things are

- `src/lib/` reads, rates, cleans and verifies photos.
- `src/text.ts` holds every word of the app, in both languages. A missing translation is a build error.
- `src/styles/` has one file per look, plus `layout.css` for what they share.
- `src/card/` draws the share cards.

## Deployment

The build is a folder of static files, so any static host works.

- **Vercel:** import the repository. It detects Vite: build command `npm run build`, output folder `dist`. `vercel.json` also sends the security policy as an HTTP header.
- **GitHub Pages:** run `npm run build` and publish the contents of `dist/`. Paths are relative, so it works under `username.github.io/repository/`. Pages can't send custom headers, so there the policy comes only from the page itself.

Don't turn on host features that add scripts, such as Vercel Analytics or the Vercel toolbar. They go against the purpose of the app, and the policy is designed to block them.

## Known limits

- **Clean doesn't mean anonymous.** Faces, signs, reflections and views can still identify people and places. Invisible watermarks and camera sensor patterns are not removed.
- **Your phone may hide the location first.** Some phones remove GPS data when a browser asks for a photo, so "nothing found" may not describe the original.
- **HEIC photos aren't supported yet.** Export them as JPEG first.
- **Rotated photos are re-encoded.** JPEG and WebP lose a little quality. Display P3 colour is kept for JPEG and WebP where the browser supports it. Other profiles, and rotated PNGs, are converted to sRGB. Browsers that can't write WebP produce a PNG.
- **Animated pictures with an orientation tag** are cleaned but not turned, because redrawing would lose the animation.
- **HDR extras** stored beside the main picture are removed, so some photos may look less bright on HDR screens.
- **Colour profiles are kept,** and a custom one can name the screen or software it was made for.
- **Maker notes** are listed by size but not decoded. A serial number stored only there is not shown in the report, though cleaning removes it.
- **Very large photos** can exceed a phone browser's memory, especially when they need rotating. The page holds up to 200 photos at a time.
- **It needs the internet once, to load.** After that it works offline, but reloading without a connection may not.
- **Browser extensions** can see any page you let them read, and this one is no exception.
- **In Hinglish,** the raw metadata table keeps its technical names in English.
- Automated browser tests run in Chrome only.

## Future ideas

Not in version 1: accounts, a database, AI features, HEIC support, a browser extension and a mobile app.

## Fonts

- **Sticker:** Anybody and Instrument Sans
- **Filmi:** Ranga, Khand and Hind, which also cover Devanagari
- **Case file:** Stardos Stencil, Special Elite and Courier Prime

Special Elite is under the Apache License 2.0, and the others are under the SIL Open Font License. See `public/font-licenses.txt`.
