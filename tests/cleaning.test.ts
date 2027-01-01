import { unzipSync } from 'fflate';
import jpeg from 'jpeg-js';
import { describe, expect, it } from 'vitest';
import { cleanName, cleanPhoto } from '../src/lib/clean';
import { buildExif, exifSegment, insertIntoJpeg } from '../src/lib/exifWriter';
import { ascii, concat, indexOfAscii } from '../src/lib/formats/bytes';
import type { Bytes } from '../src/lib/formats';
import { readMetadata } from '../src/lib/readMetadata';
import { uprightTransform, type Rotator } from '../src/lib/rotate';
import { verifyClean } from '../src/lib/verify';
import { makeZip } from '../src/lib/zip';
import * as fx from './fixtures';

const noRotation: Rotator = () => Promise.reject(new Error('should not redraw'));

/** Same transform as the browser version, applied pixel by pixel. */
const rotateInNode: Rotator = async (stripped, _p, _m, orientation) => {
  const source = jpeg.decode(stripped, { useTArray: true });
  const { matrix: [a, b, c, d, e, f], width, height } = uprightTransform(orientation, source.width, source.height);
  const out = new Uint8Array(width * height * 4);
  for (let y = 0; y < source.height; y++) {
    for (let x = 0; x < source.width; x++) {
      const tx = Math.floor(a * (x + 0.5) + c * (y + 0.5) + e);
      const ty = Math.floor(b * (x + 0.5) + d * (y + 0.5) + f);
      const from = (y * source.width + x) * 4;
      out.set(source.data.subarray(from, from + 4), (ty * width + tx) * 4);
    }
  }
  return fx.encodeJpeg(out, width, height);
};

const clean = async (photo: Bytes, rotate = noRotation) => cleanPhoto(photo, await readMetadata(photo), rotate);

async function expectNoMetadata(bytes: Bytes) {
  const m = await readMetadata(bytes);
  expect(m.hasMetadata).toBe(false);
  expect(m.facts.coordinates).toBeUndefined();
  expect(m.facts.hasGpsSection).toBe(false);
  for (const s of ['Exif', 'Jo Bloggs', 'SN-0099', 'xmpmeta', 'Casey', 'secret comment', 'ftyp']) {
    expect(indexOfAscii(bytes, s), s).toBe(-1);
  }
}

const loadedJpeg = () =>
  concat([
    insertIntoJpeg(
      fx.plainJpeg(), exifSegment({ ...fx.fullExif, thumbnail: fx.plainJpeg() }),
      fx.xmpSegment(), fx.iptcSegment(), fx.commentSegment(), fx.iccSegment(),
    ),
    ascii('\0\0\0\x18ftypmp42 hidden video'),
  ]);

describe('cleaning', () => {
  it('removes everything from a JPEG without touching the picture', async () => {
    const photo = loadedJpeg();
    const result = await clean(photo);
    await expectNoMetadata(result.bytes);
    expect(result).toMatchObject({ redrawn: false, verification: { clean: true } });
    // Identical to the original picture plus its colour profile: nothing was re-compressed.
    const pixels = (b: Bytes) => jpeg.decode(b, { useTArray: true }).data;
    expect(pixels(result.bytes)).toEqual(pixels(fx.plainJpeg()));
    const tables = (b: Bytes) => Buffer.from(b.slice(indexOfAscii(b, '\xff\xdb'))).toString('hex');
    expect(tables(result.bytes)).toBe(tables(fx.plainJpeg()));
    expect(indexOfAscii(result.bytes, 'fake icc body')).not.toBe(-1);
  });

  it('removes everything from a PNG and keeps its image data', async () => {
    const photo = concat([
      fx.makePng(
        fx.pngChunk('eXIf', buildExif(fx.fullExif)),
        fx.pngChunk('iTXt', ascii('XML:com.adobe.xmp\0\0\0\0\0' + fx.XMP_TEXT)),
        fx.pngChunk('tEXt', ascii('Author\0Jo Bloggs')),
        fx.pngChunk('tIME', Uint8Array.of(7, 0xea, 5, 3, 1, 1, 1)),
        fx.pngChunk('zzZz', ascii('SN-0099')),
      ),
      ascii('SN-0099'),
    ]);
    const result = await clean(photo);
    await expectNoMetadata(result.bytes);
    expect(result.bytes).toEqual(fx.makePng());
  });

  it('removes everything from a WebP, fixes its flags and keeps the profile', async () => {
    const photo = fx.makeWebp(fx.webpChunk('EXIF', buildExif(fx.fullExif)), fx.webpChunk('XMP ', ascii(fx.XMP_TEXT)));
    const result = await clean(photo);
    await expectNoMetadata(result.bytes);
    expect(result.bytes[20]! & 0x0c).toBe(0);
    expect(result.bytes[20]! & 0x20).toBe(0x20);
    expect(indexOfAscii(result.bytes, 'fake icc body')).not.toBe(-1);
    expect(result.bytes.length).toBe(8 + new DataView(result.bytes.buffer).getUint32(4, true));
  });

  it.each([fx.plainJpeg(), fx.makePng(), fx.plainWebp()])('leaves a photo with no metadata unchanged', async (photo) => {
    expect((await clean(photo)).bytes).toEqual(photo);
  });

  it('removes EXIF it could not read', async () => {
    const photo = insertIntoJpeg(fx.plainJpeg(), exifSegment(fx.fullExif));
    photo.fill(0xff, 20, 60);
    photo[20] = 0;
    const result = await clean(photo);
    expect(result.verification.clean).toBe(true);
  });
});

describe('rotated photos', () => {
  // For each orientation, which stored corner should end up at the top left and top right.
  const corners: Record<number, [keyof typeof fx.QUARTERS, keyof typeof fx.QUARTERS]> = {
    2: ['topRight', 'topLeft'], 3: ['bottomRight', 'bottomLeft'], 4: ['bottomLeft', 'bottomRight'],
    5: ['topLeft', 'bottomLeft'], 6: ['bottomLeft', 'topLeft'], 7: ['bottomRight', 'topRight'], 8: ['topRight', 'bottomRight'],
  };

  it.each(Object.keys(corners).map(Number))('turns orientation %i upright and removes the tag', async (orientation) => {
    const photo = insertIntoJpeg(fx.plainJpeg(), fx.orientedExif(orientation, fx.fullExif));
    const result = await clean(photo, rotateInNode);
    await expectNoMetadata(result.bytes);
    expect(result).toMatchObject({ redrawn: true, verification: { clean: true } });
    expect((await readMetadata(result.bytes)).orientation).toBe(1);

    const { width, height, data } = jpeg.decode(result.bytes, { useTArray: true });
    expect([width, height]).toEqual(orientation >= 5 ? [fx.HEIGHT, fx.WIDTH] : [fx.WIDTH, fx.HEIGHT]);
    const at = (x: number, y: number) => Array.from(data.subarray((y * width + x) * 4, (y * width + x) * 4 + 3));
    const close = (got: number[], want: number[]) => got.forEach((v, i) => expect(Math.abs(v - want[i]!)).toBeLessThan(40));
    close(at(4, 4), fx.QUARTERS[corners[orientation]![0]]);
    close(at(width - 5, 4), fx.QUARTERS[corners[orientation]![1]]);
  });

  it('does not redraw a photo that is already upright', async () => {
    const photo = insertIntoJpeg(fx.plainJpeg(), fx.orientedExif(1));
    expect((await clean(photo)).redrawn).toBe(false);
  });
});

describe('verification', () => {
  it('fails on any leftover metadata', async () => {
    for (const segment of [exifSegment(fx.fullExif), fx.orientedExif(6), fx.xmpSegment(), fx.iptcSegment(), fx.commentSegment()]) {
      expect((await verifyClean(insertIntoJpeg(fx.plainJpeg(), segment))).clean).toBe(false);
    }
    expect((await verifyClean(loadedJpeg())).clean).toBe(false);
  });
  it('fails on a file it cannot read', async () => {
    expect((await verifyClean(fx.plainJpeg().slice(0, 100))).clean).toBe(false);
  });
});

describe('downloads', () => {
  it('zips photos under neutral names', () => {
    const name = cleanName(1, 'jpeg');
    expect(name).toBe('photo-1-clean.jpg');
    const files = unzipSync(makeZip([{ name, bytes: fx.plainJpeg() }, { name: cleanName(2, 'png'), bytes: fx.makePng() }]));
    expect(Object.keys(files)).toEqual(['photo-1-clean.jpg', 'photo-2-clean.png']);
    expect(new Uint8Array(files[name]!)).toEqual(fx.plainJpeg());
  });
});
