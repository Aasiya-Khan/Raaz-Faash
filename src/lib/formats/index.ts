import { detectFormat, unsupportedMessage } from './detect';
import { parseJpeg, stripJpeg } from './jpeg';
import { parsePng, stripPng } from './png';
import type { Bytes, Format, Parsed } from './types';
import { parseWebp, stripWebp } from './webp';

export * from './types';

export class UnsupportedFileError extends Error {}

const parsers = { jpeg: parseJpeg, png: parsePng, webp: parseWebp };
const strippers = { jpeg: stripJpeg, png: stripPng, webp: stripWebp };

export const fileTypes: Record<Format, { mime: string; extension: string }> = {
  jpeg: { mime: 'image/jpeg', extension: 'jpg' },
  png: { mime: 'image/png', extension: 'png' },
  webp: { mime: 'image/webp', extension: 'webp' },
};

export function parseImage(b: Bytes): Parsed {
  const kind = detectFormat(b);
  if (!(kind in parsers)) throw new UnsupportedFileError(unsupportedMessage(kind, b.length));
  return parsers[kind as Format](b);
}

export const stripMetadata = (b: Bytes, format: Format): Bytes => strippers[format](b);
