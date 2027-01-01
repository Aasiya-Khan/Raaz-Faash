import { describe, expect, it } from 'vitest';
import { distanceKm, findLinks, findPatterns } from '../src/lib/patterns';
import type { Facts } from '../src/lib/readMetadata';

const facts = (f: Partial<Facts>): Facts => ({
  hasGpsSection: false, serials: [], people: [], captions: [], hasThumbnail: false, hasVideo: false, unreadable: false, ...f,
});
const london = { lat: 51.5074, lon: -0.1278 };
const paris = { lat: 48.8566, lon: 2.3522 };

describe('patterns across photos', () => {
  it('measures distance', () => {
    expect(distanceKm(london, paris)).toBeCloseTo(343.6, 0);
    expect(distanceKm(london, london)).toBe(0);
  });
  it('finds repeat visits, travel, shared cameras, people and date ranges', () => {
    const text = findPatterns([
      facts({ coordinates: london, serials: ['A'], people: ['Jo'], takenAt: '2026-05-03 10:00' }),
      facts({ coordinates: { ...london, lat: london.lat + 0.0003 }, serials: ['A'], people: ['Jo'], takenAt: '2026-04-01' }),
      facts({ coordinates: paris, serials: ['B'] }),
    ]).join('\n');
    expect(text).toContain('2 were taken within 100 metres');
    expect(text).toContain('3 show locations, up to 344 km');
    expect(text).toContain('2 share a serial number');
    expect(text).toContain('2 name the same');
    expect(text).toContain('from 1 April 2026 to 3 May 2026');
  });
  it('links each photo to the last one that gives it away', () => {
    expect(
      findLinks([
        facts({ coordinates: london }),
        facts({ serials: ['A'] }),
        undefined, // still being checked, or failed
        facts({ coordinates: { ...london, lat: london.lat + 0.0003 }, people: ['Jo'] }),
        facts({ serials: ['B', 'A'], people: ['Jo'] }),
        facts({ coordinates: paris }),
      ]),
    ).toEqual([[0, 3], [3, 4]]);
  });
  it('says nothing for one photo or unrelated photos', () => {
    expect(findPatterns([facts({ coordinates: london, serials: ['A'], takenAt: '2026-01-01' })])).toEqual([]);
    expect(findPatterns([facts({ serials: ['A'] }), facts({ serials: ['B'] })])).toEqual([]);
  });
});
