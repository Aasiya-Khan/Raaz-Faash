import { zipSync } from 'fflate';
import type { Bytes } from './formats';

/** Photos are already compressed, so store them as they are. The fixed date reveals nothing. */
export function makeZip(files: { name: string; bytes: Bytes }[]): Bytes {
  return zipSync(Object.fromEntries(files.map((f) => [f.name, f.bytes])), {
    level: 0,
    mtime: new Date(1980, 0, 1),
  }) as Bytes;
}
