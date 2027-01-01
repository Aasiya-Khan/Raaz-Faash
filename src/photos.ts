import { cleanPhoto, type CleanResult } from './lib/clean';
import { CorruptFileError, fileTypes, UnsupportedFileError, type Bytes } from './lib/formats';
import { readMetadata, type PhotoMetadata } from './lib/readMetadata';
import { buildReport, type Report } from './lib/report';

export interface ReadyPhoto {
  status: 'ready';
  metadata: PhotoMetadata;
  report: Report;
  previewUrl: string;
  thumbnailUrl?: string;
  clean?: Omit<CleanResult, 'bytes'> & { blob: Blob };
  cleanError?: string;
}
export type PhotoState = { status: 'working' } | { status: 'failed'; message: string } | ReadyPhoto;
export type Photo = { id: number; name: string } & PhotoState;

const toBlob = (bytes: Bytes, mime: string) => new Blob([bytes], { type: mime });

/** A file can have a sound structure but a picture the browser can't draw. */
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
    if (error instanceof UnsupportedFileError) return { status: 'failed', message: error.message };
    if (error instanceof CorruptFileError) {
      return { status: 'failed', message: 'This photo is damaged or incomplete, so it can’t be checked safely.' };
    }
    return { status: 'failed', message: 'This file couldn’t be opened. It may be too large, or may have been moved.' };
  }

  const original = toBlob(bytes, fileTypes[metadata.parsed.format].mime);
  if (!(await canDraw(original))) {
    return { status: 'failed', message: 'This photo is damaged, and your browser can’t display it.' };
  }

  const photo: ReadyPhoto = {
    status: 'ready',
    metadata,
    report: buildReport(metadata),
    previewUrl: URL.createObjectURL(original),
    thumbnailUrl: metadata.facts.thumbnail && URL.createObjectURL(toBlob(metadata.facts.thumbnail, 'image/jpeg')),
  };
  try {
    const { bytes: cleaned, ...rest } = await cleanPhoto(bytes, metadata);
    const blob = toBlob(cleaned, fileTypes[rest.format].mime);
    if (!(await canDraw(blob))) throw new Error('The cleaned copy didn’t open correctly, so it was discarded.');
    photo.clean = { ...rest, blob };
  } catch (error) {
    photo.cleanError = error instanceof Error ? error.message : 'This photo couldn’t be cleaned.';
  }
  return photo;
}

export function releasePhoto(photo: Photo) {
  if (photo.status !== 'ready') return;
  URL.revokeObjectURL(photo.previewUrl);
  if (photo.thumbnailUrl) URL.revokeObjectURL(photo.thumbnailUrl);
}

export function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
