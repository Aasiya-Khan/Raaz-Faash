import { detectFormat } from './lib/formats/detect';
import type { Text } from './text';

/** Every photo is held in memory twice, as the original and the clean copy. */
export const MOST_PHOTOS = 200;

export interface Skipped {
  name: string;
  reason: keyof Text['unsupported'] | 'unopenable';
}

/** Files that systems leave in folders. Nobody means to add them, so don't mention them. */
const isClutter = (name: string) => name.startsWith('.') || /^(thumbs\.db|desktop\.ini)$/i.test(name);

/** Separates photos we can check from everything else, by looking inside each file. */
export async function sortFiles(files: File[]): Promise<{ photos: File[]; skipped: Skipped[] }> {
  const sorted = await Promise.all(
    files.map(async (file): Promise<Skipped['reason'] | undefined> => {
      if (file.size === 0) return 'empty';
      try {
        const kind = detectFormat(new Uint8Array(await file.slice(0, 32).arrayBuffer()));
        return kind === 'jpeg' || kind === 'png' || kind === 'webp' ? undefined : kind;
      } catch {
        return 'unopenable';
      }
    }),
  );
  return {
    photos: files.filter((_, i) => !sorted[i]),
    skipped: files.flatMap(({ name }, i) => {
      const reason = sorted[i];
      return reason && !isClutter(name) ? [{ name, reason }] : [];
    }),
  };
}
