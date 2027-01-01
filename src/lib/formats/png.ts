import { Unzlib } from 'fflate';
import { concat, hasAscii, latin1, utf8, view } from './bytes';
import { CorruptFileError, type Block, type Bytes, type Parsed } from './types';

/** Needed to draw the picture with the right colours. Everything else is removed. */
const KEEP = new Set([
  'IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS',
  'gAMA', 'cHRM', 'sRGB', 'iCCP', 'sBIT', 'cICP', 'mDCV', 'cLLI', 'bKGD', 'pHYs',
  'acTL', 'fcTL', 'fdAT',
]);
const MAX_TEXT = 16 * 1024 * 1024;

const crcTable = Uint32Array.from({ length: 256 }, (_, n) => {
  for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1;
  return n >>> 0;
});
export function crc32(b: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < b.length; i++) c = crcTable[(c ^ b[i]!) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

interface Chunk {
  type: string;
  start: number;
  data: Bytes;
  end: number;
}

function chunks(b: Bytes): { list: Chunk[]; end: number } {
  const dv = view(b);
  const list: Chunk[] = [];
  let p = 8;
  while (p + 12 <= b.length) {
    const length = dv.getUint32(p);
    const end = p + 12 + length;
    if (end > b.length) break;
    const type = latin1(b.subarray(p + 4, p + 8));
    if (!/^[A-Za-z]{4}$/.test(type)) throw new CorruptFileError('Bad PNG chunk');
    const critical = type[0]! < 'a';
    if (critical && crc32(b.subarray(p + 4, end - 4)) !== dv.getUint32(end - 4)) {
      throw new CorruptFileError('PNG checksum does not match');
    }
    list.push({ type, start: p, data: b.subarray(p + 8, end - 4), end });
    p = end;
    if (type === 'IEND') {
      if (!list.some((c) => c.type === 'IDAT')) throw new CorruptFileError('PNG has no image data');
      return { list, end };
    }
  }
  throw new CorruptFileError('PNG ends early');
}

/** Decompress in small steps so a tiny file can't expand to fill memory. */
function inflate(data: Uint8Array): Bytes {
  const parts: Uint8Array[] = [];
  let total = 0;
  const z = new Unzlib((part) => {
    parts.push(part);
    total += part.length;
  });
  for (let p = 0; p < data.length; p += 4096) {
    z.push(data.subarray(p, p + 4096), p + 4096 >= data.length);
    if (total > MAX_TEXT) throw new Error('Text too large');
  }
  return concat(parts);
}

/** ImageMagick stores EXIF, IPTC and XMP as hex inside text chunks. */
function rawProfile(name: string, text: string): Block | null {
  const kind = name.match(/^Raw profile type (\w+)$/)?.[1]?.toLowerCase();
  const hex = text.match(/^\s*\w+\s+\d+\s+([0-9a-fA-F\s]+)$/)?.[1]?.replace(/\s/g, '');
  if (!kind || !hex) return null;
  const data = new Uint8Array(hex.length >> 1);
  for (let i = 0; i < data.length; i++) data[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  if (hasAscii(data, 0, 'Exif\0')) return { kind: 'exif', data: data.slice(6) };
  if (kind === 'exif') return { kind: 'exif', data };
  if (kind === 'iptc') {
    const at = data.indexOf(0x1c); // may be wrapped in a Photoshop header
    return { kind: 'iptc', data: data.slice(Math.max(at, 0)) };
  }
  if (kind === 'xmp' || kind === 'app1') return { kind: 'xmp', text: utf8(data) };
  return null;
}

function textBlock(type: string, d: Uint8Array): Block {
  const nul = d.indexOf(0);
  const name = latin1(d.subarray(0, Math.max(nul, 0))) || 'Text';
  let text: string;
  try {
    if (type === 'tEXt') text = latin1(d.subarray(nul + 1));
    else if (type === 'zTXt') text = latin1(inflate(d.subarray(nul + 2)));
    else {
      const compressed = d[nul + 1] === 1;
      const languageEnd = d.indexOf(0, nul + 3);
      const body = d.subarray(d.indexOf(0, languageEnd + 1) + 1);
      text = utf8(compressed ? inflate(body) : body);
    }
  } catch {
    return { kind: 'other', name: `Unreadable text (${name})`, size: d.length };
  }
  if (name === 'XML:com.adobe.xmp') return { kind: 'xmp', text };
  return rawProfile(name, text) ?? { kind: 'text', name, text };
}

export function parsePng(b: Bytes): Parsed {
  const { list, end } = chunks(b);
  const head = list[0]!;
  if (head.type !== 'IHDR' || head.data.length < 13) throw new CorruptFileError('PNG header missing');
  const blocks: Block[] = [];
  for (const { type, data } of list) {
    if (type === 'iCCP') blocks.push({ kind: 'icc', size: data.length });
    else if (type === 'eXIf') {
      blocks.push({ kind: 'exif', data: data.slice(hasAscii(data, 0, 'Exif\0') ? 6 : 0) });
    } else if (type === 'tEXt' || type === 'zTXt' || type === 'iTXt') blocks.push(textBlock(type, data));
    else if (type === 'tIME' && data.length === 7) {
      const two = (i: number) => String(data[i]).padStart(2, '0');
      const date = `${view(data).getUint16(0)}-${two(2)}-${two(3)} ${two(4)}:${two(5)}:${two(6)} UTC`;
      blocks.push({ kind: 'text', name: 'Last modified', text: date });
    } else if (type === 'caBX') {
      blocks.push({ kind: 'other', name: 'Content credentials (C2PA/JUMBF)', size: data.length });
    } else if (!KEEP.has(type)) blocks.push({ kind: 'other', name: `PNG data (${type})`, size: data.length });
  }
  if (end < b.length) blocks.push({ kind: 'other', name: 'Extra data after the picture', size: b.length - end });
  return {
    format: 'png',
    width: view(head.data).getUint32(0),
    height: view(head.data).getUint32(4),
    animated: list.some((c) => c.type === 'acTL'),
    blocks,
  };
}

export function stripPng(b: Bytes): Bytes {
  const kept = chunks(b).list.filter((c) => KEEP.has(c.type));
  return concat([b.subarray(0, 8), ...kept.map((c) => b.subarray(c.start, c.end))]);
}
