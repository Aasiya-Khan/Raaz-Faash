import { zlibSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import { buildExif, exifSegment, gpsIfd, insertIntoJpeg, jpegSegment } from '../src/lib/exifWriter';
import { CorruptFileError, UnsupportedFileError } from '../src/lib/formats';
import { ascii, concat } from '../src/lib/formats/bytes';
import { readMetadata } from '../src/lib/readMetadata';
import { buildReport, formatCoordinates, formatTaken, mapUrl } from '../src/lib/report';
import * as fx from './fixtures';

describe('reading metadata', () => {
  it('reads location, time, device and the rest from a JPEG', async () => {
    const photo = insertIntoJpeg(fx.plainJpeg(), exifSegment({ ...fx.fullExif, thumbnail: fx.plainJpeg() }));
    const m = await readMetadata(photo);
    expect(m.facts.coordinates!.lat).toBeCloseTo(51.4779, 5);
    expect(m.facts.coordinates!.lon).toBeCloseTo(-0.0015, 5);
    expect(m.facts).toMatchObject({
      takenAt: '2026-05-03 14:22', device: 'Acme X1', serials: ['SN-0099'], software: 'Editor 9',
      people: ['Jo Bloggs'], copyright: '(c) Jo', hasThumbnail: true, unreadable: false,
    });
    expect(m.facts.thumbnail).toEqual(fx.plainJpeg());
    expect(m.parsed).toMatchObject({ width: fx.WIDTH, height: fx.HEIGHT });
    expect(m.raw.some((r) => r.name === 'SerialNumber' && r.value === 'SN-0099')).toBe(true);
    expect(buildReport(m)).toMatchObject({ headline: 'This photo shows where you were.', risk: { level: 'high' } });
  });

  it('reads XMP, IPTC and comments', async () => {
    const m = await readMetadata(insertIntoJpeg(fx.plainJpeg(), fx.xmpSegment(), fx.iptcSegment(), fx.commentSegment()));
    expect(m.facts.coordinates!.lat).toBeCloseTo(-33.85833, 4);
    expect(m.facts.coordinates!.lon).toBeCloseTo(151.20833, 4);
    expect(m.facts).toMatchObject({
      software: 'Tool & Co', people: ['Ada', 'Casey Byline'], place: 'Lisbon', captions: ['secret comment'],
    });
  });

  it('reads EXIF from PNG and WebP', async () => {
    const exif = buildExif(fx.fullExif);
    for (const photo of [fx.makePng(fx.pngChunk('eXIf', exif)), fx.makeWebp(fx.webpChunk('EXIF', exif))]) {
      expect((await readMetadata(photo)).facts.coordinates!.lat).toBeCloseTo(51.4779, 5);
    }
  });

  it('reads EXIF that ImageMagick hid in compressed PNG text', async () => {
    const data = concat([ascii('Exif\0\0'), buildExif(fx.fullExif)]);
    const text = `\nexif\n    ${data.length}\n${Buffer.from(data).toString('hex').replace(/(.{72})/g, '$1\n')}\n`;
    const chunk = fx.pngChunk('zTXt', concat([ascii('Raw profile type exif\0\0'), zlibSync(ascii(text))]));
    expect((await readMetadata(fx.makePng(chunk))).facts.coordinates).toBeDefined();
  });

  it('notices a video attached after the picture', async () => {
    const m = await readMetadata(concat([fx.plainJpeg(), ascii('\0\0\0\x18ftypmp42 video')]));
    expect(m.facts.hasVideo).toBe(true);
  });

  it('gives a friendly result when nothing is stored, even with a colour profile', async () => {
    for (const photo of [fx.plainJpeg(), fx.makePng(), fx.plainWebp(), insertIntoJpeg(fx.plainJpeg(), fx.iccSegment())]) {
      const m = await readMetadata(photo);
      expect(m.hasMetadata).toBe(false);
      expect(buildReport(m)).toMatchObject({ headline: 'No hidden details found.', risk: { level: 'none' } });
    }
  });

  it('never calls damaged EXIF clean, and still flags a lost GPS section', async () => {
    const exif = buildExif(fx.fullExif);
    const gpsLost = await readMetadata(
      insertIntoJpeg(fx.plainJpeg(), jpegSegment(0xe1, concat([ascii('Exif\0\0'), exif.slice(0, 200)]))),
    );
    expect(buildReport(gpsLost).risk.level).toBe('high');
    expect(gpsLost.facts.unreadable).toBe(true);
    const junk = jpegSegment(0xe1, concat([ascii('Exif\0\0'), new Uint8Array(40).fill(0xab)]));
    const m = await readMetadata(insertIntoJpeg(fx.plainJpeg(), junk));
    expect(m.hasMetadata).toBe(true);
    expect(buildReport(m).risk.level).toBe('medium');
  });

  it('ignores impossible coordinates and empty dates', async () => {
    const exif = exifSegment({ exif: { 0x9003: '0000:00:00 00:00:00' }, gps: { ...gpsIfd(1, 1), 2: { rationals: [[0, 0], [0, 0], [0, 0]] } } });
    const m = await readMetadata(insertIntoJpeg(fx.plainJpeg(), exif));
    expect(m.facts.coordinates).toBeUndefined();
    expect(m.facts.takenAt).toBeUndefined();
    expect(buildReport(m).risk.level).toBe('high');
  });
});

describe('files we cannot use', () => {
  it.each([
    ['HEIC', ascii('\0\0\0\x18ftypheic\0\0\0\0'), /HEIC/],
    ['GIF', ascii('GIF89a......'), /GIF/],
    ['text', ascii('hello there'), /doesn't look like/],
    ['empty', new Uint8Array(0), /empty/],
  ])('explains why %s is rejected', async (_, bytes, message) => {
    await expect(readMetadata(bytes)).rejects.toThrow(message);
    await expect(readMetadata(bytes)).rejects.toBeInstanceOf(UnsupportedFileError);
  });

  it('reports photos cut short at any point as corrupt, without hanging', async () => {
    const exif = buildExif(fx.fullExif);
    for (const photo of [
      insertIntoJpeg(fx.plainJpeg(), exifSegment(fx.fullExif)),
      fx.makePng(fx.pngChunk('eXIf', exif)),
      fx.makeWebp(fx.webpChunk('EXIF', exif)),
    ]) {
      for (let length = 12; length < photo.length - 1; length += 7) {
        await expect(readMetadata(photo.slice(0, length))).rejects.toBeInstanceOf(CorruptFileError);
      }
    }
  });

  it('spots a damaged PNG by its checksum', async () => {
    const photo = fx.makePng();
    photo[photo.length - 20]! ^= 0xff;
    await expect(readMetadata(photo)).rejects.toBeInstanceOf(CorruptFileError);
  });
});

describe('wording', () => {
  it('formats places and times', () => {
    expect(formatCoordinates({ lat: -33.8583, lon: 151.2083 })).toBe('33.85830° S, 151.20830° E');
    expect(formatTaken('2026-05-03 14:22')).toBe('3 May 2026 at 14:22');
    expect(mapUrl({ lat: 1.5, lon: -2 })).toContain('mlat=1.500000&mlon=-2.000000');
  });
});
