import { describe, expect, it } from 'vitest';
import type { Facts } from '../src/lib/readMetadata';
import { formatDay, tellStory } from '../src/lib/story';
import { en, hinglish } from '../src/text';

const facts = (f: Partial<Facts> = {}): Facts => ({
  hasGpsSection: false, serials: [], people: [], captions: [], hasThumbnail: false, hasVideo: false, unreadable: false, ...f,
});
const EVERYTHING = {
  coordinates: { lat: 51.4779, lon: -0.0015 },
  place: 'Greenwich',
  hasGpsSection: true,
  takenAt: '2026-05-03 14:22',
  people: ['Jo Bloggs', 'Sam'],
  copyright: '(c) Acme',
  device: 'Acme X1',
  serials: ['SN-0099'],
  hasThumbnail: true,
  hasVideo: true,
  captions: ['By the river'],
  unreadable: true,
  software: 'Editor 9',
} satisfies Partial<Facts>;
const lines = (f: Partial<Facts>) => tellStory(facts(f)).lines.map((l) => l.text);

describe('what a stranger could work out', () => {
  it('names the day of the week, if the date exists', () => {
    expect(formatDay('2026-05-03 14:22')).toBe('Sunday 3 May 2026 at 14:22');
    expect(formatDay('2024-02-29')).toBe('Thursday 29 February 2024');
    expect(formatDay('1969-07-20')).toBe('Sunday 20 July 1969');
    expect(formatDay('2026-02-31')).toBe('31 February 2026');
    expect(formatDay('2026-05-03 14:22', hinglish)).toBe('Sunday, 3 May 2026, 14:22 baje');
  });

  it.each<[string, Partial<Facts>, string]>([
    ['coordinates', { coordinates: EVERYTHING.coordinates, hasGpsSection: true }, 'The coordinates 51.47790° N, 0.00150° W could lead them to the spot where it was taken.'],
    ['a place', { place: 'Greenwich' }, 'It names Greenwich, which could suggest where it was taken.'],
    ['GPS data it can’t read', { hasGpsSection: true }, en.story.gps],
    ['a date', { takenAt: '2026-05-03' }, 'The date inside could suggest when it was taken: Sunday 3 May 2026.'],
    ['a name', { people: ['Jo Bloggs'] }, 'The name Jo Bloggs could suggest who took it, or whose camera it was.'],
    ['a copyright line', { copyright: '(c) Jo Bloggs' }, 'The copyright line could suggest whose photo it is: (c) Jo Bloggs.'],
    ['a device', { device: 'Acme X1' }, 'It could suggest what you carry: Acme X1.'],
    ['a serial number', { serials: ['SN-0099'] }, en.story.serial],
    ['a thumbnail', { hasThumbnail: true }, en.story.thumbnail],
    ['a video', { hasVideo: true }, en.story.video],
    ['a caption', { captions: ['By the river'] }, en.story.caption],
    ['damage', { unreadable: true }, en.story.unreadable],
    ['only software', { software: 'Editor 9' }, 'It mentions some software, Editor 9. On its own, that says very little.'],
    ['nothing of note', {}, en.story.little],
    ['only a lens', { lens: 'Prime 50' }, en.story.little],
  ])('tells %s in one line, and adds nothing up', (_, f, line) => {
    expect(tellStory(facts(f))).toEqual({ lines: [expect.objectContaining({ text: line })], sum: undefined });
  });

  it('tells everything in order and adds it up', () => {
    const { lines: all, sum } = tellStory(facts(EVERYTHING));
    expect(all.map((l) => l.kind)).toEqual(['where', 'when', 'who', 'device', 'device', 'extra', 'extra', 'extra', 'extra']);
    expect(all[1]!.text).toBe('The date inside could suggest when you were there: Sunday 3 May 2026 at 14:22.');
    expect(sum).toBe('That’s a name, a place and a date, all from one photo.');
    expect(tellStory(facts({ place: 'Lisbon', takenAt: '2026-05-03' })).sum).toBe('That’s a place and a date, all from one photo.');
    // A GPS section that can't be read isn't a place.
    expect(tellStory(facts({ hasGpsSection: true, takenAt: '2026-05-03' }))).toMatchObject({ sum: undefined });
    expect(lines({ hasGpsSection: true, takenAt: '2026-05-03' })[1]).toContain('when it was taken');
  });

  /** Every mix of things that can be in a file, which is 8192 of them. */
  function* mixes(): Generator<Partial<Facts>> {
    const entries = Object.entries(EVERYTHING);
    for (let mix = 0; mix < 2 ** entries.length; mix++) yield Object.fromEntries(entries.filter((_, i) => mix & (1 << i)));
  }

  it('never says more than is in the file', () => {
    const clues: [RegExp, (f: Partial<Facts>) => unknown][] = [
      [/coordinates|51\.4/, (f) => f.coordinates],
      [/Greenwich/, (f) => f.place],
      [/location data/, (f) => f.hasGpsSection],
      [/you were there/, (f) => f.coordinates || f.place],
      [/date/, (f) => f.takenAt],
      [/Jo Bloggs/, (f) => f.people],
      [/Acme X1/, (f) => f.device],
      [/copyright/, (f) => f.copyright],
      [/serial/, (f) => f.serials],
      [/cropped/, (f) => f.hasThumbnail],
      [/clip/, (f) => f.hasVideo],
      [/caption/, (f) => f.captions],
      [/damaged/, (f) => f.unreadable],
      [/software/, (f) => f.software],
      [/a place/, (f) => f.coordinates || f.place],
      [/a name/, (f) => f.people],
    ];
    for (const mix of mixes()) {
      const { lines: all, sum = '' } = tellStory(facts(mix));
      const told = [...all.map((l) => l.text), sum].join('\n');
      for (const [words, source] of clues) if (words.test(told) && !source(mix)) throw new Error(`"${words}" without a source in: ${told}`);
      expect(told).not.toMatch(/undefined|NaN|\[object/);
      for (const { text, detail } of all) if (detail) expect(text).toContain(detail);
      expect(tellStory(facts(mix), hinglish).lines.map((l) => l.kind)).toEqual(all.map((l) => l.kind));
    }
  });

  it('stays careful: "could", never "is"', () => {
    const careful = { en: /\b(could|might|says very little|nothing that clearly)\b/, hinglish: /\b(sakta|sakti|shayad|pata nahi chalta|aisa kuch nahi)\b/i };
    for (const f of [EVERYTHING, { place: 'x' }, { hasGpsSection: true }, { copyright: 'x' }, { software: 'x' }, {}] as Partial<Facts>[]) {
      for (const { text } of tellStory(facts(f)).lines) expect(text).toMatch(careful.en);
      for (const { text } of tellStory(facts(f), hinglish).lines) expect(text).toMatch(careful.hinglish);
    }
  });
});
