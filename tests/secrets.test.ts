import { expect, it } from 'vitest';
import { wordsFor } from '../src/card/make';
import { readMetadata } from '../src/lib/readMetadata';
import { buildReport } from '../src/lib/report';
import { countSecrets, totalOf } from '../src/lib/secrets';
import { en, hinglish } from '../src/text';
import { exifSegment, insertIntoJpeg } from '../src/lib/exifWriter';
import * as fx from './fixtures';

const read = (exif?: Parameters<typeof exifSegment>[0]) =>
  readMetadata(exif ? insertIntoJpeg(fx.plainJpeg(), exifSegment(exif)) : fx.plainJpeg());

it('counts what is listed under "Everything we found"', async () => {
  const full = await read(fx.fullExif);
  const counts = countSecrets([full]);
  expect(counts).toEqual({ where: 1, when: 1, who: 2, device: 2, extra: 1 });
  expect(totalOf(counts)).toBe(buildReport(full).sections.flatMap((s) => s.findings).length);
  expect(countSecrets([full, await read(), full])).toEqual({ where: 2, when: 2, who: 4, device: 4, extra: 2 });
  expect(totalOf(countSecrets([await read()]))).toBe(0);
});

it('doesn’t call damaged data a secret', async () => {
  const plain = await read();
  const damaged = { ...plain, facts: { ...plain.facts, unreadable: true } };
  expect(totalOf(countSecrets([damaged]))).toBe(0);
});

it('writes only counts and categories on the card', async () => {
  const counts = countSecrets([await read(fx.fullExif)]);
  expect(Object.values(counts).every(Number.isInteger)).toBe(true);
  const words = wordsFor({ counts, photos: 1 }, en);
  expect(words.headline.map((l) => l.text)).toEqual(['My photo', 'was hiding', '7 secrets']);
  expect(words.secrets.map((s) => [s.label, s.count])).toEqual([['Where', 1], ['When', 1], ['Who', 2], ['Device', 2], ['Hidden extras', 1]]);
  const none = { where: 0, when: 0, who: 0, device: 1, extra: 0 };
  expect(wordsFor({ counts: none, photos: 5 }, en).headline.map((l) => l.text)).toEqual(['My 5 photos', 'were hiding', '1 secret']);
  expect(wordsFor({ counts: none, photos: 5 }, hinglish).headline.map((l) => l.text)).toEqual(['Meri 5 photos', '1 raaz', 'chhupa rahi thi']);
  for (const text of [en, hinglish]) expect(text.share.headline(4, 1).filter((l) => l.loud)).toHaveLength(1);
});
