import { describe, expect, it } from 'vitest';
import { cleanPhoto } from '../src/lib/clean';
import { buildExif, exifSegment, insertIntoJpeg } from '../src/lib/exifWriter';
import { CorruptFileError, UnsupportedFileError } from '../src/lib/formats';
import { ascii } from '../src/lib/formats/bytes';
import { readMetadata } from '../src/lib/readMetadata';
import { buildReport } from '../src/lib/report';
import * as fx from './fixtures';

/** Repeatable random numbers, so a failure can be reproduced. */
function random(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

describe('randomly damaged files', () => {
  const exif = buildExif({ ...fx.fullExif, thumbnail: fx.plainJpeg() });
  it.each([
    ['JPEG', insertIntoJpeg(fx.plainJpeg(), exifSegment(fx.fullExif), fx.xmpSegment(), fx.iptcSegment())],
    ['PNG', fx.makePng(fx.pngChunk('eXIf', exif), fx.pngChunk('iTXt', ascii('XML:com.adobe.xmp\0\0\0\0\0' + fx.XMP_TEXT)))],
    ['WebP', fx.makeWebp(fx.webpChunk('EXIF', exif), fx.webpChunk('XMP ', ascii(fx.XMP_TEXT)))],
  ])('a %s is either rejected or cleaned completely', async (_, photo) => {
    const next = random(7);
    for (let round = 0; round < 400; round++) {
      const damaged = photo.slice();
      for (let n = 0; n < 1 + next() * 6; n++) damaged[Math.floor(next() * damaged.length)] = Math.floor(next() * 256);
      try {
        const metadata = await readMetadata(damaged);
        buildReport(metadata);
        const result = await cleanPhoto(damaged, metadata, async (stripped) => stripped);
        expect(result.verification.problems, `round ${round}`).toEqual([]);
      } catch (error) {
        if (!(error instanceof CorruptFileError || error instanceof UnsupportedFileError)) throw error;
      }
    }
  }, 30_000);
});
