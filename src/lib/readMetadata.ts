import exifr from 'exifr';
import { parseImage, type Block, type Bytes, type Parsed } from './formats';
import { latin1, utf8, view } from './formats/bytes';

export interface Coordinates {
  lat: number;
  lon: number;
}

/** What the metadata says, in one shape regardless of where it was stored. */
export interface Facts {
  coordinates?: Coordinates;
  /** A GPS section exists, even if it has no usable coordinates. */
  hasGpsSection: boolean;
  /** Place written as words, such as a city in IPTC. */
  place?: string;
  takenAt?: string;
  device?: string;
  lens?: string;
  serials: string[];
  software?: string;
  /** Author, artist or camera owner. */
  people: string[];
  copyright?: string;
  captions: string[];
  hasThumbnail: boolean;
  thumbnail?: Bytes;
  hasVideo: boolean;
  /** Some metadata is present but could not be decoded. */
  unreadable: boolean;
}

export interface RawRow {
  group: string;
  name: string;
  value: string;
}

export interface PhotoMetadata {
  parsed: Parsed;
  facts: Facts;
  raw: RawRow[];
  /** EXIF orientation, 1 to 8. 1 means already upright. */
  orientation: number;
  /** True if anything other than a colour profile is stored beside the picture. */
  hasMetadata: boolean;
}

const EXIF_OPTIONS = {
  tiff: true, ifd0: true, ifd1: true, exif: true, gps: true, interop: true,
  makerNote: true, userComment: true,
  mergeOutput: false,
  reviveValues: false, // keep dates as written; a Date would shift time zones
};

const GROUPS: Record<string, string> = {
  ifd0: 'EXIF image', ifd1: 'EXIF thumbnail', exif: 'EXIF photo', gps: 'GPS', interop: 'EXIF interop',
};

/** Read a numeric tag from the first EXIF directory. */
function ifd0Number(tiff: Uint8Array, wanted: number): number | undefined {
  try {
    const dv = view(tiff);
    const le = dv.getUint16(0) === 0x4949;
    const at = dv.getUint32(4, le);
    const count = dv.getUint16(at, le);
    for (let i = 0; i < count; i++) {
      const entry = at + 2 + i * 12;
      if (dv.getUint16(entry, le) !== wanted) continue;
      return dv.getUint16(entry + 2, le) === 3 ? dv.getUint16(entry + 8, le) : dv.getUint32(entry + 8, le);
    }
  } catch {
    // Truncated EXIF: treated as absent here, reported as unreadable elsewhere.
  }
  return undefined;
}

const clean = (v: unknown): string | undefined => {
  if (typeof v !== 'string' && typeof v !== 'number') return undefined;
  return String(v).replace(/\0/g, '').trim() || undefined;
};

/** "2026:05:03 14:22:00" or ISO to "2026-05-03 14:22". Zeroed dates are ignored. */
function cleanDate(v: unknown): string | undefined {
  const m = clean(v)?.match(/^(\d{4})[:-](\d\d)[:-](\d\d)(?:[T ](\d\d:\d\d))?/);
  if (!m || m[1] === '0000' || m[2] === '00') return undefined;
  return `${m[1]}-${m[2]}-${m[3]}${m[4] ? ` ${m[4]}` : ''}`;
}

function validCoordinates(lat: unknown, lon: unknown): Coordinates | undefined {
  if (typeof lat !== 'number' || typeof lon !== 'number') return undefined;
  if (!(Math.abs(lat) <= 90 && Math.abs(lon) <= 180)) return undefined;
  return { lat, lon };
}

/** XMP writes coordinates as "51,28.674N", or sometimes as plain decimals. */
function xmpCoordinate(v: string | undefined): number | undefined {
  if (!v) return undefined;
  const m = v.match(/^(\d+),(\d+(?:\.\d+)?)(?:,(\d+(?:\.\d+)?))?([NSEW])$/i);
  if (m) {
    const n = Number(m[1]) + Number(m[2]) / 60 + Number(m[3] ?? 0) / 3600;
    return /[SW]/i.test(m[4]!) ? -n : n;
  }
  return /^-?\d+(\.\d+)?$/.test(v) ? Number(v) : undefined;
}

const unescapeXml = (s: string) =>
  s.replace(/&(lt|gt|quot|apos|amp);/g, (_, e: string) => ({ lt: '<', gt: '>', quot: '"', apos: "'", amp: '&' })[e]!);

/** Flatten XMP to name/value pairs. A full XML parser isn't needed to report on it. */
export function readXmp(text: string): [string, string][] {
  const rows: [string, string][] = [];
  const add = (name: string, value: string) => {
    value = unescapeXml(value).trim();
    if (value && !/^(xmlns|rdf|xml|x):/.test(name)) rows.push([name, value]);
  };
  for (const m of text.matchAll(/\s([\w-]+:[\w-]+)\s*=\s*(?:"([^"]*)"|'([^']*)')/g)) add(m[1]!, m[2] ?? m[3]!);
  let property = '';
  for (const m of text.matchAll(/<([\w-]+:[\w-]+)(?:\s[^<>]*)?>([^<]*)/g)) {
    if (!m[1]!.startsWith('rdf:')) property = m[1]!;
    if (m[1] === 'rdf:li') add(property, m[2]!);
    else add(m[1]!, m[2]!);
  }
  return rows;
}

const IPTC_NAMES: Record<number, string> = {
  5: 'Title', 25: 'Keywords', 55: 'DateCreated', 60: 'TimeCreated', 80: 'Byline', 90: 'City', 92: 'Sublocation',
  95: 'State', 101: 'Country', 105: 'Headline', 110: 'Credit', 115: 'Source', 116: 'Copyright', 118: 'Contact',
  120: 'Caption', 122: 'CaptionWriter',
};

export function readIptc(d: Bytes): [string, string][] {
  const rows: [string, string][] = [];
  const isUtf8 = latin1(d.subarray(0, 64)).includes('\x1b%G');
  for (let p = 0; p + 5 <= d.length && d[p] === 0x1c; ) {
    const size = (d[p + 3]! << 8) | d[p + 4]!;
    if (size > 0x7fff) break;
    const value = d.subarray(p + 5, p + 5 + size);
    const id = d[p + 2]!;
    if (d[p + 1] === 2 && id !== 0) {
      rows.push([IPTC_NAMES[id] ?? `Record ${id}`, (isUtf8 ? utf8 : latin1)(value).replace(/\0/g, '').trim()]);
    }
    p += 5 + size;
  }
  return rows.filter(([, v]) => v);
}

function display(v: unknown): string {
  if (v instanceof Uint8Array) {
    if (v.length > 64) return `${v.length.toLocaleString('en')} bytes of data`;
    const text = latin1(v).replace(/\0+$/, '');
    return /^[\x20-\x7e]+$/.test(text) ? text : Array.from(v, (n) => n.toString(16).padStart(2, '0')).join(' ');
  }
  if (Array.isArray(v) || ArrayBuffer.isView(v)) return Array.from(v as ArrayLike<unknown>).join(', ');
  if (v !== null && typeof v === 'object') return JSON.stringify(v);
  return String(v).replace(/\0/g, '');
}

function userComment(v: unknown): string | undefined {
  if (typeof v === 'string') return clean(v);
  if (!(v instanceof Uint8Array)) return undefined;
  const text = clean(utf8(v.subarray(8)));
  return text && /^[^\x00-\x08\ufffd]+$/.test(text) ? text : undefined;
}

const unique = (values: (string | undefined)[]) => [...new Set(values.filter((v): v is string => !!v))];

export async function readMetadata(bytes: Bytes): Promise<PhotoMetadata> {
  const parsed = parseImage(bytes);
  const raw: RawRow[] = [];
  const facts: Facts = {
    hasGpsSection: false, serials: [], people: [], captions: [],
    hasThumbnail: false, hasVideo: false, unreadable: false,
  };
  let orientation: number | undefined;

  for (const block of parsed.blocks) {
    switch (block.kind) {
      case 'exif': {
        const found = ifd0Number(block.data, 0x0112);
        if (orientation === undefined && found && found <= 8) orientation = found;
        await addExif(block.data, facts, raw);
        break;
      }
      case 'xmp':
        addXmp(block.text, facts, raw);
        break;
      case 'iptc':
        addIptc(block.data, facts, raw);
        break;
      default:
        addOther(block, facts, raw);
    }
  }

  facts.serials = unique(facts.serials);
  facts.people = unique(facts.people);
  facts.captions = unique(facts.captions);
  return {
    parsed, facts, raw,
    orientation: orientation ?? 1,
    hasMetadata: parsed.blocks.some((b) => b.kind !== 'icc'),
  };
}

async function addExif(tiff: Bytes, facts: Facts, raw: RawRow[]) {
  let out: Record<string, any> = {};
  try {
    out = (await exifr.parse(tiff, EXIF_OPTIONS as object)) ?? {};
    if (out.errors) facts.unreadable = true;
  } catch {
    facts.unreadable = true;
  }
  const before = raw.length;
  for (const [key, group] of Object.entries(GROUPS)) {
    for (const [name, value] of Object.entries(out[key] ?? {})) {
      if (name !== 'latitude' && name !== 'longitude') raw.push({ group, name, value: display(value) });
    }
  }
  if (out.makerNote) raw.push({ group: 'EXIF photo', name: 'MakerNote', value: display(out.makerNote) });
  const comment = userComment(out.userComment);
  if (comment) raw.push({ group: 'EXIF photo', name: 'UserComment', value: comment });

  // A directory that is pointed to but missing means damaged, not absent.
  if (ifd0Number(tiff, 0x8825) !== undefined) {
    facts.hasGpsSection = true;
    if (!out.gps) facts.unreadable = true;
  }
  if (ifd0Number(tiff, 0x8769) !== undefined && !out.exif) facts.unreadable = true;
  if (raw.length === before) {
    raw.push({ group: 'EXIF image', name: 'Unreadable EXIF', value: `${tiff.length} bytes` });
  }

  const { ifd0 = {}, exif = {}, gps = {}, ifd1 } = out;
  facts.coordinates ??= validCoordinates(gps.latitude, gps.longitude);
  facts.takenAt ??= cleanDate(exif.DateTimeOriginal) ?? cleanDate(exif.CreateDate) ?? cleanDate(ifd0.ModifyDate);
  const make = clean(ifd0.Make);
  const model = clean(ifd0.Model);
  facts.device ??= joinDevice(make, model);
  facts.lens ??= clean(exif.LensModel);
  facts.software ??= clean(ifd0.Software);
  facts.copyright ??= clean(ifd0.Copyright);
  facts.serials.push(...unique([clean(exif.SerialNumber), clean(exif.LensSerialNumber), clean(ifd0.CameraSerialNumber)]));
  facts.people.push(...unique([clean(ifd0.Artist), clean(exif.OwnerName), clean(ifd0.XPAuthor)]));
  facts.captions.push(...unique([clean(ifd0.ImageDescription), comment]));
  if (ifd1?.ThumbnailLength) {
    facts.hasThumbnail = true;
    const data = tiff.slice(ifd1.ThumbnailOffset, ifd1.ThumbnailOffset + ifd1.ThumbnailLength);
    if (data[0] === 0xff && data[1] === 0xd8) facts.thumbnail ??= data;
  }
}

function joinDevice(make?: string, model?: string): string | undefined {
  if (!make || !model) return model ?? make;
  return model.toLowerCase().startsWith(make.toLowerCase().split(' ')[0]!) ? model : `${make} ${model}`;
}

function addXmp(text: string, facts: Facts, raw: RawRow[]) {
  const rows = readXmp(text);
  for (const [name, value] of rows) {
    // Embedded thumbnails and edit histories can be enormous.
    raw.push({ group: 'XMP', name, value: value.length > 500 ? `${value.slice(0, 500)}…` : value });
  }
  if (!rows.length) raw.push({ group: 'XMP', name: 'XMP packet', value: `${text.length} characters` });
  const get = (...names: string[]) => names.map((n) => rows.find(([name]) => name === n)?.[1]).find(Boolean);

  const lat = get('exif:GPSLatitude');
  const lon = get('exif:GPSLongitude');
  if (rows.some(([name]) => name.startsWith('exif:GPS'))) facts.hasGpsSection = true;
  facts.coordinates ??= validCoordinates(xmpCoordinate(lat), xmpCoordinate(lon));
  facts.takenAt ??= cleanDate(get('exif:DateTimeOriginal', 'photoshop:DateCreated', 'xmp:CreateDate'));
  facts.device ??= joinDevice(get('tiff:Make'), get('tiff:Model'));
  facts.lens ??= get('aux:Lens', 'exifEX:LensModel');
  facts.software ??= get('xmp:CreatorTool');
  facts.copyright ??= get('dc:rights');
  facts.place ??= unique([
    get('Iptc4xmpCore:Location'), get('photoshop:City'), get('photoshop:State'), get('photoshop:Country'),
  ]).join(', ') || undefined;
  facts.serials.push(...unique([
    get('aux:SerialNumber'), get('exifEX:BodySerialNumber'), get('aux:LensSerialNumber'), get('exifEX:LensSerialNumber'),
  ]));
  facts.people.push(...unique([get('dc:creator'), get('aux:OwnerName'), get('exifEX:CameraOwnerName')]));
  facts.captions.push(...unique([get('dc:title'), get('dc:description')]));
  if (rows.some(([name]) => name === 'xmpGImg:image' || name === 'xapGImg:image')) facts.hasThumbnail = true;
}

function addIptc(data: Bytes, facts: Facts, raw: RawRow[]) {
  const rows = readIptc(data);
  for (const [name, value] of rows) raw.push({ group: 'IPTC', name, value });
  if (!rows.length) raw.push({ group: 'IPTC', name: 'IPTC data', value: `${data.length} bytes` });
  const get = (name: string) => rows.find(([n]) => n === name)?.[1];
  facts.place ??= unique([get('Sublocation'), get('City'), get('State'), get('Country')]).join(', ') || undefined;
  const date = get('DateCreated')?.match(/^(\d{4})(\d\d)(\d\d)$/);
  if (date) facts.takenAt ??= cleanDate(`${date[1]}-${date[2]}-${date[3]}`);
  facts.copyright ??= get('Copyright');
  facts.people.push(...unique([get('Byline'), get('Contact')]));
  facts.captions.push(...unique([get('Title'), get('Headline'), get('Caption')]));
}

function addOther(block: Exclude<Block, { kind: 'exif' | 'xmp' | 'iptc' }>, facts: Facts, raw: RawRow[]) {
  const size = (n: number) => `${n.toLocaleString('en')} bytes`;
  switch (block.kind) {
    case 'icc':
      raw.push({ group: 'Colour', name: 'Colour profile (kept when cleaning)', value: size(block.size) });
      break;
    case 'text': {
      raw.push({ group: 'Text', name: block.name, value: block.text.slice(0, 2000) });
      const text = clean(block.text);
      if (/^(author|artist)$/i.test(block.name)) facts.people.push(...unique([text]));
      else if (/^software$/i.test(block.name)) facts.software ??= text;
      else if (/^copyright$/i.test(block.name)) facts.copyright ??= text;
      else if (/^creation time$/i.test(block.name)) facts.takenAt ??= cleanDate(text);
      else if (/^(comment|description|title)$/i.test(block.name)) facts.captions.push(...unique([text]));
      break;
    }
    case 'thumbnail':
      facts.hasThumbnail = true;
      if (block.data?.[0] === 0xff && block.data[1] === 0xd8) facts.thumbnail ??= block.data;
      raw.push({ group: 'Other', name: 'Embedded thumbnail', value: block.data ? size(block.data.length) : 'Present' });
      break;
    case 'video':
      facts.hasVideo = true;
      raw.push({ group: 'Other', name: 'Attached video clip', value: size(block.size) });
      break;
    case 'other':
      raw.push({ group: 'Other', name: block.name, value: size(block.size) });
  }
}
