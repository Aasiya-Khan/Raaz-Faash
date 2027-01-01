import { en, type Text } from '../text';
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

/** Close enough to be the same building. */
const near = (a: Coordinates, b: Coordinates) => distanceKm(a, b) < 0.1;

/** Which photos give each other away, as pairs of positions. Each photo is joined to the last related one before it. */
export function findLinks(photos: (Facts | undefined)[]): [number, number][] {
  const related = (a: Facts, b: Facts) =>
    (a.coordinates && b.coordinates && near(a.coordinates, b.coordinates)) ||
    a.serials.some((s) => b.serials.includes(s)) ||
    a.people.some((p) => b.people.includes(p));
  return photos.flatMap((photo, i): [number, number][] => {
    const before = photo ? photos.slice(0, i).findLastIndex((p) => p && related(p, photo)) : -1;
    return before < 0 ? [] : [[before, i]];
  });
}

/** What several photos reveal together that one alone does not. */
export function findPatterns(photos: Facts[], text: Text = en): string[] {
  const say = text.together;
  const patterns: string[] = [];
  const places = photos.flatMap((p) => p.coordinates ?? []);
  if (places.length > 1) {
    let close = 0;
    let furthest = 0;
    places.forEach((a, i) => {
      let around = 0;
      places.forEach((b, j) => {
        if (j > i) furthest = Math.max(furthest, distanceKm(a, b));
        if (near(a, b)) around++;
      });
      close = Math.max(close, around);
    });
    if (close > 1) patterns.push(say.near(close));
    if (furthest >= 1) patterns.push(say.spread(places.length, text.format.number(Math.round(furthest))));
  }
  const sameSerial = repeated(photos.map((p) => p.serials));
  if (sameSerial > 1) patterns.push(say.serial(sameSerial));
  const samePerson = repeated(photos.map((p) => p.people));
  if (samePerson > 1) patterns.push(say.person(samePerson));
  const days = [...new Set(photos.flatMap((p) => p.takenAt?.slice(0, 10) ?? []))].sort();
  if (days.length > 1) patterns.push(say.dates(formatTaken(days[0]!, text), formatTaken(days.at(-1)!, text)));
  return patterns;
}
