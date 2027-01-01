import { cleanPhoto, type CleanResult } from './lib/clean';
import { CorruptFileError, fileTypes, type Bytes } from './lib/formats';
import { readMetadata, type PhotoMetadata } from './lib/readMetadata';
import { rateRisk, type RiskLevel } from './lib/riskRules';
import type { Text } from './text';

export interface ReadyPhoto {
  status: 'ready';
  metadata: PhotoMetadata;
  level: RiskLevel;
  previewUrl: string;
  /** A small upright copy for cards and the strip. */
  smallUrl: string;
  /** The thumbnail that was hidden inside the file. */
  hiddenUrl?: string;
  clean?: Omit<CleanResult, 'bytes'> & { blob: Blob };
  cleanError?: keyof Text['clean']['errors'];
}
export type PhotoState = { status: 'working' } | { status: 'failed'; reason: keyof Text['failures'] } | ReadyPhoto;
export type Photo = { id: number; name: string } & PhotoState;

const toBlob = (bytes: Bytes, mime: string) => new Blob([bytes], { type: mime });

/** Draws a small copy, so a grid of 30 photos stays light. Undefined if the browser can't draw the picture at all. */
async function drawSmall(blob: Blob): Promise<Blob | undefined> {
  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(blob);
  } catch {
    return undefined; // a file can have a sound structure around a broken picture
  }
  const { width, height } = bitmap;
  const scale = Math.min(1, 360 / Math.min(width, height), 1440 / Math.max(width, height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext('2d');
  if (ctx) ctx.imageSmoothingQuality = 'high';
  ctx?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const small = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/webp', 0.85));
  canvas.width = canvas.height = 0; // frees memory promptly on iOS
  return small ?? blob;
}

async function canDraw(blob: Blob): Promise<boolean> {
  try {
    (await createImageBitmap(blob)).close();
    return true;
  } catch {
    return false;
  }
}

export async function processPhoto(file: File): Promise<PhotoState> {
  let bytes: Bytes;
  let metadata: PhotoMetadata;
  try {
    bytes = new Uint8Array(await file.arrayBuffer());
    metadata = await readMetadata(bytes);
  } catch (error) {
    return { status: 'failed', reason: error instanceof CorruptFileError ? 'damaged' : 'unopenable' };
  }

  const original = toBlob(bytes, fileTypes[metadata.parsed.format].mime);
  const small = await drawSmall(original);
  if (!small) return { status: 'failed', reason: 'undrawable' };

  let clean: ReadyPhoto['clean'];
  let cleanError: ReadyPhoto['cleanError'];
  try {
    const { bytes: cleaned, ...rest } = await cleanPhoto(bytes, metadata);
    const blob = toBlob(cleaned, fileTypes[rest.format].mime);
    if (await canDraw(blob)) clean = { ...rest, blob };
    else cleanError = 'broken';
  } catch {
    cleanError = metadata.orientation === 1 ? 'other' : 'turn';
  }

  const { thumbnail } = metadata.facts;
  return {
    status: 'ready',
    metadata,
    level: rateRisk(metadata.facts, metadata.hasMetadata).level,
    previewUrl: URL.createObjectURL(original),
    smallUrl: URL.createObjectURL(small),
    hiddenUrl: thumbnail && URL.createObjectURL(toBlob(thumbnail, 'image/jpeg')),
    clean,
    cleanError,
  };
}

export function releasePhoto(photo: Photo) {
  if (photo.status !== 'ready') return;
  for (const url of [photo.previewUrl, photo.smallUrl, photo.hiddenUrl]) if (url) URL.revokeObjectURL(url);
}

/** The copy to hand out, and only if it passed the re-scan. */
export const verifiedCopy = (photo: Photo) =>
  photo.status === 'ready' && photo.clean?.verification.clean ? photo.clean : undefined;

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
