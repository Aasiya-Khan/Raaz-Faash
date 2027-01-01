import scene from '../assets/scene.svg';
import { exifSegment, gpsIfd, insertIntoJpeg } from './exifWriter';

/** Draws the example scene and adds fake metadata to it. Nothing here is real. */
export async function makeSamplePhoto(): Promise<File> {
  const picture = new Image();
  picture.src = scene;
  await picture.decode();
  const draw = async (width: number, height: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    canvas.getContext('2d')!.drawImage(picture, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.9));
    if (!blob) throw new Error('The sample photo could not be made.');
    return new Uint8Array(await blob.arrayBuffer());
  };
  const exif = exifSegment({
    ifd0: {
      0x010f: 'Example', 0x0110: 'Example Phone 12', 0x0112: { short: 1 }, 0x0131: 'Sample Camera 4.2',
      0x013b: 'Sam Sample', 0x8298: 'Sam Sample (fictional)',
    },
    exif: { 0x9003: '2026:05:03 14:22:08', 0xa431: 'FAKE-0012345' },
    gps: gpsIfd(51.4779, -0.0015), // Royal Observatory, Greenwich: a public landmark
    thumbnail: await draw(160, 120),
  });
  return new File([insertIntoJpeg(await draw(1200, 900), exif)], 'sample-photo.jpg', { type: 'image/jpeg' });
}
