import { expect, it } from 'vitest';
import { fold, type Point } from '../src/fold';

const area = (points: Point[]) =>
  Math.abs(points.reduce((sum, [x, y], i) => {
    const [nx, ny] = points[(i + 1) % points.length]!;
    return sum + x * ny - nx * y;
  }, 0)) / 2;
const apply = ([a, b, c, d, e, f]: number[], [x, y]: Point) => [a! * x + c! * y + e!, b! * x + d! * y + f!];

it('splits a sticker in two and puts the lifted corner under the finger', () => {
  const f = fold(200, 50, [200, 50], [140, 20]);
  expect(area(f.stuck) + area(f.loose)).toBeCloseTo(200 * 50);
  expect(area(f.loose)).toBeGreaterThan(0);
  const [x, y] = apply(f.matrix, [200, 50]);
  expect(x).toBeCloseTo(140);
  expect(y).toBeCloseTo(20);
  expect(f.progress).toBeGreaterThan(0);
  expect(f.progress).toBeLessThan(1);
});

it('goes from stuck down to fully off, from any corner', () => {
  const corners: Point[] = [[0, 0], [200, 0], [200, 50], [0, 50]];
  for (const corner of corners) {
    expect(fold(200, 50, corner, corner)).toMatchObject({ progress: 0 });
    expect(area(fold(200, 50, corner, corner).stuck)).toBeCloseTo(200 * 50);
    const far: Point = [corner[0] ? -900 : 1100, corner[1] ? -400 : 450];
    const f = fold(200, 50, corner, far);
    expect(f.progress).toBeGreaterThan(1);
    expect(area(f.stuck)).toBeCloseTo(0);
    expect(area(f.loose)).toBeCloseTo(200 * 50);
  }
});

it('stays put when it is pulled outwards', () => {
  const f = fold(200, 50, [200, 50], [260, 70]);
  expect(area(f.stuck)).toBeCloseTo(200 * 50);
  expect(f).toMatchObject({ loose: [], progress: 0 });
});
