import { EYES, FACE, FINGERS, HEAD, LASHES, SKIN, type Shape } from '../art/figure';
import { TITLE } from '../art/lettering';
import { faceDown, HEIGHT, pin, rows, shadow, sizeToFit, WIDTH, wrap, writeLines, type Brush, type Words } from './brush';

const PAINTED = '"Ranga", "Brush Script MT", cursive';
const TICKET = '"Khand", "Arial Narrow", sans-serif';
const MAROON = '#3b0a14';
const CREAM = '#fff0cd';
const painted = (size: number) => `700 ${size}px ${PAINTED}`;

export const fonts = [`700 100px ${PAINTED}`, `600 100px ${TICKET}`];

function paint(ctx: Brush, shapes: Shape[]) {
  ctx.lineCap = 'round';
  for (const { d, fill, line } of shapes) {
    const path = new Path2D(d);
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill(path);
    }
    if (line) {
      [ctx.strokeStyle, ctx.lineWidth] = line;
      ctx.stroke(path);
    }
  }
}

function hand(ctx: Brush, side: 'left' | 'right') {
  if (side === 'right') ctx.scale(-1, 1);
  ctx.translate(-61, -6);
  for (const { x, y, w, h, turn } of FINGERS) {
    pin(ctx, x + w / 2, 40, turn, () => {
      ctx.fillStyle = SKIN[side].finger;
      ctx.beginPath();
      ctx.roundRect(-w / 2, y - 40, w, h, w / 2);
      ctx.fill();
      ctx.fillStyle = SKIN[side].nail;
      ctx.beginPath();
      ctx.roundRect(-w * 0.28, y + h - 61, w * 0.56, 18, w * 0.27);
      ctx.fill();
    });
  }
}

/** Letters with a thick side, as painted on a hoarding. */
function standOut(ctx: Brush, text: string, depth: number, side: string, edge: string, face: string) {
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ctx.fillStyle = side;
  ctx.lineWidth = depth * 0.9;
  for (let n = depth; n > 0; n -= 2) {
    ctx.strokeText(text, n * 0.9, n);
    ctx.fillText(text, n * 0.9, n);
  }
  ctx.strokeStyle = edge;
  ctx.strokeText(text, 0, 0);
  ctx.fillStyle = face;
  ctx.fillText(text, 0, 0);
}

/** राज़ फ़ाश, built up in the same layers as the title in the app. It is 500 wide before scaling. */
function title(ctx: Brush, colour: Words['colour']) {
  const letters = new Path2D(TITLE);
  ctx.lineJoin = 'round';
  ctx.lineWidth = 7;
  ctx.fillStyle = ctx.strokeStyle = colour('title-depth');
  for (let n = 9; n > 0; n--) {
    ctx.save();
    ctx.translate(n * 1.1, n * 1.3);
    ctx.fill(letters);
    ctx.stroke(letters);
    ctx.restore();
  }
  ctx.strokeStyle = colour('title-edge');
  ctx.stroke(letters);
  const light = ctx.createLinearGradient(0, -76, 0, 22);
  light.addColorStop(0.1, colour('title-top'));
  light.addColorStop(0.55, colour('title-middle'));
  light.addColorStop(1, colour('title-bottom'));
  ctx.fillStyle = light;
  ctx.fill(letters);
}

function ticket(ctx: Brush, { text, count, colour, width }: { text: string; count: number; colour: string; width: number }) {
  const [w, h, bite] = [width, 98, 15];
  ctx.save();
  shadow(ctx, 'rgb(59 10 20 / 0.6)', 6);
  ctx.fillStyle = colour;
  ctx.beginPath();
  ctx.moveTo(-w / 2, -h / 2);
  ctx.lineTo(w / 2, -h / 2);
  ctx.arc(w / 2, 0, bite, -Math.PI / 2, Math.PI / 2, true);
  ctx.lineTo(w / 2, h / 2);
  ctx.lineTo(-w / 2, h / 2);
  ctx.arc(-w / 2, 0, bite, Math.PI / 2, -Math.PI / 2, true);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = MAROON;
  const stub = w / 2 - 92;
  for (let y = -h / 2 + 11; y < h / 2 - 4; y += 13) {
    ctx.beginPath();
    ctx.arc(stub, y, 2.6, 0, 7);
    ctx.fill();
  }
  ctx.textBaseline = 'middle';
  ctx.font = `600 62px ${TICKET}`;
  ctx.textAlign = 'left';
  ctx.fillText(text, -w / 2 + 34, 6);
  ctx.textAlign = 'center';
  ctx.font = `600 70px ${TICKET}`;
  ctx.fillText(String(count), stub + 42, 6, 62);
}

/** A thriller poster: the one who knows, holding a photo that is face down, with a ticket for every kind of secret. */
export function draw(ctx: Brush, { headline, secrets, tagline, name, colour }: Words) {
  ctx.fillStyle = colour('field');
  ctx.fillRect(0, 0, WIDTH, HEIGHT);
  ctx.fillStyle = colour('ray');
  const rays = [3, 27, 52, 76, 100, 125, 149, 174, 199, 224, 247, 271, 297, 321, 345];
  rays.forEach((degrees, i) => {
    const [from, to] = [degrees, degrees + 9 + (i % 3) * 2].map((d) => (d * Math.PI) / 180) as [number, number];
    ctx.beginPath();
    ctx.moveTo(WIDTH / 2, 660);
    ctx.arc(WIDTH / 2, 660, 1200, from, to);
    ctx.fill();
  });

  // Printer's dots, growing until they close up.
  ctx.fillStyle = MAROON;
  for (let row = 0; row < 26; row++) {
    for (let x = row % 2 ? 0 : 14; x <= WIDTH + 14; x += 28) {
      ctx.beginPath();
      ctx.arc(x, 860 + row * 14, 0.6 + row * 0.62, 0, 7);
      ctx.fill();
    }
  }
  ctx.fillRect(0, 1206, WIDTH, HEIGHT);

  // Quiet lines next to each other share a row.
  const lines = headline.reduce<Words['headline']>((all, line) => {
    const last = all.at(-1);
    return last && !last.loud && !line.loud ? [...all.slice(0, -1), { text: `${last.text} ${line.text}` }] : [...all, line];
  }, []);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const [quietly, loudly] = lines.length > 2 ? [106, 250] : [128, 300];
  let y = 40;
  for (const { text, loud } of lines) {
    const size = sizeToFit(ctx, text, painted, 960, loud ? loudly : quietly);
    ctx.font = painted(size);
    y += size * (loud ? 0.74 : 0.86);
    pin(ctx, WIDTH / 2, y, loud ? -2 : 0, () => {
      if (loud) standOut(ctx, text, 18, colour('title-depth'), colour('title-edge'), colour('loud'));
      else {
        ctx.fillStyle = colour('ink');
        ctx.fillText(text, 0, 0);
      }
    });
    if (loud) y += 46;
  }
  if (!lines.at(-1)?.loud) y += 34;

  const edge = 800;
  const scale = Math.min(1.25, (edge - y + 20) / HEAD.height);
  ctx.save();
  ctx.translate(WIDTH / 2 - (HEAD.x + HEAD.width / 2) * scale, edge + 6 - (HEAD.y + HEAD.height) * scale);
  ctx.scale(scale, scale);
  paint(ctx, FACE);
  paint(ctx, EYES);
  paint(ctx, LASHES);
  ctx.restore();

  pin(ctx, WIDTH / 2, edge + 130, -1, () => {
    ctx.fillStyle = MAROON;
    ctx.beginPath();
    ctx.roundRect(-416, -136, 832, 272, 17);
    ctx.fill();
    ctx.font = `600 44px ${TICKET}`;
    faceDown(ctx, 820, 260, { paper: CREAM, print: '#ecd29c', name });
  });
  for (const side of ['left', 'right'] as const) {
    pin(ctx, WIDTH / 2 + (side === 'left' ? -300 : 300), edge - 8, -1, () => {
      ctx.scale(1.25, 1.25);
      hand(ctx, side);
    });
  }

  const tickets = secrets.map(({ label: text, count, colour: fill }) => {
    ctx.font = `600 62px ${TICKET}`;
    return { text, count, colour: fill, width: ctx.measureText(text).width + 34 + 30 + 92 };
  });
  rows(tickets, 940, 22, 116).forEach((item, i) => {
    pin(ctx, WIDTH / 2 + item.x, edge + 178 + item.y, i % 2 ? -2 : 1.8, () => ticket(ctx, item));
  });

  ctx.save();
  ctx.translate(66, 1288);
  ctx.scale(0.92, 0.92);
  title(ctx, colour);
  ctx.restore();
  ctx.fillStyle = CREAM;
  ctx.textAlign = 'right';
  ctx.font = `600 54px ${TICKET}`;
  writeLines(ctx, wrap(ctx, tagline, 450), WIDTH - 66, 1266, 56);
}
