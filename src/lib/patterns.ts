import type { Coordinates, Facts } from './readMetadata';
import { formatTaken } from './report';

/** Distance along the earth's surface, in kilometres. */
export function distanceKm(a: Coordinates, b: Coordinates): number {
  const rad = (d: number) => (d * Math.PI) / 180;
  const h =
    Math.sin(rad(b.lat - a.lat) / 2) ** 2 +
    Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

const repeated = (lists: string[][]): number =>
  Math.max(0, ...[...new Set(lists.flat())].map((v) => lists.filter((l) => l.includes(v)).length));

/** What several photos reveal together that one alone does not. */
export function findPatterns(photos: Facts[]): string[] {
  const patterns: string[] = [];
  const places = photos.flatMap((p) => p.coordinates ?? []);
  if (places.length > 1) {
    let close = 0;
    let furthest = 0;
    places.forEach((a, i) => {
      let near = 0;
      places.forEach((b, j) => {
        const km = distanceKm(a, b);
        if (j > i) furthest = Math.max(furthest, km);
        if (km < 0.1) near++;
      });
      close = Math.max(close, near);
    });
    if (close > 1) {
      patterns.push(`${close} were taken within 100 metres of each other. Repeat visits can reveal a home or workplace.`);
    }
    if (furthest >= 1) {
      patterns.push(`${places.length} show locations, up to ${Math.round(furthest).toLocaleString('en')} km apart. Together they trace where you’ve been.`);
    }
  }
  const sameSerial = repeated(photos.map((p) => p.serials));
  if (sameSerial > 1) patterns.push(`${sameSerial} share a serial number, which suggests the same camera or lens took them.`);
  const samePerson = repeated(photos.map((p) => p.people));
  if (samePerson > 1) patterns.push(`${samePerson} name the same author or owner.`);
  const days = [...new Set(photos.flatMap((p) => p.takenAt?.slice(0, 10) ?? []))].sort();
  if (days.length > 1) {
    patterns.push(`Their dates run from ${formatTaken(days[0]!)} to ${formatTaken(days.at(-1)!)}.`);
  }
  return patterns;
}
