/** Builds small EXIF blocks. Used for the sample photo and for tests only. */
import { ascii, concat, view } from './formats/bytes';
import type { Bytes } from './formats/types';

type Value = string | { short: number } | { rationals: [number, number][] } | { bytes: Uint8Array };
export type Ifd = Record<number, Value>;

export interface ExifInput {
  ifd0?: Ifd;
  exif?: Ifd;
  gps?: Ifd;
  thumbnail?: Uint8Array;
}

const u32 = (n: number) => {
  const b = new Uint8Array(4);
  view(b).setUint32(0, n, true);
  return b;
};
const u16 = (n: number) => Uint8Array.of(n & 255, n >> 8);

function encodeValue(v: Value | { long: number }): { type: number; count: number; data: Bytes } {
  if (typeof v === 'string') return { type: 2, count: v.length + 1, data: ascii(v + '\0') };
  if ('short' in v) return { type: 3, count: 1, data: u16(v.short) };
  if ('long' in v) return { type: 4, count: 1, data: u32(v.long) };
  if ('bytes' in v) return { type: 7, count: v.bytes.length, data: concat([v.bytes]) };
  return { type: 5, count: v.rationals.length, data: concat(v.rationals.flatMap(([a, b]) => [u32(a), u32(b)])) };
}

function encodeIfd(ifd: Record<number, Value | { long: number }>, offset: number, next: (end: number) => number): Bytes {
  const tags = Object.keys(ifd).map(Number).sort((a, b) => a - b);
  let dataAt = offset + 2 + tags.length * 12 + 4;
  const entries: Uint8Array[] = [u16(tags.length)];
  const extra: Uint8Array[] = [];
  for (const tag of tags) {
    const { type, count, data } = encodeValue(ifd[tag]!);
    const padded = concat([data, new Uint8Array(data.length < 4 ? 4 - data.length : data.length % 2)]);
    entries.push(u16(tag), u16(type), u32(count), data.length <= 4 ? padded : u32(dataAt));
    if (data.length > 4) {
      extra.push(padded);
      dataAt += padded.length;
    }
  }
  return concat([...entries, u32(next(dataAt)), ...extra]);
}

/** Returns a TIFF block: what follows "Exif\0\0" in a JPEG. */
export function buildExif({ ifd0 = {}, exif, gps, thumbnail }: ExifInput): Bytes {
  const size = (ifd: Ifd) => encodeIfd(ifd, 0, () => 0).length;
  const main: Record<number, Value | { long: number }> = { ...ifd0 };
  if (exif) main[0x8769] = { long: 0 };
  if (gps) main[0x8825] = { long: 0 };
  const exifAt = 8 + size(main as Ifd);
  const gpsAt = exifAt + (exif ? size(exif) : 0);
  const thumbAt = gpsAt + (gps ? size(gps) : 0);
  if (exif) main[0x8769] = { long: exifAt };
  if (gps) main[0x8825] = { long: gpsAt };
  const parts = [ascii('II*\0'), u32(8), encodeIfd(main, 8, () => (thumbnail ? thumbAt : 0))];
  if (exif) parts.push(encodeIfd(exif, exifAt, () => 0));
  if (gps) parts.push(encodeIfd(gps, gpsAt, () => 0));
  if (thumbnail) {
    const ifd1 = (at: number) =>
      encodeIfd({ 0x0103: { short: 6 }, 0x0201: { long: at }, 0x0202: { long: thumbnail.length } }, thumbAt, () => 0);
    parts.push(ifd1(thumbAt + ifd1(0).length), concat([thumbnail]));
  }
  return concat(parts);
}

export function gpsIfd(lat: number, lon: number): Ifd {
  const dms = (value: number): [number, number][] => {
    const v = Math.abs(value);
    const minutes = (v % 1) * 60;
    return [[Math.floor(v), 1], [Math.floor(minutes), 1], [Math.round((minutes % 1) * 60 * 1000), 1000]];
  };
  return {
    1: lat < 0 ? 'S' : 'N',
    2: { rationals: dms(lat) },
    3: lon < 0 ? 'W' : 'E',
    4: { rationals: dms(lon) },
  };
}

export function jpegSegment(marker: number, data: Uint8Array): Bytes {
  const length = data.length + 2;
  return concat([Uint8Array.of(0xff, marker, length >> 8, length & 255), data]);
}

/** Insert segments straight after the JPEG start marker. */
export const insertIntoJpeg = (jpeg: Uint8Array, ...segments: Uint8Array[]): Bytes =>
  concat([jpeg.subarray(0, 2), ...segments, jpeg.subarray(2)]);

export const exifSegment = (input: ExifInput): Bytes =>
  jpegSegment(0xe1, concat([ascii('Exif\0\0'), buildExif(input)]));
