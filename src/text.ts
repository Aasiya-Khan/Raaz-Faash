/** Every word the app shows, in one place. The type makes a missing translation a build error. */
import type { Detected } from './lib/formats/detect';
import type { SecretKind } from './lib/report';
import type { RiskLevel, RuleId } from './lib/riskRules';
import type { Theme } from './settings';

const photos = (n: number) => `${n} ${n === 1 ? 'photo' : 'photos'}`;

export const en = {
  app: {
    name: 'Raaz Faash',
    home: 'Raaz Faash, home',
    skip: 'Skip to content',
    footer: 'Everything happens in your browser. This page blocks its own network requests, so it can’t upload your photos.',
  },

  /** Browser history keeps page titles, so these never say anything about a photo. */
  titles: {
    home: 'Raaz Faash: see what your photos give away',
    photos: 'All photos | Raaz Faash',
    photo: (n: number, total: number) => `Photo ${n} of ${total} | Raaz Faash`,
  },

  nav: {
    label: 'Main',
    all: 'All photos',
    add: 'Add photos',
    settings: 'Settings',
  },

  home: {
    shout: ['Your photos', 'are telling', 'on you'],
    lede: 'Photos can store where you were, when, and on which phone. See what yours give away, then get a copy that keeps quiet.',
    back: (n: number) => (n === 1 ? 'Back to your photo' : `Back to your ${n} photos`),
    sceneAlt: 'Illustration of a lighthouse by the sea',
    /** What you do to the made-up secrets in each theme. */
    remove: { sticker: 'Peel off: ', filmi: 'Tear up: ', casefile: 'Black out: ' } satisfies Record<Theme, string>,
    hint: {
      sticker: 'A made-up example. Peel off the stickers',
      filmi: 'A made-up example. Tear up the tickets',
      casefile: 'A made-up example. Black out the labels',
    } satisfies Record<Theme, string>,
    hintDrop: (hint: string) => `${hint}, or drop your own photo on it.`,
    hintTouch: (hint: string) => `${hint}.`,
    done: 'Nothing left to tell. That’s a clean copy.',
    again: 'Put them back',
  },

  add: {
    title: 'Drop your photos anywhere',
    titleTouch: 'Choose your photos',
    body: 'JPEG, PNG or WebP, or a whole folder. Pasting works too. They stay on this device and are never uploaded.',
    bodyTouch: 'JPEG, PNG or WebP. Pasting works too. They stay on this device and are never uploaded.',
    overlay: ['Drop it.', 'We’ll keep it quiet.'],
    choose: 'Choose photos',
    sample: 'Try a sample photo',
    sampleFailed: 'The sample photo couldn’t be made in this browser. Try one of your own.',
  },

  overview: {
    title: (telling: number, total: number) =>
      telling === 0
        ? total === 1 ? 'This photo keeps quiet.' : `All ${total} photos keep quiet.`
        : total === 1 ? 'This photo is telling on you.' : `${telling} of ${total} photos are telling on you.`,
    checking: (n: number, total: number) => `Checking ${n} of ${total}`,
    checkingAll: (total: number) => `Checking ${photos(total)}.`,
    filters: 'Filter by risk',
    filter: { all: 'All', high: 'High', medium: 'Medium', low: 'Low', none: 'None', failed: 'Not checked', working: 'Checking' },
    showing: (n: number, total: number) => `Showing ${n} of ${photos(total)}.`,
    grid: 'Your photos',
    item: (n: number) => `Photo ${n}`,
    zip: (n: number) => `Download all ${n} as ZIP`,
    zipFailed: 'The ZIP couldn’t be made, probably because the photos are too large. Download them one at a time.',
    clear: 'Clear all',
  },

  undo: {
    removed: (n: number) => (n === 1 ? '1 photo removed.' : `${n} photos cleared.`),
    undo: 'Undo',
    forget: 'Forget for good',
  },

  messages: {
    skipped: (n: number) => (n === 1 ? 'We skipped 1 file.' : `We skipped ${n} files.`),
    names: (names: string[], more: number) => `${names.join(', ')}${more ? ` and ${more} more` : ''}: `,
    nothing: 'We didn’t find any photos in there.',
    full: (left: number, most: number) =>
      `This page holds ${most} photos at a time, so ${photos(left)} didn’t fit. Clear these first, then add the rest.`,
    close: 'Close this message',
  },

  together: {
    title: 'Together, they say even more',
    more: (n: number) => `Show ${n} more`,
    near: (n: number) => `${n} were taken within 100 metres of each other. Repeat visits can reveal a home or workplace.`,
    spread: (n: number, km: string) => `${n} show locations, up to ${km} km apart. Together they trace where you’ve been.`,
    serial: (n: number) => `${n} share a serial number, which suggests the same camera or lens took them.`,
    person: (n: number) => `${n} name the same author or owner.`,
    dates: (from: string, to: string) => `Their dates run from ${from} to ${to}.`,
  },

  detail: {
    position: (n: number, total: number) => `${n} of ${total}`,
    previous: 'Previous',
    next: 'Next',
    strip: 'Jump to a photo',
    stripItem: (n: number, risk: string) => `Photo ${n}, ${risk}`,
    checking: 'Checking your photo…',
    failed: 'We couldn’t check this file',
    originalAlt: (name: string) => `Your photo, ${name}`,
    cleanAlt: (name: string) => `Clean copy of ${name}`,
    versions: 'Which version to show',
    original: 'Original',
    clean: 'Clean copy',
    hideStickers: { sticker: 'Hide stickers', filmi: 'Hide tickets', casefile: 'Hide labels' } satisfies Record<Theme, string>,
    quiet: 'This copy keeps quiet.',
    quietBody: 'The hidden details are gone from this copy.',
    notAnonymous:
      'That doesn’t make the photo anonymous. Faces, street signs, uniforms, reflections and the view from a window can still show who or where you are.',
    maybeStripped: 'Some phones remove the location when you pick a photo in a browser, so the original may still have it.',
    remove: 'Remove',
    removeNamed: (name: string) => `Remove ${name}`,
    found: 'Everything we found',
    notFound: (list: string) => `Nothing about ${list}.`,
    or: ' or ',
    thumbnailAlt: 'The hidden thumbnail stored in this photo',
    raw: (n: number) => `All raw metadata (${n})`,
    rawRegion: 'Raw metadata',
    rawGroup: 'Group',
    rawName: 'Name',
    rawValue: 'Value',
  },

  clean: {
    download: 'Download clean copy',
    verified: 'Verified clean',
    /** Stamped on a copy that passed the re-scan. One word to a line. */
    stamp: ['Raaz', 'safe'],
    copied: 'We re-scanned the copy and found no hidden details. The picture itself was not re-compressed.',
    redrawn:
      'We re-scanned the copy and found no hidden details. This photo was stored sideways or flipped, so it was redrawn upright at high quality. Colours may differ very slightly.',
    sideways: 'This animated picture may now appear sideways.',
    none: 'No clean copy.',
    heldBack: 'It failed the re-scan, so it was held back.',
    errors: {
      turn: 'This photo is stored sideways, and your browser couldn’t turn it upright. It’s probably too large.',
      broken: 'The cleaned copy didn’t open correctly, so it was discarded.',
      other: 'This photo couldn’t be cleaned.',
    },
  },

  map: {
    open: 'Open in map',
    title: 'This sends the location to OpenStreetMap',
    body: 'The map opens in a new tab. OpenStreetMap will receive these coordinates and your IP address, but not your photo.',
    confirm: 'Send and open map',
    cancel: 'Cancel',
  },

  settings: {
    title: 'Settings',
    theme: 'Look',
    themes: { sticker: 'Sticker', filmi: 'Filmi', casefile: 'Case file' } satisfies Record<Theme, string>,
    mode: 'Light or dark',
    system: 'Auto',
    light: 'Light',
    dark: 'Dark',
    done: 'Done',
  },

  risk: {
    high: 'High risk',
    medium: 'Medium risk',
    low: 'Low risk',
    none: 'Nothing found',
    failed: 'Not checked',
    working: 'Checking',
  } satisfies Record<RiskLevel | 'failed' | 'working', string>,

  /** One line that says the most revealing thing about a photo. */
  headline: {
    none: 'No hidden details found.',
    coordinates: 'This photo shows where you were.',
    gps: 'This photo has location data.',
    place: 'This photo names a place.',
    person: 'This photo names someone.',
    serial: 'This photo can be traced to one camera.',
    video: 'This photo has a video hidden in it.',
    thumbnail: 'This photo has a hidden copy inside.',
    timeAndDevice: 'This photo shows when and how it was taken.',
    unreadable: 'This photo has hidden data we can’t fully read.',
    little: 'This photo gives away very little.',
  },

  reasons: {
    none: 'There is no location, date or device information stored in this file.',
    low: 'It has a few technical details, but nothing that clearly points to you.',
    gps: 'It contains GPS coordinates, which can point to a home, school or workplace.',
    'gps-partial': 'It contains GPS data, although no usable coordinates could be read from it.',
    place: 'It names a place.',
    serial: 'It contains a serial number, which can link your photos to each other.',
    person: 'It names a person as the author or owner.',
    thumbnail: 'It contains a small hidden copy of the picture, which may show things you later cropped out.',
    video: 'A short video clip is attached to the photo, possibly with sound.',
    'time-and-device': 'It shows both when the photo was taken and which device took it.',
    unreadable: 'Some of its hidden data is damaged, so there may be more than we can show.',
  } satisfies Record<RuleId | 'none' | 'low', string>,

  kinds: {
    where: 'Where',
    when: 'When',
    who: 'Who',
    device: 'Device',
    extra: 'Hidden extras',
  } satisfies Record<SecretKind, string>,

  findings: {
    coordinates: 'GPS coordinates',
    gps: 'GPS data',
    gpsValue: 'Present, but no usable coordinates',
    place: 'Named place',
    date: 'Date',
    person: 'Author or owner',
    copyright: 'Copyright',
    device: 'Phone or camera',
    lens: 'Lens',
    serial: (n: number) => (n > 1 ? 'Serial numbers' : 'Serial number'),
    caption: 'Caption or comment',
    software: 'Software',
    thumbnail: 'Hidden thumbnail',
    thumbnailValue: 'A small copy of the picture',
    video: 'Attached video',
    videoValue: 'A short clip stored after the picture',
    damaged: 'Damaged data',
    damagedValue: 'Some details could not be read',
  },

  stickers: {
    serial: (value: string) => `Serial ${value}`,
    thumbnail: 'Hidden copy inside',
    video: 'Hidden video clip',
  },

  /** Why a file was turned away before it was read. */
  unsupported: {
    empty: 'This file is empty.',
    heic: "HEIC photos aren't supported yet. Export or share the photo as a JPEG, then try again.",
    avif: "AVIF files aren't supported. Use a JPEG, PNG or WebP.",
    gif: "GIF files aren't supported. Use a JPEG, PNG or WebP.",
    tiff: "TIFF files aren't supported. Use a JPEG, PNG or WebP.",
    unknown: "This doesn't look like a JPEG, PNG or WebP photo.",
  } satisfies Record<Exclude<Detected, 'jpeg' | 'png' | 'webp'> | 'empty', string>,

  failures: {
    damaged: 'This photo is damaged or incomplete, so it can’t be checked safely.',
    undrawable: 'This photo is damaged, and your browser can’t display it.',
    unopenable: 'This file couldn’t be opened. It may be too large, or may have been moved.',
    unexpected: 'Something went wrong while checking this photo.',
  },

  format: {
    number: (n: number) => n.toLocaleString('en'),
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    dateAndTime: (date: string, time: string) => `${date} at ${time}`,
  },
};

export type Text = typeof en;
