import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { en, hinglish, LANGUAGE } from '../src/text';
import { LANGUAGES } from '../src/settings';

type Node = string | ((...args: never[]) => unknown) | Node[] | { [key: string]: Node };

/** What to call each text that takes values with. A new one has to be added here, so none goes untested. */
const SAMPLES: Record<string, unknown[][]> = {
  'titles.photo': [[3, 7]],
  'home.back': [[1], [7]],
  'home.hintDrop': [['AAA']],
  'home.hintTouch': [['AAA']],
  'overview.title': [[0, 1], [0, 7], [1, 1], [1, 7], [3, 7]],
  'overview.checking': [[3, 7]],
  'overview.checkingAll': [[1], [7]],
  'overview.showing': [[1, 7], [3, 7]],
  'overview.item': [[3]],
  'overview.zip': [[7]],
  'undo.removed': [[1], [7]],
  'messages.skipped': [[1], [7]],
  'messages.names': [[['AAA', 'BBB'], 0], [['AAA'], 7]],
  'messages.full': [[1, 200], [7, 200]],
  'together.more': [[3]],
  'together.near': [[3]],
  'together.spread': [[3, '344']],
  'together.serial': [[3]],
  'together.person': [[3]],
  'together.dates': [['AAA', 'BBB']],
  'detail.position': [[3, 7]],
  'detail.stripItem': [[3, 'AAA']],
  'detail.originalAlt': [['AAA']],
  'detail.cleanAlt': [['AAA']],
  'detail.removeNamed': [['AAA']],
  'detail.notFound': [['AAA']],
  'detail.raw': [[7]],
  'story.spot': [['AAA']],
  'story.place': [['AAA']],
  'story.whenThere': [['AAA']],
  'story.when': [['AAA']],
  'story.who': [['AAA']],
  'story.copyright': [['AAA']],
  'story.device': [['AAA']],
  'story.software': [['AAA']],
  'story.sum': [[['AAA', 'BBB']], [['AAA', 'BBB', 'CCC']]],
  'share.headline': [[1, 1], [4, 1], [4, 7], [1234, 7]],
  'findings.serial': [[1], [2]],
  'stickers.serial': [['AAA']],
  'format.number': [[1234]],
  'format.dateAndTime': [['AAA', 'BBB']],
  'format.weekday': [['AAA', 'BBB']],
};

/** Words that Hinglish shares with English. Everything else has to differ. */
const SHARED = new Set([
  'app.name', 'app.home', 'home.hintTouch', 'nav.settings', 'settings.title', 'settings.theme', 'settings.light', 'settings.dark', 'settings.system',
  'settings.themes.sticker', 'settings.themes.filmi', 'settings.themes.casefile', 'settings.languages.en', 'settings.languages.hinglish',
  'overview.filter.high', 'overview.filter.medium', 'overview.filter.low', 'risk.high', 'risk.medium', 'risk.low',
  'overview.item', 'detail.original', 'detail.clean', 'detail.rawGroup', 'detail.rawValue', 'clean.verified', 'clean.stamp.0', 'clean.stamp.1',
  'kinds.device', 'findings.coordinates', 'findings.gps', 'findings.date', 'findings.copyright', 'findings.lens', 'findings.serial',
  'findings.software', 'findings.damaged', 'stickers.serial', 'format.number',
  ...en.format.months.map((_, i) => `format.months.${i}`), ...en.format.weekdays.map((_, i) => `format.weekdays.${i}`),
]);

/** Pairs up everything in both languages, with the texts that take values already filled in. */
function pairs(a: Node, b: Node | undefined, path = ''): [path: string, english: string, other: string, values: string[]][] {
  if (typeof a === 'function') {
    const samples = SAMPLES[path];
    if (!samples) throw new Error(`Add sample values for ${path}`);
    const say = (f: Node | undefined, args: unknown[]) => {
      const said = (f as (...args: unknown[]) => unknown)(...args);
      return Array.isArray(said) ? said.map((line: { text: string }) => line.text).join(' ') : String(said);
    };
    return samples.map((args) => [path, say(a, args), say(b, args), args.flat().map(String)]);
  }
  if (typeof a === 'string') return [[path, a, b as string, []]];
  expect(Object.keys(b ?? {}), path).toEqual(Object.keys(a));
  return Object.entries(a).flatMap(([key, value]) => pairs(value, (b as Record<string, Node>)[key], path ? `${path}.${key}` : key));
}
const ALL = pairs(en as unknown as Node, hinglish as unknown as Node);

describe('translations', () => {
  it('covers every language that can be chosen', () => expect(Object.keys(LANGUAGE)).toEqual([...LANGUAGES]));

  it('has words for everything, in both languages', () => {
    expect(ALL.length).toBeGreaterThan(250);
    for (const [path, ...both] of ALL) {
      for (const words of both.slice(0, 2)) {
        expect(words, path).toBeTypeOf('string');
        expect((words as string).trim(), path).not.toBe('');
        expect(words, path).not.toMatch(/undefined|NaN|\[object|TODO/);
      }
    }
  });

  it('leaves nothing in English by mistake', () => {
    const differ = new Set(ALL.filter(([, a, b]) => a !== b).map(([path]) => path));
    const same = new Set(ALL.map(([path]) => path).filter((path) => !differ.has(path)));
    expect([...same].filter((path) => !SHARED.has(path))).toEqual([]);
    expect([...SHARED].filter((path) => !same.has(path))).toEqual([]); // keeps the list above honest
  });

  it('passes on the same values', () => {
    const plain = (s: string) => s.replace(/[,\u00a0]/g, '');
    for (const [path, a, b, values] of ALL) {
      for (const value of values) expect(plain(b).includes(value), `${path}: ${value} in "${b}"`).toBe(plain(a).includes(value));
    }
  });

  it('is written in Latin letters, with real quotes and no long dashes', () => {
    for (const [path, , b] of ALL) expect(b, path).not.toMatch(/[\u0900-\u097f—–]|"/);
  });

  /** Each promise and warning, with the words that carry it. Both languages have to say all of them. */
  it.each<[string, RegExp, RegExp]>([
    ['app.footer', /in your browser.*never uploaded/, /tumhare browser mein.*kabhi upload nahi/],
    ['add.body', /stay on this device and are never uploaded/, /isi device par rehti hain aur kabhi upload nahi/],
    ['add.bodyTouch', /stay on this device and are never uploaded/, /isi device par rehti hain aur kabhi upload nahi/],
    ['privacy.rule', /no connections, no forms, and nothing from other sites.*only load its own files/, /koi connection nahi, koi form nahi, aur doosri sites se kuch nahi.*sirf apni files load/],
    ['privacy.exception', /one exception.*sends the coordinates to OpenStreetMap, not the photo.*always asks first/, /alag hai.*coordinates OpenStreetMap ko bhejta hai, photo nahi.*hamesha pehle poochhta/],
    ['map.title', /location to OpenStreetMap/, /location OpenStreetMap ko/],
    ['map.body', /OpenStreetMap will receive these coordinates and your IP address, but not your photo/, /OpenStreetMap ko ye coordinates aur tumhara IP address milega, par tumhari photo nahi/],
    ['detail.notAnonymous', /doesn’t make the photo anonymous.*Faces, street signs, uniforms, reflections/, /matlab ye nahi ki photo anonymous ho gayi.*Chehre, street signs, uniform, reflections/],
    ['detail.maybeStripped', /phones remove the location.*original may still have it/, /phones browser mein photo chunte waqt location hata dete.*original mein location ab bhi/],
    ['detail.stillHidden', /no clean copy.*anything hidden in this file is still there/, /clean copy nahi bani.*jo kuch chhupa hai, wo ab bhi wahin hai/],
    ['clean.copied', /re-scanned the copy and found no hidden details.*not recompressed/, /copy ko dobara scan kiya aur koi chhupi detail nahi mili.*dobara compress nahi/],
    ['clean.redrawn', /re-scanned.*no hidden details.*high quality.*Colours may/, /dobara scan.*koi chhupi detail nahi.*high quality.*Colours mein/],
    ['clean.heldBack', /failed the re-scan, so it was held back/, /dobara scan mein pass nahi hui, isliye rok li gayi/],
    ['share.body', /Only counts and categories.*No photo, place, name, number, date or file name/, /sirf ginti aur categories.*Photo, jagah, naam, number, date ya file ka naam nahi/],
  ])('keeps the meaning of %s exact', (path, english, other) => {
    const [, a, b] = ALL.find(([p]) => p === path)!;
    expect(a).toMatch(english);
    expect(b).toMatch(other);
  });
});

it('has no words written straight into a component', () => {
  const folder = new URL('../src/', import.meta.url);
  const files = readdirSync(folder, { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.tsx'));
  expect(files.length).toBeGreaterThan(20);
  for (const file of files) {
    const code = readFileSync(new URL(file, folder), 'utf8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$/gm, '');
    const found = [
      ...[...code.matchAll(/(?:aria-label|alt|title|placeholder)="([^"]*[a-z][^"]*)"/gi)].map((m) => m[1]!),
      ...[...code.matchAll(/>([^<>{}]*[a-z]{2}[^<>{}]*)<\//gi)].map((m) => m[1]!.trim()).filter((words) => !/[;=()]/.test(words)),
    ];
    expect(found, file).toEqual([]);
  }
});
