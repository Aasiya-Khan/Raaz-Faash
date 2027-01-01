import { concat, hasAscii, indexOfAscii, latin1, utf8, view } from './bytes';
import { parsePhotoshop } from './photoshop';
import { CorruptFileError, type Block, type Bytes, type Parsed } from './types';

interface Segment {
  marker: number;
  start: number; // at 0xFF
  dataStart: number;
  end: number; // includes the compressed scan, for SOS
}

const XMP = 'http://ns.adobe.com/xap/1.0/\0';
const XMP_EXT = 'http://ns.adobe.com/xmp/extension/\0';
const ICC = 'ICC_PROFILE\0';
const SOS = 0xda;

const isFrameHeader = (m: number) => m >= 0xc0 && m <= 0xcf && m !== 0xc4 && m !== 0xc8 && m !== 0xcc;

function segments(b: Bytes): { list: Segment[]; end: number } {
  if (b[0] !== 0xff || b[1] !== 0xd8) throw new CorruptFileError('Missing JPEG header');
  const list: Segment[] = [];
  let p = 2;
  for (;;) {
    if (b[p] !== 0xff) throw new CorruptFileError('JPEG ends early or is damaged');
    const start = p;
    while (b[p] === 0xff) p++; // fill bytes are allowed
    const marker = b[p++];
    if (marker === undefined) throw new CorruptFileError('JPEG ends early');
    if (marker === 0xd9) {
      if (!list.some((s) => s.marker === SOS)) throw new CorruptFileError('JPEG has no image data');
      return { list, end: p };
    }
    if (marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) continue;
    if (marker < 0xc0 || p + 2 > b.length) throw new CorruptFileError('Unexpected JPEG marker');
    const length = (b[p]! << 8) | b[p + 1]!;
    let end = p + length;
    if (length < 2 || end > b.length) throw new CorruptFileError('JPEG segment runs past the end');
    if (marker === SOS) {
      // Skip compressed data: FF00 is an escaped FF, FFD0-FFD7 are restarts.
      for (;;) {
        end = b.indexOf(0xff, end);
        if (end === -1 || end + 1 >= b.length) throw new CorruptFileError('JPEG image data ends early');
        const next = b[end + 1]!;
        if (next === 0xff) end += 1;
        else if (next === 0 || (next >= 0xd0 && next <= 0xd7)) end += 2;
        else break;
      }
    }
    list.push({ marker, start, dataStart: p + 2, end });
    p = end;
  }
}

function describe(marker: number, d: Bytes, blocks: Block[], xmpExtension: string[]) {
  if (marker === 0xfe) blocks.push({ kind: 'text', name: 'Comment', text: utf8(d).replace(/\0+$/, '') });
  else if (marker === 0xe0 && hasAscii(d, 0, 'JFIF\0')) {
    if (d.length > 14) blocks.push({ kind: 'thumbnail', data: null });
  } else if (marker === 0xe0 && hasAscii(d, 0, 'JFXX\0')) {
    blocks.push({ kind: 'thumbnail', data: d[5] === 0x10 ? d.slice(6) : null });
  } else if (marker === 0xe1 && hasAscii(d, 0, 'Exif\0')) blocks.push({ kind: 'exif', data: d.slice(6) });
  else if (marker === 0xe1 && hasAscii(d, 0, XMP)) blocks.push({ kind: 'xmp', text: utf8(d.subarray(XMP.length)) });
  else if (marker === 0xe1 && hasAscii(d, 0, XMP_EXT)) xmpExtension.push(utf8(d.subarray(XMP_EXT.length + 40)));
  else if (marker === 0xe2 && hasAscii(d, 0, ICC)) blocks.push({ kind: 'icc', size: d.length - 14 });
  else if (marker === 0xe2 && hasAscii(d, 0, 'MPF\0')) blocks.push({ kind: 'other', name: 'Multi-picture index', size: d.length });
  else if (marker === 0xeb) blocks.push({ kind: 'other', name: 'Content credentials (C2PA/JUMBF)', size: d.length });
  else if (marker === 0xed && hasAscii(d, 0, 'Photoshop 3.0\0')) blocks.push(...parsePhotoshop(d.slice(14)));
  else if (marker === 0xee && hasAscii(d, 0, 'Adobe')) {
    // Says how colours are encoded. Needed to draw the picture.
  } else if (marker >= 0xe0 && marker <= 0xef) {
    const name = latin1(d.subarray(0, 24)).match(/^[\x20-\x7e]{3,}/)?.[0];
    blocks.push({ kind: 'other', name: `App data ${marker - 0xe0}${name ? ` (${name})` : ''}`, size: d.length });
  } else if (!isNeeded(marker)) {
    blocks.push({ kind: 'other', name: `Unknown segment ${marker.toString(16)}`, size: d.length });
  }
}

/** Tables, frames and scans. Everything not listed here is removed. */
const isNeeded = (m: number) =>
  isFrameHeader(m) || [0xc4, 0xcc, 0xda, 0xdb, 0xdc, 0xdd, 0xde, 0xdf].includes(m);

export function parseJpeg(b: Bytes): Parsed {
  const { list, end } = segments(b);
  const blocks: Block[] = [];
  const xmpExtension: string[] = [];
  let width = 0;
  let height = 0;
  for (const s of list) {
    if (isFrameHeader(s.marker)) {
      if (s.end - s.dataStart < 6) throw new CorruptFileError('Bad JPEG frame header');
      height = view(b).getUint16(s.dataStart + 1);
      width = view(b).getUint16(s.dataStart + 3);
    } else if (!isNeeded(s.marker)) describe(s.marker, b.slice(s.dataStart, s.end), blocks, xmpExtension);
  }
  if (!width) throw new CorruptFileError('JPEG has no dimensions');
  if (xmpExtension.length) blocks.push({ kind: 'xmp', text: xmpExtension.join('') });
  if (end < b.length) {
    const size = b.length - end;
    const hasVideo = ['ftypmp4', 'ftypisom', 'ftypqt', 'ftypmp42'].some((t) => indexOfAscii(b, t, end) !== -1);
    blocks.push(hasVideo ? { kind: 'video', size } : { kind: 'other', name: 'Extra data after the picture', size });
  }
  return { format: 'jpeg', width, height, animated: false, blocks };
}

/** Copy the picture byte for byte, leaving every non-picture segment behind. */
export function stripJpeg(b: Bytes): Bytes {
  const out: Uint8Array[] = [b.subarray(0, 2)];
  for (const s of segments(b).list) {
    const d = b.subarray(s.dataStart, s.end);
    if (isNeeded(s.marker) || (s.marker === 0xe2 && hasAscii(d, 0, ICC))) {
      out.push(b.subarray(s.start, s.end));
    } else if (s.marker === 0xe0 && hasAscii(d, 0, 'JFIF\0') && d.length >= 12) {
      // Keep density, drop any thumbnail.
      out.push(Uint8Array.of(0xff, 0xe0, 0, 16), d.subarray(0, 12), Uint8Array.of(0, 0));
    } else if (s.marker === 0xee && hasAscii(d, 0, 'Adobe') && d.length >= 12) {
      out.push(Uint8Array.of(0xff, 0xee, 0, 14), d.subarray(0, 12));
    }
  }
  out.push(Uint8Array.of(0xff, 0xd9));
  return concat(out);
}
