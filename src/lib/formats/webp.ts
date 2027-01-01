import { ascii, concat, hasAscii, latin1, utf8, view } from './bytes';
import { CorruptFileError, type Block, type Bytes, type Parsed } from './types';

/** Needed to draw the picture with the right colours. Everything else is removed. */
const KEEP = new Set(['VP8 ', 'VP8L', 'VP8X', 'ALPH', 'ANIM', 'ANMF', 'ICCP']);

interface Chunk {
  type: string;
  data: Bytes;
}

function chunks(b: Bytes, from: number, to: number): Chunk[] {
  const dv = view(b);
  const list: Chunk[] = [];
  let p = from;
  while (p + 8 <= to) {
    const size = dv.getUint32(p + 4, true);
    if (p + 8 + size > to) throw new CorruptFileError('WebP chunk runs past the end');
    list.push({ type: latin1(b.subarray(p, p + 4)), data: b.subarray(p + 8, p + 8 + size) });
    p += 8 + size + (size % 2);
  }
  return list;
}

function topLevel(b: Bytes): { list: Chunk[]; end: number } {
  if (b.length < 20) throw new CorruptFileError('WebP ends early');
  const end = 8 + view(b).getUint32(4, true);
  if (end > b.length) throw new CorruptFileError('WebP ends early');
  const list = chunks(b, 12, end);
  if (!list.some((c) => ['VP8 ', 'VP8L', 'ANMF'].includes(c.type))) {
    throw new CorruptFileError('WebP has no image data');
  }
  return { list, end: Math.min(end + (end % 2), b.length) };
}

function dimensions(list: Chunk[]): [number, number] {
  const { type, data: d } = list.find((c) => ['VP8X', 'VP8 ', 'VP8L'].includes(c.type))!;
  if (d.length < 10) throw new CorruptFileError('WebP header too short');
  const dv = view(d);
  if (type === 'VP8X') {
    return [1 + (dv.getUint32(4, true) & 0xffffff), 1 + (dv.getUint32(6, true) >>> 8)];
  }
  if (type === 'VP8L') {
    const bits = dv.getUint32(1, true);
    return [1 + (bits & 0x3fff), 1 + ((bits >>> 14) & 0x3fff)];
  }
  return [dv.getUint16(6, true) & 0x3fff, dv.getUint16(8, true) & 0x3fff];
}

export function parseWebp(b: Bytes): Parsed {
  const { list, end } = topLevel(b);
  const [width, height] = dimensions(list);
  const blocks: Block[] = [];
  const visit = ({ type, data }: Chunk) => {
    if (type === 'EXIF') blocks.push({ kind: 'exif', data: data.slice(hasAscii(data, 0, 'Exif\0') ? 6 : 0) });
    else if (type === 'XMP ') blocks.push({ kind: 'xmp', text: utf8(data) });
    else if (type === 'ICCP') blocks.push({ kind: 'icc', size: data.length });
    else if (type === 'ANMF') chunks(data, 16, data.length).forEach(visit);
    else if (!KEEP.has(type)) blocks.push({ kind: 'other', name: `WebP data (${type.trim()})`, size: data.length });
  };
  list.forEach(visit);
  if (end < b.length) blocks.push({ kind: 'other', name: 'Extra data after the picture', size: b.length - end });
  return { format: 'webp', width, height, animated: list.some((c) => c.type === 'ANMF'), blocks };
}

function encode(type: string, data: Uint8Array): Bytes {
  const size = new Uint8Array(4);
  view(size).setUint32(0, data.length, true);
  return concat([ascii(type), size, data, new Uint8Array(data.length % 2)]);
}

function rebuild(list: Chunk[]): Bytes {
  return concat(
    list
      .filter((c) => KEEP.has(c.type))
      .map(({ type, data }) => {
        if (type === 'VP8X') {
          data = data.slice();
          data[0]! &= ~0x0c; // no longer contains EXIF or XMP
        } else if (type === 'ANMF') {
          data = concat([data.subarray(0, 16), rebuild(chunks(data, 16, data.length))]);
        }
        return encode(type, data);
      }),
  );
}

export function stripWebp(b: Bytes): Bytes {
  return encode('RIFF', concat([ascii('WEBP'), rebuild(topLevel(b).list)]));
}
