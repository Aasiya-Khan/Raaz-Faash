/** What the three card designs share. */
export const WIDTH = 1080;
export const HEIGHT = 1350;

export type Brush = CanvasRenderingContext2D;

/** All that a design gets to work with: words that are the same for everyone, and numbers. */
export interface Words {
  headline: { text: string; loud?: true }[];
  /** One for each kind of secret that was found. */
  secrets: { label: string; count: number; colour: string }[];
  tagline: string;
  name: string;
  /** One of the look's own colours, such as --field. */
  colour: (token: string) => string;
}

/** Makes the point x, y the middle of what is drawn next, and tilts it. */
export function pin(ctx: Brush, x: number, y: number, degrees: number, draw: () => void) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((degrees * Math.PI) / 180);
  draw();
  ctx.restore();
}

/** Lasts for one drawing, and doesn't tilt with it. */
export function shadow(ctx: Brush, colour: string, y: number, blur = 0) {
  ctx.shadowColor = colour;
  ctx.shadowOffsetY = y;
  ctx.shadowBlur = blur;
}

/** The same rolls every time, so the same numbers always make the same card. */
export function dice(seed: number) {
  let last = seed;
  return () => (last = (last * 48271) % 2147483647) / 2147483647;
}

/** A piece of paper, torn along the top and bottom, with its middle at 0, 0. */
export function torn(width: number, height: number, seed: number, rough = 14): Path2D {
  const roll = dice(seed);
  const path = new Path2D();
  const steps = Math.round(width / 15);
  const x = (i: number) => (i / steps - 0.5) * width;
  for (let i = 0; i <= steps; i++) path.lineTo(x(i), -height / 2 + roll() * rough);
  for (let i = steps; i >= 0; i--) path.lineTo(x(i), height / 2 - roll() * rough);
  path.closePath();
  return path;
}

/** The size at which a line fills the width, up to a limit. */
export function sizeToFit(ctx: Brush, text: string, font: (size: number) => string, width: number, most: number): number {
  ctx.font = font(100);
  return Math.min(most, (100 * width) / ctx.measureText(text).width);
}

/** Splits a sentence into lines of about the same length, if it is wider than the space for it. */
export function wrap(ctx: Brush, text: string, width: number): string[] {
  if (ctx.measureText(text).width <= width) return [text];
  const words = text.split(' ');
  const halves = words.slice(1).map((_, i) => [words.slice(0, i + 1).join(' '), words.slice(i + 1).join(' ')]);
  const longest = (lines: string[]) => Math.max(...lines.map((line) => ctx.measureText(line).width));
  return halves.reduce((best, lines) => (longest(lines) < longest(best) ? lines : best), halves[0] ?? [text]);
}

/** Writes lines around the height y, one below the other. */
export function writeLines(ctx: Brush, lines: string[], x: number, y: number, lineHeight: number, width?: number) {
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => ctx.fillText(line, x, y + (i - (lines.length - 1) / 2) * lineHeight, width));
}

/** Shares things out over centred rows, and says where the middle of each one goes. */
export function rows<T extends { width: number }>(items: T[], width: number, gap: number, rowHeight: number) {
  const filled: T[][] = [[]];
  const length = (row: T[]) => row.reduce((sum, item) => sum + item.width + gap, -gap);
  for (const item of items) {
    const row = filled.at(-1)!;
    if (row.length && length([...row, item]) > width) filled.push([item]);
    else row.push(item);
  }
  return filled.flatMap((row, r) => {
    let x = -length(row) / 2;
    return row.map((item) => {
      const middle = x + item.width / 2;
      x += item.width + gap;
      return { ...item, x: middle, y: (r - (filled.length - 1) / 2) * rowHeight };
    });
  });
}

/** The back of a photo. The card says a photo had secrets, so the photo itself lies face down. */
export function faceDown(ctx: Brush, width: number, height: number, { paper, print, name }: { paper: string; print: string; name: string }) {
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(-width / 2, -height / 2, width, height, 14);
  ctx.fillStyle = paper;
  ctx.fill();
  ctx.shadowColor = 'transparent';
  ctx.clip();
  ctx.rotate(-0.42);
  ctx.fillStyle = print;
  ctx.textAlign = 'center';
  for (let row = -9; row <= 9; row++) {
    for (let column = -4; column <= 4; column++) ctx.fillText(name, column * 300 + (row % 2) * 150, row * 84);
  }
  ctx.restore();
}
