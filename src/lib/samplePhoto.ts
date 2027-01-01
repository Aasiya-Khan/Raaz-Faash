import { exifSegment, gpsIfd, insertIntoJpeg } from './exifWriter';

/** Draws a made-up seaside scene and adds fake metadata to it. Nothing here is real. */
export async function makeSamplePhoto(): Promise<File> {
  const draw = async (width: number, height: number) => {
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const c = canvas.getContext('2d')!;
    c.scale(width / 1200, height / 900);
    const sky = c.createLinearGradient(0, 0, 0, 560);
    sky.addColorStop(0, '#2f6f9f');
    sky.addColorStop(1, '#f6c89a');
    c.fillStyle = sky;
    c.fillRect(0, 0, 1200, 900);
    c.fillStyle = '#fff1cf';
    c.beginPath();
    c.arc(820, 400, 70, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#1f5673';
    c.fillRect(0, 540, 1200, 360);
    c.fillStyle = 'rgba(255,241,207,.45)';
    for (let i = 0; i < 12; i++) c.fillRect(820 - 30 - i * 9, 560 + i * 20, 60 + i * 18, 5);
    c.fillStyle = '#173a3f';
    c.beginPath();
    c.moveTo(0, 900);
    c.lineTo(0, 470);
    c.quadraticCurveTo(260, 480, 420, 620);
    c.quadraticCurveTo(520, 720, 700, 900);
    c.fill();
    c.fillStyle = '#f4f1ea'; // lighthouse
    c.beginPath();
    c.moveTo(190, 490);
    c.lineTo(215, 230);
    c.lineTo(275, 230);
    c.lineTo(300, 510);
    c.fill();
    c.fillStyle = '#c8402f';
    c.fillRect(207, 310, 75, 46);
    c.fillRect(199, 400, 91, 46);
    c.fillRect(210, 180, 70, 50);
    c.fillStyle = '#ffe28a';
    c.fillRect(224, 192, 42, 30);
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/jpeg', 0.9));
    return new Uint8Array(await blob!.arrayBuffer());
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
  const bytes = insertIntoJpeg(await draw(1200, 900), exif);
  return new File([bytes], 'sample-photo.jpg', { type: 'image/jpeg' });
}
