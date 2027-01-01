import { fileTypes, parseImage, stripMetadata, type Bytes, type Format } from './formats';
import { indexOfAscii } from './formats/bytes';
import type { PhotoMetadata } from './readMetadata';
import { rotateInBrowser, type Rotator } from './rotate';
import { verifyClean, type Verification } from './verify';

export interface CleanResult {
  bytes: Bytes;
  format: Format;
  /** False when the picture data was copied byte for byte. */
  redrawn: boolean;
  /** An animated picture had an orientation tag we can't apply without losing frames. */
  mayBeSideways: boolean;
  verification: Verification;
}

/** Finds "Display P3" in a JPEG or WebP profile. PNG profiles are compressed, so they use sRGB. */
const isDisplayP3 = (b: Bytes) =>
  indexOfAscii(b, 'Display P3') !== -1 || indexOfAscii(b, 'D\0i\0s\0p\0l\0a\0y\0 \0P\x003') !== -1;

export async function cleanPhoto(
  original: Bytes,
  { parsed, orientation }: PhotoMetadata,
  rotate: Rotator = rotateInBrowser,
): Promise<CleanResult> {
  let bytes = stripMetadata(original, parsed.format);
  let format = parsed.format;
  const needsTurning = orientation !== 1;
  const redrawn = needsTurning && !parsed.animated;

  if (redrawn) {
    const stripped = bytes;
    const { mime } = fileTypes[format];
    const turn = async (wide: boolean) => {
      const drawn = await rotate(stripped, parsed, mime, orientation, wide);
      // Safari can't write WebP and returns a PNG, so look at what came back.
      const result = parseImage(drawn);
      return { result, bytes: stripMetadata(drawn, result.format) };
    };
    const wide = parsed.blocks.some((b) => b.kind === 'icc') && isDisplayP3(stripped);
    let turned = await turn(wide);
    // Wide colours without a profile would look wrong. Fall back to sRGB.
    if (wide && !turned.result.blocks.some((b) => b.kind === 'icc')) turned = await turn(false);
    bytes = turned.bytes;
    format = turned.result.format;
  }

  return {
    bytes, format, redrawn,
    mayBeSideways: needsTurning && parsed.animated,
    verification: await verifyClean(bytes),
  };
}

/** Neutral names: the original name can contain a date or a person. */
export const cleanName = (n: number, format: Format) => `photo-${n}-clean.${fileTypes[format].extension}`;

