# Raaz Faash

See what your photos give away, then download a clean copy. Everything happens in your browser.

Add JPEG, PNG or WebP photos to get a plain-language report (location, time, device and more), a risk rating with the reason, and a clean copy that has been re-scanned. With several photos, you also see what they reveal together, and can download them all as a ZIP.

## Setup

You need Node.js 22.12 or newer.

```sh
npm install
npm run dev           # local development
npm test              # unit tests
npm run test:browser  # builds, then tests the build in Google Chrome (must be installed)
npm run build         # type-checks and writes the site to dist/
npm run preview       # serves dist/ locally
```

## Deployment

The build is a folder of static files, so any static host works.

- **Vercel:** import the repository. It detects Vite: build command `npm run build`, output folder `dist`. `vercel.json` also sends the security policy as an HTTP header.
- **GitHub Pages:** run `npm run build` and publish the contents of `dist/`. Paths are relative, so it works under `username.github.io/repository/`. Pages can't send custom headers, so there the policy comes only from the page itself.

Don't turn on host features that add scripts, such as Vercel Analytics or the Vercel toolbar. They go against the purpose of the app, and the policy is designed to block them.

## How the privacy works

- There is no server, account, analytics or third-party request. Fonts are bundled with the site.
- The production page has a Content Security Policy (`csp.ts`) with `default-src 'none'` and `connect-src 'none'`. The browser refuses `fetch`, `XMLHttpRequest`, WebSocket and beacon requests, and images from other sites. The policy is not applied by `npm run dev`, which needs a connection for live reload.
- A policy can't stop a page from opening a link. The only outside link is "Open in map", which first warns that the coordinates and your IP address go to OpenStreetMap.
- Nothing is saved. Closing the tab forgets your photos.

## How cleaning works

1. The file is split into its parts. Only the parts needed to draw the picture are copied, including its colour profile. Everything else is left behind: EXIF, GPS, XMP, IPTC, comments, thumbnails, unknown data, and anything attached after the picture, such as a Motion Photo video.
2. The picture data is copied as it is, without re-compression.
3. If the photo relies on an orientation tag to look upright, it is redrawn upright instead. This is the only case that re-encodes the picture.
4. The result is read again with the same reader and also searched for known metadata markers. "Verified clean" and the download appear only if both checks pass.

Clean copies get neutral names such as `photo-1-clean.jpg`, because original names often contain a date.

## Risk ratings

All rules are in `src/lib/riskRules.ts`.

| Rating | When |
| --- | --- |
| High | Any GPS data |
| Medium | A serial number, a named person or place, a hidden thumbnail, an attached video, damaged metadata, or date and device together |
| Low | Any other metadata |
| Nothing found | No metadata, apart from a colour profile |

## Known limits

- **Clean doesn't mean anonymous.** Faces, signs, reflections and views can still identify people and places. Invisible watermarks and camera sensor patterns are not removed.
- **Your phone may hide the location first.** Some phones remove GPS data when a browser asks for a photo, so "nothing found" may not describe the original.
- **Rotated photos are re-encoded.** JPEG and WebP lose a little quality. Display P3 colour is kept for JPEG and WebP where the browser supports it. Other profiles, and rotated PNGs, are converted to sRGB. Browsers that can't write WebP produce a PNG.
- **Animated pictures with an orientation tag** are cleaned but not turned, because redrawing would lose the animation.
- **HDR extras** stored beside the main picture are removed, so some photos may look less bright on HDR screens.
- **Colour profiles are kept,** and a custom one can name the screen or software it was made for.
- **Maker notes** are listed by size but not decoded. A serial number stored only there is not shown in the report, though cleaning removes it.
- **Very large photos** can exceed a phone browser's memory, especially when they need rotating.
- Automated browser tests run in Chrome only.

## Future ideas

Not in version 1: accounts, a database, AI features, HEIC support, a browser extension and a mobile app.

## Fonts

Anybody and Instrument Sans, under the SIL Open Font License. See `public/font-licenses.txt`.
