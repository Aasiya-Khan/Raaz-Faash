import { CONFIDENTIAL } from '../art/lettering';
import { dice, HEIGHT, pin, shadow, sizeToFit, WIDTH, wrap, writeLines, type Brush, type Words } from './brush';

const STENCIL = '"Stardos Stencil", "Stencil", Georgia, serif';
const TYPED = '"Special Elite", "Courier New", monospace';
const stencil = (size: number) => `700 ${size}px ${STENCIL}`;

export const fonts = [`700 100px ${STENCIL}`, `400 100px ${TYPED}`];

/** Flecks, which make a flat colour look like card or felt. */
function flecks(ctx: Brush, x: number, y: number, width: number, height: number, seed: number, colours: string[], many: number) {
  const roll = dice(seed);
  for (let i = 0; i < many; i++) {
    ctx.fillStyle = colours[i % colours.length]!;
    ctx.fillRect(Math.round(x + roll() * width), Math.round(y + roll() * height), 2, 2);
  }
}

function clip(ctx: Brush) {
  const wire = new Path2D('M31 24v44a11 11 0 0 1-22 0V20a8 8 0 0 1 16 0v42a4 4 0 0 1-8 0V28');
  ctx.lineCap = 'round';
  ctx.save();
  ctx.translate(2, 3);
  ctx.strokeStyle = 'rgb(0 0 0 / 0.25)';
  ctx.lineWidth = 5;
  ctx.stroke(wire);
  ctx.restore();
  ctx.strokeStyle = '#8b949c';
  ctx.lineWidth = 5;
  ctx.stroke(wire);
  ctx.strokeStyle = '#dfe5e9';
  ctx.lineWidth = 1.6;
  ctx.stroke(new Path2D('M30.3 24v44M9 64V20a8 8 0 0 1 9-7.5'));
}

/** A typed report with the details blacked out. The bars follow the counts, never the length of what was there. */
export function draw(ctx: Brush, { headline, secrets, tagline, name, colour }: Words) {
  ctx.fillStyle = colour('field');
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  flecks(ctx, 0, 0, WIDTH, HEIGHT, 5, ['rgb(255 255 255 / 0.07)', 'rgb(0 0 0 / 0.14)'], 9000);

  // The folder, with the name on its tab.
  ctx.save();
  shadow(ctx, 'rgb(0 0 0 / 0.5)', 12, 26);
  ctx.fillStyle = colour('folder');
  ctx.beginPath();
  ctx.moveTo(44, 1306);
  ctx.lineTo(44, 62);
  ctx.arcTo(44, 42, 64, 42, 20);
  ctx.lineTo(404, 42);
  ctx.arcTo(424, 42, 430, 62, 20);
  ctx.lineTo(446, 122);
  ctx.lineTo(1016, 122);
  ctx.arcTo(1036, 122, 1036, 142, 20);
  ctx.lineTo(1036, 1306);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  flecks(ctx, 48, 126, 984, 1176, 11, ['rgb(90 50 0 / 0.16)', 'rgb(255 255 255 / 0.2)'], 7000);
  ctx.fillStyle = colour('ink');
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = stencil(60);
  ctx.fillText(name, 74, 106, 330);

  pin(ctx, WIDTH / 2, 714, -0.9, () => {
    const [left, top, right, bottom] = [-450, -556, 450, 540];
    ctx.save();
    shadow(ctx, 'rgb(0 0 0 / 0.4)', 8, 16);
    ctx.fillStyle = colour('sheet');
    ctx.fillRect(left, top, right - left, bottom - top);
    ctx.restore();
    ctx.fillStyle = colour('margin');
    ctx.fillRect(left + 64, top, 3, bottom - top);

    const start = left + 104;
    const room = right - start - 54;
    ctx.fillStyle = colour('ink');
    let y = top + 64;
    for (const { text, loud } of headline) {
      const size = sizeToFit(ctx, text, stencil, room, loud ? 190 : 132);
      ctx.font = stencil(size);
      y += size * 0.8;
      ctx.fillText(text, start - size * 0.03, y);
      y += size * 0.12 + (loud ? 14 : 4);
    }

    // One row for each kind: what it was about, and bars where the details were.
    const roll = dice(3);
    const first = y + 84;
    const step = Math.min(98, (bottom - 190 - first) / Math.max(1, secrets.length - 1));
    secrets.forEach(({ label, count }, i) => {
      const line = first + i * step;
      ctx.fillStyle = colour('ink');
      ctx.font = `400 47px ${TYPED}`;
      ctx.textAlign = 'left';
      ctx.fillText(label, start, line, 330);
      ctx.textAlign = 'right';
      ctx.fillText(String(count), right - 54, line);
      ctx.fillStyle = colour('rule');
      ctx.fillRect(start, line + 24, right - 54 - start, 2);
      const bars = Math.min(count, 3);
      const [from, to] = [start + 352, right - 54 - 76];
      const width = (to - from - (bars - 1) * 14) / bars;
      for (let b = 0; b < bars; b++) {
        pin(ctx, from + b * (width + 14) + width / 2, line - 14, roll() * 2 - 1, () => {
          ctx.save();
          shadow(ctx, 'rgb(0 0 0 / 0.45)', 2, 5);
          ctx.fillStyle = colour('label');
          ctx.fillRect(-width / 2, -31, width, 62);
          ctx.restore();
          ctx.fillStyle = colour('bar');
          ctx.fillRect(-width / 2 + 9, -21, width - 18, 42);
        });
      }
    });

    // Rubber stamp, pressed a little unevenly.
    pin(ctx, right - 218, bottom - 84, -8, () => {
      ctx.globalAlpha = 0.86;
      ctx.scale(1.12, 1.12);
      ctx.translate(-128, 46);
      ctx.strokeStyle = ctx.fillStyle = colour('stamp');
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.roundRect(-16, -102, 288, 114, 5);
      ctx.stroke();
      ctx.lineWidth = 2;
      ctx.strokeRect(-8, -94, 272, 98);
      ctx.translate(14, -8);
      ctx.scale(0.9, 0.9);
      ctx.fill(new Path2D(CONFIDENTIAL));
    });
  });
  pin(ctx, 884, 170, 8, () => {
    ctx.scale(1.55, 1.55);
    ctx.translate(-20, -46);
    clip(ctx);
  });

  // A note left on top.
  pin(ctx, 318, 1226, -2.5, () => {
    ctx.save();
    shadow(ctx, 'rgb(0 0 0 / 0.45)', 7, 12);
    ctx.fillStyle = '#ffec9c';
    ctx.fillRect(-224, -74, 448, 158);
    ctx.restore();
    ctx.fillStyle = '#22252d';
    ctx.textAlign = 'center';
    ctx.font = `400 42px ${TYPED}`;
    writeLines(ctx, wrap(ctx, tagline, 400), 0, 10, 52, 410);
  });
}
