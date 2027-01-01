import { indexOfAscii } from './formats/bytes';
import type { Bytes } from './formats';
import { readMetadata } from './readMetadata';

/** Searched for anywhere in the file, as a check that doesn't rely on our own parser. */
const SIGNATURES = ['Exif\0\0', 'http://ns.adobe.com/x', '<x:xmpmeta', 'Photoshop 3.0\0', 'XML:com.adobe.xmp', 'Raw profile type'];

export interface Verification {
  clean: boolean;
  problems: string[];
}

export async function verifyClean(bytes: Bytes): Promise<Verification> {
  const problems: string[] = [];
  try {
    const { parsed, orientation } = await readMetadata(bytes);
    for (const block of parsed.blocks) if (block.kind !== 'icc') problems.push(`Found ${block.kind} data`);
    if (orientation !== 1) problems.push('Found an orientation tag');
  } catch {
    problems.push('The cleaned file could not be read back');
  }
  for (const s of SIGNATURES) if (indexOfAscii(bytes, s) !== -1) problems.push(`Found "${s.replace(/\0/g, '')}"`);
  return { clean: problems.length === 0, problems };
}
