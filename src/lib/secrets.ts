import type { PhotoMetadata } from './readMetadata';
import { buildReport, type SecretKind } from './report';

/** How many hidden details of each kind. The share card is made from this and nothing else. */
export type SecretCounts = Record<SecretKind, number>;

/** Counts the rows listed under "Everything we found". Damage is listed there too, but isn't a secret. */
export function countSecrets(photos: PhotoMetadata[]): SecretCounts {
  const counts: SecretCounts = { where: 0, when: 0, who: 0, device: 0, extra: 0 };
  for (const photo of photos) {
    for (const { kind, findings } of buildReport(photo).sections) counts[kind] += findings.length;
    if (photo.facts.unreadable) counts.extra -= 1;
  }
  return counts;
}

export const totalOf = (counts: SecretCounts) => Object.values(counts).reduce((a, b) => a + b, 0);
