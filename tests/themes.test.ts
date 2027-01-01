import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { THEMES } from '../src/settings';

type Colours = Record<string, string>;
const css = Object.fromEntries(THEMES.map((t) => [t, readFileSync(new URL(`../src/styles/${t}.css`, import.meta.url), 'utf8')]));

/** The colours a theme sets on the page, for one mode. */
function page(theme: string, mode: 'light' | 'dark'): Colours {
  const block = (selector: string) => css[theme]!.split(`${selector} {`)[1]?.split('}')[0] ?? '';
  const read = (text: string) => Object.fromEntries([...text.matchAll(/--([\w-]+): (#[0-9a-f]{6});/g)].map((m) => [m[1]!, m[2]!]));
  return {
    ...read(block(`:root[data-theme='${theme}']`)),
    ...(mode === 'dark' && read(block(`:root[data-theme='${theme}'][data-mode='dark']`))),
  };
}
/** The values of --risk or --kind. The dark ones, if there are any, are in their own block. */
function marks(theme: string, name: 'risk' | 'kind', mode: 'light' | 'dark'): Colours[] {
  const [light, dark = ''] = css[theme]!.split(/&\[data-mode='dark'\] \{/);
  const read = (text: string) =>
    [...text.matchAll(new RegExp(`\\{ --${name}: (#[0-9a-f]{6});(?: --${name}-ink: (#[0-9a-f]{6});)? \\}`, 'g'))].map((m) => ({ fill: m[1]!, ink: m[2]! }));
  const inDark = read(dark.split('\n  }')[0]!);
  return mode === 'dark' && inDark.length ? inDark : read(light!);
}

function contrast(a: string, b: string): number {
  const light = (hex: string) => {
    const [r, g, bl] = [1, 3, 5].map((i) => {
      const c = parseInt(hex.slice(i, i + 2), 16) / 255;
      return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    }) as [number, number, number];
    return 0.2126 * r + 0.7152 * g + 0.0722 * bl + 0.05;
  };
  return Math.max(light(a), light(b)) / Math.min(light(a), light(b));
}

const AA = 4.5;
const AA_LARGE = 3;

describe.each(THEMES.flatMap((t) => [[t, 'light'], [t, 'dark']] as const))('%s in %s', (theme, mode) => {
  const c = page(theme, mode);
  const check = (text: string, behind: string, least = AA) =>
    expect(contrast(text, behind), `${text} on ${behind}`).toBeGreaterThanOrEqual(least);

  it('has readable words on everything they sit on', () => {
    const surfaces = theme === 'casefile' ? [c.folder!, c.sheet!] : [c.field!, c.sheet!];
    for (const surface of surfaces) {
      check(c.ink!, surface);
      check(c.soft!, surface);
    }
    if (theme === 'sticker') for (const paper of [c.lemon!, c.pink!]) check(c['bright-ink']!, paper);
    if (theme === 'filmi') for (const surface of surfaces) check(c.loud!, surface, AA_LARGE);
    if (theme === 'casefile') check(c['desk-ink']!, c.field!);
  });

  it('has readable risk levels and stickers', () => {
    const risks = marks(theme, 'risk', mode);
    expect(risks).toHaveLength(5);
    for (const { fill, ink } of risks) check(ink ?? (theme === 'casefile' ? c.sheet! : c['bright-ink']!), fill!);
    if (theme === 'casefile') return check('#1d1f26', c.label!);
    const kinds = marks(theme, 'kind', mode);
    expect(kinds).toHaveLength(5);
    for (const { fill } of kinds) check(theme === 'filmi' ? c['ticket-ink']! : '#1f1680', fill!);
  });
});
