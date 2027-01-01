/** Every word the app shows, in one place. The type makes a missing translation a build error. */
import type { Detected } from './lib/formats/detect';
import type { SecretKind } from './lib/report';
import type { RiskLevel, RuleId } from './lib/riskRules';
import type { Language, Theme } from './settings';

const photos = (n: number) => `${n} ${n === 1 ? 'photo' : 'photos'}`;

export const en = {
  app: {
    name: 'Raaz Faash',
    home: 'Raaz Faash, home',
    skip: 'Skip to content',
    footer: 'Everything happens in your browser, and your photos are never uploaded. Turn off the internet and see for yourself.',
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
    look: 'Pick a look',
  },

  privacy: {
    title: 'How do I know it’s private?',
    lead: 'Don’t take our word for it. Try it with the internet off.',
    steps: [
      'Turn off Wi-Fi and mobile data. The page is already loaded, so it keeps working.',
      'Check a photo and download the clean copy.',
      'It all works, because your photo never had to go anywhere.',
    ],
    offline: 'You’re offline right now. Go ahead, try it.',
    rule: 'Your browser also holds this page to a rule: no connections, no forms, and nothing from other sites. It can only load its own files, such as fonts.',
    exception: '“Open in map” is the one exception. It sends the coordinates to OpenStreetMap, not the photo, and it always asks first.',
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
    stillHidden: 'There is no clean copy, so anything hidden in this file is still there.',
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

  /** Each line says what the metadata says and no more. "Could", never "is". */
  story: {
    title: 'What a stranger could work out',
    spot: (coordinates: string) => `The coordinates ${coordinates} could lead them to the spot where it was taken.`,
    place: (place: string) => `It names ${place}, which could suggest where it was taken.`,
    gps: 'It has location data that we couldn’t read. Another tool might manage to.',
    whenThere: (when: string) => `The date inside could suggest when you were there: ${when}.`,
    when: (when: string) => `The date inside could suggest when it was taken: ${when}.`,
    who: (name: string) => `The name ${name} could suggest who took it, or whose camera it was.`,
    copyright: (line: string) => `The copyright line could suggest whose photo it is: ${line}.`,
    device: (device: string) => `It could suggest what you carry: ${device}.`,
    serial: 'The serial number could link it to other photos from the same camera or lens, even ones shared under another name.',
    thumbnail: 'A small hidden copy could still show things that were cropped out later.',
    video: 'A short clip inside could show, or say, more than the photo does.',
    caption: 'Anyone who opens the file could read the caption or comment inside.',
    unreadable: 'Some of the hidden data is damaged, so there could be more.',
    software: (name: string) => `It mentions some software, ${name}. On its own, that says very little.`,
    little: 'There are a few technical details, but nothing that clearly points to you.',
    parts: { who: 'a name', where: 'a place', when: 'a date' },
    sum: (parts: string[]) => `That’s ${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}, all from one photo.`,
    quiet: 'Nothing from this copy. Its hidden details are gone.',
  },

  share: {
    open: 'Make a share card',
    title: 'Your share card',
    body: 'Only counts and categories go on the card. No photo, place, name, number, date or file name.',
    /** The card's headline, line by line. The loud line is the one to shout. */
    headline: (secrets: number, total: number): { text: string; loud?: true }[] => [
      { text: total === 1 ? 'My photo' : `My ${total} photos` },
      { text: total === 1 ? 'was hiding' : 'were hiding' },
      { text: `${secrets.toLocaleString('en')} ${secrets === 1 ? 'secret' : 'secrets'}`, loud: true },
    ],
    tagline: 'What are yours hiding?',
    making: 'Drawing your card…',
    verified: 'Re-scanned: nothing is hidden in the card.',
    heldBack: 'The card failed the re-scan, so it was held back.',
    failed: 'The card couldn’t be made in this browser.',
    download: 'Download card',
    close: 'Close',
  },

  clean: {
    download: 'Download clean copy',
    verified: 'Verified clean',
    /** Stamped on a copy that passed the re-scan. One word to a line. */
    stamp: ['Raaz', 'safe'],
    copied: 'We re-scanned the copy and found no hidden details. The picture itself was not recompressed.',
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
    language: 'Language',
    /** Each in its own language, so people can find theirs. */
    languages: { en: 'English', hinglish: 'Hinglish' } satisfies Record<Language, string>,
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
  nextSteps: {
    damaged: 'Open it in your photo app, export it as a new JPEG, and add that one.',
    undrawable: 'Open it in another app, export it as a new JPEG, and add that one.',
    unopenable: 'If it moved, add it again from its new place. If it’s very large, export a smaller copy first.',
    unexpected: 'Remove it and add it again. If that doesn’t help, export it as a new JPEG and add that one.',
  },

  format: {
    number: (n: number) => n.toLocaleString('en'),
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    dateAndTime: (date: string, time: string) => `${date} at ${time}`,
    weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    weekday: (day: string, date: string) => `${day} ${date}`,
  },
};

export type Text = typeof en;

const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/**
 * Hinglish: Hindi as people type it, mixed with the English they'd really use. Says "tum", like a friend would.
 * Sentences about the reader avoid verbs that would have to guess their gender.
 */
export const hinglish: Text = {
  app: {
    name: 'Raaz Faash',
    home: 'Raaz Faash, home',
    skip: 'Seedha content par jao',
    footer: 'Sab kuch tumhare browser mein hota hai, aur tumhari photos kabhi upload nahi hoti. Internet band karke khud dekh lo.',
  },

  titles: {
    home: 'Raaz Faash: dekho tumhari photos kya bata rahi hain',
    photos: 'Saari photos | Raaz Faash',
    photo: (n, total) => `Photo ${n}/${total} | Raaz Faash`,
  },

  nav: {
    label: 'Main menu',
    all: 'Saari photos',
    add: 'Photos add karo',
    settings: 'Settings',
  },

  home: {
    shout: ['Tumhari photos', 'pol khol', 'rahi hain'],
    lede: 'Photo mein likha ho sakta hai ki wo kahan, kab aur kis phone se li gayi. Dekho tumhari kya bata rahi hain, phir aisi copy lo jo chup rahe.',
    back: (n) => (n === 1 ? 'Apni photo par wapas' : `Apni ${n} photos par wapas`),
    sceneAlt: 'Samundar kinare ek lighthouse ki drawing',
    remove: { sticker: 'Utaro: ', filmi: 'Phaado: ', casefile: 'Kaala karo: ' },
    hint: {
      sticker: 'Ye ek banaya hua example hai. Stickers utaro',
      filmi: 'Ye ek banaya hua example hai. Tickets phaado',
      casefile: 'Ye ek banaya hua example hai. Labels kaale karo',
    },
    hintDrop: (hint) => `${hint}, ya apni photo is par drop karo.`,
    hintTouch: (hint) => `${hint}.`,
    done: 'Ab batane ko kuch nahi bacha. Clean copy aisi hi hoti hai.',
    again: 'Wapas lagao',
    look: 'Apna look chuno',
  },

  privacy: {
    title: 'Kaise pata chale ki ye private hai?',
    lead: 'Sirf hamari baat mat maano. Internet band karke khud try karo.',
    steps: [
      'Wi-Fi aur mobile data band karo. Page load ho chuka hai, isliye chalta rahega.',
      'Ek photo check karo aur clean copy download karo.',
      'Sab chalega, kyunki tumhari photo ko kahin jaana hi nahi tha.',
    ],
    offline: 'Tum abhi offline ho. Chalo, try karo.',
    rule: 'Tumhara browser is page par ek rule bhi lagata hai: koi connection nahi, koi form nahi, aur doosri sites se kuch nahi. Ye sirf apni files load kar sakta hai, jaise fonts.',
    exception: 'Bas “Map mein kholo” alag hai. Wo coordinates OpenStreetMap ko bhejta hai, photo nahi, aur hamesha pehle poochhta hai.',
  },

  add: {
    title: 'Photos kahin bhi drop karo',
    titleTouch: 'Apni photos chuno',
    body: 'JPEG, PNG ya WebP, ya poora folder. Paste bhi chalta hai. Photos isi device par rehti hain aur kabhi upload nahi hoti.',
    bodyTouch: 'JPEG, PNG ya WebP. Paste bhi chalta hai. Photos isi device par rehti hain aur kabhi upload nahi hoti.',
    overlay: ['Chhod do.', 'Raaz, raaz rahega.'],
    choose: 'Photos chuno',
    sample: 'Sample photo try karo',
    sampleFailed: 'Is browser mein sample photo nahi ban payi. Apni koi photo try karo.',
  },

  overview: {
    title: (telling, total) =>
      telling === 0
        ? total === 1 ? 'Ye photo chup hai.' : `Saari ${total} photos chup hain.`
        : total === 1 ? 'Ye photo pol khol rahi hai.' : `${total} mein se ${telling} ${telling === 1 ? 'photo pol khol rahi hai' : 'photos pol khol rahi hain'}.`,
    checking: (n, total) => `Check ho rahi hai: ${n}/${total}`,
    checkingAll: (total) => `${photos(total)} check ho rahi ${total === 1 ? 'hai' : 'hain'}.`,
    filters: 'Risk ke hisaab se dekho',
    filter: { all: 'Sab', high: 'High', medium: 'Medium', low: 'Low', none: 'Kuch nahi', failed: 'Check nahi hui', working: 'Check ho rahi' },
    showing: (n, total) => `${total} mein se ${photos(n)} dikh rahi ${n === 1 ? 'hai' : 'hain'}.`,
    grid: 'Tumhari photos',
    item: (n) => `Photo ${n}`,
    zip: (n) => `Saari ${n} ZIP mein download karo`,
    zipFailed: 'ZIP nahi ban payi, shayad photos bahut badi hain. Ek-ek karke download karo.',
    clear: 'Sab hatao',
  },

  undo: {
    removed: (n) => `${photos(n)} hata di.`,
    undo: 'Wapas lao',
    forget: 'Hamesha ke liye bhula do',
  },

  messages: {
    skipped: (n) => (n === 1 ? 'Humne 1 file chhod di.' : `Humne ${n} files chhod di.`),
    names: (names, more) => `${names.join(', ')}${more ? ` aur ${more} files` : ''}: `,
    nothing: 'Usme koi photo nahi mili.',
    full: (left, most) => `Ye page ek baar mein ${most} photos rakhta hai, isliye ${photos(left)} reh gayi. Pehle inhe hatao, phir baaki add karo.`,
    close: 'Ye message band karo',
  },

  together: {
    title: 'Saath mein ye aur bhi zyada batati hain',
    more: (n) => `${n} aur dikhao`,
    near: (n) => `${n} photos ek doosre se 100 metre ke andar li gayi. Ek hi jagah baar-baar jaane se ghar ya kaam ki jagah ka pata chal sakta hai.`,
    spread: (n, km) => `${n} photos mein location hai, ek doosre se ${km} km tak door. Saath mein inse tumhare safar ka pata chalta hai.`,
    serial: (n) => `${n} photos ka serial number ek hi hai, yaani shayad ek hi camera ya lens se li gayi.`,
    person: (n) => `${n} photos mein ek hi author ya owner ka naam hai.`,
    dates: (from, to) => `Inki dates ${from} se ${to} tak hain.`,
  },

  detail: {
    position: (n, total) => `${n}/${total}`,
    previous: 'Pichhli',
    next: 'Agli',
    strip: 'Kisi photo par jao',
    stripItem: (n, risk) => `Photo ${n}: ${risk}`,
    checking: 'Tumhari photo check ho rahi hai…',
    failed: 'Ye file check nahi ho payi',
    stillHidden: 'Iski clean copy nahi bani, isliye is file mein jo kuch chhupa hai, wo ab bhi wahin hai.',
    originalAlt: (name) => `Tumhari photo, ${name}`,
    cleanAlt: (name) => `${name} ki clean copy`,
    versions: 'Kaunsi copy dekhni hai',
    original: 'Original',
    clean: 'Clean copy',
    hideStickers: { sticker: 'Stickers chhupao', filmi: 'Tickets chhupao', casefile: 'Labels chhupao' },
    quiet: 'Ye copy chup rahegi.',
    quietBody: 'Is copy se chhupi details hat chuki hain.',
    notAnonymous:
      'Iska matlab ye nahi ki photo anonymous ho gayi. Chehre, street signs, uniform, reflections aur khidki ka view ab bhi dikha sakte hain ki tum kaun ho ya kahan ho.',
    maybeStripped: 'Kuch phones browser mein photo chunte waqt location hata dete hain, isliye original mein location ab bhi ho sakti hai.',
    remove: 'Hatao',
    removeNamed: (name) => `${name} hatao`,
    found: 'Jo kuch hume mila',
    notFound: (list) => `Inke baare mein kuch nahi: ${list}.`,
    or: ' ya ',
    thumbnailAlt: 'Is photo ke andar chhupi chhoti copy',
    raw: (n) => `Saara raw metadata (${n})`,
    rawRegion: 'Raw metadata ki list',
    rawGroup: 'Group',
    rawName: 'Naam',
    rawValue: 'Value',
  },

  story: {
    title: 'Koi ajnabi kya pata laga sakta hai',
    spot: (coordinates) => `Coordinates ${coordinates} se us jagah tak pahuncha ja sakta hai jahan photo li gayi.`,
    place: (place) => `Isme ${place} ka naam hai, jisse andaza lag sakta hai ki photo kahan li gayi.`,
    gps: 'Isme location data hai jo hum nahi padh paaye. Shayad koi doosra tool padh le.',
    whenThere: (when) => `Andar ki date se andaza lag sakta hai ki tumhari photo wahan kab li gayi: ${when}.`,
    when: (when) => `Andar ki date se andaza lag sakta hai ki photo kab li gayi: ${when}.`,
    who: (name) => `${name} naam se andaza lag sakta hai ki photo kisne li, ya camera kiska tha.`,
    copyright: (line) => `Copyright line se andaza lag sakta hai ki photo kiski hai: ${line}.`,
    device: (device) => `Isse andaza lag sakta hai ki tumhare paas kaunsa device hai: ${device}.`,
    serial: 'Serial number ise usi camera ya lens ki doosri photos se jod sakta hai, chahe wo kisi aur naam se share hui hon.',
    thumbnail: 'Ek chhoti chhupi copy mein wo cheezein ab bhi dikh sakti hain jo baad mein crop ki gayi.',
    video: 'Andar ka chhota clip photo se zyada dikha, ya suna, sakta hai.',
    caption: 'File kholne wala koi bhi andar ka caption ya comment padh sakta hai.',
    unreadable: 'Kuch chhupa data damaged hai, isliye aur bhi kuch ho sakta hai.',
    software: (name) => `Isme ek software ka naam hai, ${name}. Akele isse zyada kuch pata nahi chalta.`,
    little: 'Kuch technical details hain, par aisa kuch nahi jo saaf taur par tumhari taraf ishaara kare.',
    parts: { who: 'naam', where: 'jagah', when: 'date' },
    sum: (parts) => `${capital(parts.slice(0, -1).join(', '))} aur ${parts.at(-1)}, sab ek hi photo se.`,
    quiet: 'Is copy se kuch nahi. Chhupi details hat chuki hain.',
  },

  share: {
    open: 'Share card banao',
    title: 'Tumhara share card',
    body: 'Card par sirf ginti aur categories jaati hain. Photo, jagah, naam, number, date ya file ka naam nahi.',
    headline: (secrets, total) => [
      { text: total === 1 ? 'Meri photo' : `Meri ${total} photos` },
      { text: `${secrets.toLocaleString('en-IN')} raaz`, loud: true },
      { text: 'chhupa rahi thi' },
    ],
    tagline: 'Tumhari photos kya chhupa rahi hain?',
    making: 'Tumhara card ban raha hai…',
    verified: 'Dobara scan kiya: card mein kuch chhupa nahi hai.',
    heldBack: 'Card dobara scan mein pass nahi hua, isliye rok liya gaya.',
    failed: 'Is browser mein card nahi ban paya.',
    download: 'Card download karo',
    close: 'Band karo',
  },

  clean: {
    download: 'Clean copy download karo',
    verified: 'Verified clean',
    stamp: ['Raaz', 'safe'],
    copied: 'Humne copy ko dobara scan kiya aur koi chhupi detail nahi mili. Picture ko dobara compress nahi kiya gaya.',
    redrawn:
      'Humne copy ko dobara scan kiya aur koi chhupi detail nahi mili. Ye photo file mein aadi ya ulti save thi, isliye ise high quality mein seedha karke dobara banaya gaya. Colours mein halka sa fark ho sakta hai.',
    sideways: 'Ye animated picture ab aadi dikh sakti hai.',
    none: 'Clean copy nahi bani.',
    heldBack: 'Ye dobara scan mein pass nahi hui, isliye rok li gayi.',
    errors: {
      turn: 'Ye photo file mein aadi save hai, aur tumhara browser ise seedha nahi kar paya. Shayad ye bahut badi hai.',
      broken: 'Clean ki hui copy theek se nahi khuli, isliye hata di gayi.',
      other: 'Ye photo clean nahi ho payi.',
    },
  },

  map: {
    open: 'Map mein kholo',
    title: 'Isse location OpenStreetMap ko chali jayegi',
    body: 'Map naye tab mein khulega. OpenStreetMap ko ye coordinates aur tumhara IP address milega, par tumhari photo nahi.',
    confirm: 'Bhejo aur map kholo',
    cancel: 'Rehne do',
  },

  settings: {
    title: 'Settings',
    theme: 'Look',
    themes: { sticker: 'Sticker', filmi: 'Filmi', casefile: 'Case file' },
    mode: 'Light ya dark',
    system: 'Auto',
    light: 'Light',
    dark: 'Dark',
    language: 'Bhasha',
    languages: { en: 'English', hinglish: 'Hinglish' },
    done: 'Ho gaya',
  },

  risk: {
    high: 'High risk',
    medium: 'Medium risk',
    low: 'Low risk',
    none: 'Kuch nahi mila',
    failed: 'Check nahi hui',
    working: 'Check ho rahi hai',
  },

  headline: {
    none: 'Koi chhupi detail nahi mili.',
    coordinates: 'Ye photo bata rahi hai ki kahan li gayi.',
    gps: 'Is photo mein location data hai.',
    place: 'Is photo mein ek jagah ka naam hai.',
    person: 'Is photo mein kisi ka naam hai.',
    serial: 'Is photo se ek khaas camera tak pahuncha ja sakta hai.',
    video: 'Is photo mein ek video chhupa hai.',
    thumbnail: 'Is photo ke andar ek chhupi copy hai.',
    timeAndDevice: 'Ye photo bata rahi hai ki kab aur kis device se li gayi.',
    unreadable: 'Is photo mein aisa chhupa data hai jo hum poora nahi padh paaye.',
    little: 'Ye photo bahut kam batati hai.',
  },

  reasons: {
    none: 'Is file mein koi location, date ya device ki jaankari nahi hai.',
    low: 'Isme kuch technical details hain, par aisa kuch nahi jo saaf taur par tumhari taraf ishaara kare.',
    gps: 'Isme GPS coordinates hain, jo ghar, school ya kaam ki jagah tak le ja sakte hain.',
    'gps-partial': 'Isme GPS data hai, par usme se koi kaam ke coordinates nahi padhe ja sake.',
    place: 'Isme ek jagah ka naam hai.',
    serial: 'Isme serial number hai, jo tumhari photos ko aapas mein jod sakta hai.',
    person: 'Isme author ya owner ke taur par kisi ka naam hai.',
    thumbnail: 'Isme picture ki ek chhoti chhupi copy hai, jisme wo cheezein dikh sakti hain jo baad mein crop ki gayi.',
    video: 'Photo ke saath ek chhota video clip juda hai, shayad awaaz ke saath.',
    'time-and-device': 'Isse pata chalta hai ki photo kab li gayi aur kis device se.',
    unreadable: 'Iska kuch chhupa data damaged hai, isliye jitna hum dikha pa rahe hain usse zyada ho sakta hai.',
  },

  kinds: {
    where: 'Kahan',
    when: 'Kab',
    who: 'Kaun',
    device: 'Device',
    extra: 'Chhupi cheezein',
  },

  findings: {
    coordinates: 'GPS coordinates',
    gps: 'GPS data',
    gpsValue: 'Hai, par koi kaam ke coordinates nahi',
    place: 'Jagah ka naam',
    date: 'Date',
    person: 'Author ya owner',
    copyright: 'Copyright',
    device: 'Phone ya camera',
    lens: 'Lens',
    serial: (n) => (n > 1 ? 'Serial numbers' : 'Serial number'),
    caption: 'Caption ya comment',
    software: 'Software',
    thumbnail: 'Chhupa hua thumbnail',
    thumbnailValue: 'Picture ki ek chhoti copy',
    video: 'Juda hua video',
    videoValue: 'Picture ke baad rakha ek chhota clip',
    damaged: 'Damaged data',
    damagedValue: 'Kuch details padhi nahi ja saki',
  },

  stickers: {
    serial: (value) => `Serial ${value}`,
    thumbnail: 'Andar chhupi copy',
    video: 'Chhupa video clip',
  },

  unsupported: {
    empty: 'Ye file khaali hai.',
    heic: 'HEIC photos abhi support nahi hoti. Photo ko JPEG mein export ya share karo, phir try karo.',
    avif: 'AVIF files support nahi hoti. JPEG, PNG ya WebP lo.',
    gif: 'GIF files support nahi hoti. JPEG, PNG ya WebP lo.',
    tiff: 'TIFF files support nahi hoti. JPEG, PNG ya WebP lo.',
    unknown: 'Ye JPEG, PNG ya WebP photo nahi lagti.',
  },

  failures: {
    damaged: 'Ye photo damaged ya adhoori hai, isliye ise safely check nahi kiya ja sakta.',
    undrawable: 'Ye photo damaged hai, aur tumhara browser ise dikha nahi sakta.',
    unopenable: 'Ye file nahi khuli. Shayad bahut badi hai, ya kahin aur move ho gayi hai.',
    unexpected: 'Is photo ko check karte waqt kuch gadbad ho gayi.',
  },
  nextSteps: {
    damaged: 'Ise apne photo app mein kholo, naya JPEG export karo, aur wo wala add karo.',
    undrawable: 'Ise kisi aur app mein kholo, naya JPEG export karo, aur wo wala add karo.',
    unopenable: 'Agar move ho gayi hai, to nayi jagah se phir add karo. Agar bahut badi hai, to pehle chhoti copy export karo.',
    unexpected: 'Ise hatao aur phir se add karo. Phir bhi na ho, to naya JPEG export karke wo add karo.',
  },

  format: {
    number: (n) => n.toLocaleString('en-IN'),
    months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'],
    dateAndTime: (date, time) => `${date}, ${time} baje`,
    weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
    weekday: (day, date) => `${day}, ${date}`,
  },
};

export const LANGUAGE: Record<Language, { text: Text; tag: string }> = {
  en: { text: en, tag: 'en' },
  hinglish: { text: hinglish, tag: 'hi-Latn' },
};
