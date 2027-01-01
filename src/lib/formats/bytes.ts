import type { Bytes } from './types';

const latin1Decoder = new TextDecoder('latin1');
const utf8Decoder = new TextDecoder('utf-8');

export const latin1 = (b: Uint8Array) => latin1Decoder.decode(b);
export const utf8 = (b: Uint8Array) => utf8Decoder.decode(b);

/** ASCII comparison at an offset, without decoding. */
export function hasAscii(b: Uint8Array, offset: number, text: string): boolean {
  if (offset < 0 || offset + text.length > b.length) return false;
  for (let i = 0; i < text.length; i++) if (b[offset + i] !== text.charCodeAt(i)) return false;
  return true;
}

export function indexOfAscii(b: Uint8Array, text: string, from = 0): number {
  const first = text.charCodeAt(0);
  for (let i = b.indexOf(first, from); i !== -1; i = b.indexOf(first, i + 1)) {
    if (hasAscii(b, i, text)) return i;
  }
  return -1;
}

export function concat(parts: Uint8Array[]): Bytes {
  const out = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  let at = 0;
  for (const p of parts) {
    out.set(p, at);
    at += p.length;
  }
  return out;
}

export const ascii = (s: string): Bytes => Uint8Array.from(s, (c) => c.charCodeAt(0) & 0xff);

export const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength);
