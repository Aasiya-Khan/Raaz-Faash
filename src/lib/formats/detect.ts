import { en, type Text } from '../../text';
import { hasAscii } from './bytes';
import type { Format } from './types';

export type Detected = Format | 'heic' | 'avif' | 'gif' | 'tiff' | 'unknown';

/** Identify a file by its contents. Extensions and MIME types can be wrong. */
export function detectFormat(b: Uint8Array): Detected {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'jpeg';
  if (b[0] === 0x89 && hasAscii(b, 1, 'PNG\r\n\x1a\n')) return 'png';
  if (hasAscii(b, 0, 'RIFF') && hasAscii(b, 8, 'WEBP')) return 'webp';
  if (hasAscii(b, 0, 'GIF8')) return 'gif';
  if (hasAscii(b, 0, 'II*\0') || hasAscii(b, 0, 'MM\0*')) return 'tiff';
  if (hasAscii(b, 4, 'ftyp')) {
    if (hasAscii(b, 8, 'avif') || hasAscii(b, 8, 'avis')) return 'avif';
    if (['heic', 'heix', 'hevc', 'hevx', 'heim', 'heis', 'mif1', 'msf1'].some((t) => hasAscii(b, 8, t))) {
      return 'heic';
    }
  }
  return 'unknown';
}

/** Why a file can't be used. The words are in text.ts. */
export const unsupportedMessage = (kind: Detected, size: number, text: Text = en): string =>
  size === 0 ? text.unsupported.empty : text.unsupported[kind in text.unsupported ? (kind as keyof Text['unsupported']) : 'unknown'];
