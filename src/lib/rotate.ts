import type { Bytes, Parsed } from './formats';

export type Matrix = [a: number, b: number, c: number, d: number, e: number, f: number];

/** Canvas transform that draws stored pixels the way the EXIF orientation intends. */
export function uprightTransform(orientation: number, w: number, h: number) {
  const matrices: Record<number, Matrix> = {
    2: [-1, 0, 0, 1, w, 0],
    3: [-1, 0, 0, -1, w, h],
    4: [1, 0, 0, -1, 0, h],
    5: [0, 1, 1, 0, 0, 0],
    6: [0, 1, -1, 0, h, 0],
    7: [0, -1, -1, 0, h, w],
    8: [0, -1, 1, 0, 0, w],
  };
  const swap = orientation >= 5;
  return {
    matrix: matrices[orientation] ?? ([1, 0, 0, 1, 0, 0] as Matrix),
    width: swap ? h : w,
    height: swap ? w : h,
  };
}

/** Draws an already stripped picture upright and returns the newly encoded file. */
export type Rotator = (stripped: Bytes, parsed: Parsed, mime: string, orientation: number, wideColour: boolean) => Promise<Bytes>;

export const rotateInBrowser: Rotator = async (stripped, _parsed, mime, orientation, wideColour) => {
  const bitmap = await createImageBitmap(new Blob([stripped], { type: mime }));
  const canvas = document.createElement('canvas');
  try {
    const { matrix, width, height } = uprightTransform(orientation, bitmap.width, bitmap.height);
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d', { colorSpace: wideColour ? 'display-p3' : 'srgb' });
    if (!ctx) throw new Error('This browser could not rotate the photo.');
    ctx.setTransform(...matrix);
    ctx.drawImage(bitmap, 0, 0);
    // Some phones return an empty canvas when a picture is too large.
    if (mime === 'image/jpeg' && ctx.getImageData(width >> 1, height >> 1, 1, 1).data[3] !== 255) {
      throw new Error('This photo is too large for your browser to rotate.');
    }
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, mime, 0.95));
    if (!blob) throw new Error('This photo is too large for your browser to rotate.');
    return new Uint8Array(await blob.arrayBuffer());
  } finally {
    bitmap.close();
    canvas.width = canvas.height = 0; // frees memory promptly on iOS
  }
};
