import { zlibSync } from 'fflate';
import jpeg from 'jpeg-js';
import { exifSegment, gpsIfd, jpegSegment, type ExifInput } from '../src/lib/exifWriter';
import { ascii, concat, view } from '../src/lib/formats/bytes';
import { crc32 } from '../src/lib/formats/png';
import type { Bytes } from '../src/lib/formats';

export const WIDTH = 48;
export const HEIGHT = 32;

/** Four coloured quarters, so turning it the wrong way is detectable. */
export const QUARTERS = { topLeft: [255, 0, 0], topRight: [0, 255, 0], bottomLeft: [0, 0, 255], bottomRight: [255, 255, 255] };

export function pixels(width = WIDTH, height = HEIGHT) {
  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const side = y < height / 2 ? (['topLeft', 'topRight'] as const) : (['bottomLeft', 'bottomRight'] as const);
      data.set([...QUARTERS[side[x < width / 2 ? 0 : 1]], 255], (y * width + x) * 4);
    }
  }
  return data;
}

export const encodeJpeg = (data: Uint8Array, width: number, height: number): Bytes =>
  new Uint8Array(jpeg.encode({ data, width, height }, 95).data);

export const plainJpeg = () => encodeJpeg(pixels(), WIDTH, HEIGHT);

export const fullExif: ExifInput = {
  ifd0: { 0x010f: 'Acme', 0x0110: 'Acme X1', 0x0131: 'Editor 9', 0x013b: 'Jo Bloggs', 0x8298: '(c) Jo' },
  exif: { 0x9003: '2026:05:03 14:22:08', 0xa431: 'SN-0099' },
  gps: gpsIfd(51.4779, -0.0015),
};

export const XMP_TEXT =
  '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="r"><rdf:Description xmp:CreatorTool="Tool &amp; Co" ' +
  'exif:GPSLatitude="33,51.5S" exif:GPSLongitude="151,12.5E"><dc:creator><rdf:Seq><rdf:li>Ada</rdf:li></rdf:Seq>' +
  '</dc:creator></rdf:Description></rdf:RDF></x:xmpmeta>';

export const xmpSegment = () => jpegSegment(0xe1, ascii('http://ns.adobe.com/xap/1.0/\0' + XMP_TEXT));

const iptcRecord = (id: number, text: string) => concat([Uint8Array.of(0x1c, 2, id, 0, text.length), ascii(text)]);
export const iptcSegment = () => {
  const iptc = concat([iptcRecord(80, 'Casey Byline'), iptcRecord(90, 'Lisbon')]);
  const size = Uint8Array.of(0, 0, 0, iptc.length);
  return jpegSegment(0xed, concat([ascii('Photoshop 3.0\x008BIM'), Uint8Array.of(4, 4, 0, 0), size, iptc]));
};
export const commentSegment = () => jpegSegment(0xfe, ascii('secret comment'));
export const ICC_BODY = ascii('fake icc body sRGB');
export const iccSegment = () => jpegSegment(0xe2, concat([ascii('ICC_PROFILE\0'), Uint8Array.of(1, 1), ICC_BODY]));
export const orientedExif = (orientation: number, extra: ExifInput = {}) =>
  exifSegment({ ...extra, ifd0: { ...extra.ifd0, 0x0112: { short: orientation } } });

export function pngChunk(type: string, data: Uint8Array): Bytes {
  const body = concat([ascii(type), data]);
  const out = new Uint8Array(body.length + 8);
  view(out).setUint32(0, data.length);
  out.set(body, 4);
  view(out).setUint32(body.length + 4, crc32(body));
  return out;
}

export function makePng(...extra: Uint8Array[]): Bytes {
  const header = new Uint8Array(13);
  view(header).setUint32(0, 2);
  view(header).setUint32(4, 2);
  header.set([8, 2, 0, 0, 0], 8);
  const rows = Uint8Array.of(0, 255, 0, 0, 0, 255, 0, 0, 0, 0, 255, 9, 9, 9);
  return concat([
    Uint8Array.of(0x89), ascii('PNG\r\n\x1a\n'), pngChunk('IHDR', header), ...extra,
    pngChunk('IDAT', zlibSync(rows)), pngChunk('IEND', new Uint8Array(0)),
  ]);
}

/** A real 1x1 lossless WebP. */
export const plainWebp = (): Bytes =>
  new Uint8Array(Buffer.from('UklGRhoAAABXRUJQVlA4TA0AAAAvAAAAEAcQERGIiP4HAA==', 'base64'));

export function webpChunk(type: string, data: Uint8Array): Bytes {
  const size = new Uint8Array(4);
  view(size).setUint32(0, data.length, true);
  return concat([ascii(type), size, data, new Uint8Array(data.length % 2)]);
}

export function makeWebp(...extra: Uint8Array[]): Bytes {
  const vp8x = new Uint8Array(10);
  vp8x[0] = 0x2c; // ICC, EXIF and XMP present
  return webpChunk('RIFF', concat([
    ascii('WEBP'), webpChunk('VP8X', vp8x), webpChunk('ICCP', ICC_BODY), plainWebp().subarray(12), ...extra,
  ]));
}
