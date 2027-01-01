import { stripMetadata } from '../lib/formats';
import type { SecretKind } from '../lib/report';
import { totalOf, type SecretCounts } from '../lib/secrets';
import { verifyClean } from '../lib/verify';
import type { Theme } from '../settings';
import type { Text } from '../text';
import { HEIGHT, WIDTH, type Words } from './brush';
import * as casefile from './casefile';
import * as filmi from './filmi';
import * as sticker from './sticker';

/** Everything a card is made from. Nothing about a photo fits in here, so nothing can end up on the card. */
export interface CardInput {
  counts: SecretCounts;
  photos: number;
}

const LOOKS = { sticker, filmi, casefile } satisfies Record<Theme, unknown>;
const KINDS: SecretKind[] = ['where', 'when', 'who', 'device', 'extra'];

/** The words on the card. They also describe it to people who can't see it. */
export const wordsFor = ({ counts, photos }: CardInput, text: Text) => ({
  headline: text.share.headline(totalOf(counts), photos),
  secrets: KINDS.filter((kind) => counts[kind] > 0).map((kind) => ({ kind, label: text.kinds[kind], count: counts[kind] })),
  tagline: text.share.tagline,
  name: text.app.name,
});

/** Reads the look's colours from the page, so the card always matches what is on screen. */
function colours() {
  const swatch = document.createElement('i');
  const read = (token: string) => getComputedStyle(swatch).getPropertyValue(`--${token}`).trim();
  const used = <T>(get: () => T) => {
    document.body.append(swatch);
    try {
      return get();
    } finally {
      swatch.remove();
    }
  };
  return {
    colour: (token: string) => used(() => read(token)),
    ofKind: (kind: SecretKind) => used(() => ((swatch.dataset.kind = kind), read('kind'))),
  };
}

/** Draws the card, then treats it like any photo: cleaned, re-scanned, and only handed over if nothing is hidden in it. */
export async function makeCard(input: CardInput, theme: Theme, text: Text): Promise<Blob | 'heldBack'> {
  const look = LOOKS[theme];
  const { colour, ofKind } = colours();
  const plain = wordsFor(input, text);
  const words: Words = { ...plain, secrets: plain.secrets.map((s) => ({ ...s, colour: ofKind(s.kind) })), colour };

  // Without a connection a font may be missing. The card then uses the next best one.
  // There is no space in the sample: fonts for other scripts claim it too, and would be fetched for nothing.
  await Promise.allSettled(look.fonts.map((font) => document.fonts.load(font, 'Raaz0123456789')));

  const canvas = document.createElement('canvas');
  [canvas.width, canvas.height] = [WIDTH, HEIGHT];
  // Drawn without the graphics chip, whose rounding differs a little each time. The same numbers should make the same file.
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('No canvas');
  look.draw(ctx, words);
  const drawn = await new Promise<Blob | null>((done) => canvas.toBlob(done, 'image/png'));
  canvas.width = canvas.height = 0; // frees memory promptly on iOS
  if (!drawn) throw new Error('No picture');

  const bytes = stripMetadata(new Uint8Array(await drawn.arrayBuffer()), 'png');
  return (await verifyClean(bytes)).clean ? new Blob([bytes], { type: 'image/png' }) : 'heldBack';
}
