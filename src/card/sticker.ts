import { faceDown, HEIGHT, pin, rows, shadow, torn, WIDTH, wrap, writeLines, type Brush, type Words } from './brush';

const LOUD = '"Anybody Variable", "Arial Black", sans-serif';
const PLAIN = '"Instrument Sans Variable", system-ui, sans-serif';
const INK = '#1f1680';
const STRETCH = [
  'ultra-condensed', 'extra-condensed', 'condensed', 'semi-condensed', 'normal', 'semi-expanded', 'expanded', 'extra-expanded',
];

export const fonts = [`850 100px ${LOUD}`, `650 100px ${PLAIN}`];

/** Stretches the letters until the line is about as wide as asked. Size does the rest. */
function stretchToFit(ctx: Brush, text: string, width: number, size: number) {
  const tries = STRETCH.map((stretch) => {
    const font = (s: number) => `${stretch} 850 ${s}px ${LOUD}`;
    ctx.font = font(size);
    return { font, width: ctx.measureText(text).width };
  });
  const off = (t: { width: number }) => Math.abs(t.width - width);
  const best = tries.reduce((a, b) => (off(b) < off(a) ? b : a));
  const fitted = Math.min(size * 1.25, (size * width) / best.width);
  return { text, size: fitted, font: best.font(fitted) };
}

/** Cut out with one corner coming loose, like the ones in the app. */
function label(ctx: Brush, { text, count, colour, width }: { text: string; count: number; colour: string; width: number }) {
  const [w, h, lift] = [width, 104, 34];
  const shape = new Path2D();
  shape.moveTo(-w / 2 + 16, -h / 2);
  shape.arcTo(w / 2, -h / 2, w / 2, h / 2, 16);
  shape.lineTo(w / 2, h / 2 - lift);
  shape.lineTo(w / 2 - lift, h / 2);
  shape.arcTo(-w / 2, h / 2, -w / 2, -h / 2, 16);
  shape.arcTo(-w / 2, -h / 2, w / 2, -h / 2, 16);
  shape.closePath();
  ctx.save();
  shadow(ctx, 'rgb(31 22 128 / 0.35)', 5, 4);
  ctx.lineWidth = 14;
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#fff';
  ctx.stroke(shape);
  ctx.restore();
  ctx.fillStyle = colour;
  ctx.fill(shape);

  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.font = `650 54px ${PLAIN}`;
  ctx.fillText(text, -w / 2 + 32, 3);
  ctx.textAlign = 'right';
  ctx.font = `850 62px ${LOUD}`;
  ctx.fillText(String(count), w / 2 - 38, 3);

  // The loose corner, folded back to show the underside.
  const fold = ctx.createLinearGradient(w / 2 - 6, h / 2 - 6, w / 2 - lift, h / 2 - lift);
  fold.addColorStop(0.2, '#a79fce');
  fold.addColorStop(0.45, '#efecfb');
  fold.addColorStop(1, '#ffffff');
  ctx.save();
  shadow(ctx, 'rgb(31 22 128 / 0.45)', -2, 7);
  ctx.fillStyle = fold;
  ctx.beginPath();
  ctx.moveTo(w / 2 + 7, h / 2 - lift - 3);
  ctx.quadraticCurveTo(w / 2 - lift + 2, h / 2 - lift - 4, w / 2 - lift - 1, h / 2 - lift - 1);
  ctx.quadraticCurveTo(w / 2 - lift - 4, h / 2 - lift + 2, w / 2 - lift - 3, h / 2 + 7);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

/** Loud lettering over torn paper, and a photo lying face down with its secrets stuck on the back. */
export function draw(ctx: Brush, { headline, secrets, tagline, name, colour }: Words) {
  ctx.fillStyle = colour('field');
  ctx.fillRect(0, 0, WIDTH, HEIGHT);

  const lines = headline.map((line) => ({ ...line, ...stretchToFit(ctx, line.text, 930, 212) }));
  const gap = 0.94;
  const tall = lines.reduce((sum, l) => sum + l.size * gap, 0);
  let y = 62 + Math.max(0, 590 - tall) / 2;
  const placed = lines.map((line) => {
    const top = y;
    y += line.size * gap;
    return { ...line, middle: top + line.size * 0.5, baseline: top + line.size * 0.8 };
  });

  pin(ctx, WIDTH / 2, 912, 2.5, () => {
    shadow(ctx, 'rgb(31 22 128 / 0.35)', 8, 4);
    ctx.font = `650 40px ${PLAIN}`;
    faceDown(ctx, 850, 440, { paper: '#ffffff', print: '#e6e0fa', name });
  });

  const loud = placed.find((l) => l.loud)!;
  for (const [turn, height, paper, seed, down] of [[2.6, 232, colour('pink'), 7, 0], [-1.6, 212, colour('lemon'), 21, 4]] as const) {
    pin(ctx, WIDTH / 2, loud.middle + down, turn, () => {
      ctx.fillStyle = '#ffffff';
      ctx.fill(torn(1200, height, seed));
      ctx.fillStyle = paper;
      ctx.fill(torn(1200, height - 14, seed + 1));
    });
  }

  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#ffffff';
  for (const { text, font, size, baseline } of placed) {
    ctx.save();
    shadow(ctx, 'rgb(31 22 128 / 0.35)', 8);
    ctx.font = font;
    ctx.lineWidth = size * 0.15;
    ctx.strokeText(text, WIDTH / 2, baseline);
    ctx.restore();
  }
  ctx.fillStyle = INK;
  for (const { text, font, baseline } of placed) {
    ctx.font = font;
    ctx.fillText(text, WIDTH / 2, baseline);
  }

  const labels = secrets.map(({ label: text, count, colour: fill }) => {
    ctx.font = `650 54px ${PLAIN}`;
    const words = ctx.measureText(text).width;
    ctx.font = `850 62px ${LOUD}`;
    return { text, count, colour: fill, width: words + ctx.measureText(String(count)).width + 32 + 38 + 26 };
  });
  rows(labels, 880, 30, 142).forEach((item, i) => {
    pin(ctx, WIDTH / 2 + item.x, 930 + item.y, i % 2 ? 2.5 : -3, () => label(ctx, item));
  });

  pin(ctx, 226, 1244, -3, () => {
    ctx.font = `800 52px ${LOUD}`;
    const width = ctx.measureText(name).width + 52;
    shadow(ctx, 'rgb(31 22 128 / 0.35)', 5, 2);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-width / 2 - 8, -50, width + 16, 100, [20, 20, 42, 20]);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = colour('lemon');
    ctx.beginPath();
    ctx.roundRect(-width / 2, -42, width, 84, [14, 14, 34, 14]);
    ctx.fill();
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(name, 0, 4);
  });
  ctx.fillStyle = colour('ink');
  ctx.textAlign = 'right';
  ctx.font = `650 46px ${PLAIN}`;
  writeLines(ctx, wrap(ctx, tagline, 560), WIDTH - 74, 1246, 56);
}
