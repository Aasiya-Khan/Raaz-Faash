/** The geometry of a sticker being peeled: a flat sheet folded back over itself along a straight line. */
export type Point = [x: number, y: number];

export interface Fold {
  /** What is still stuck down. */
  stuck: Point[];
  /** What has come loose, where it was before it was folded. */
  loose: Point[];
  /** Folds the loose part over, as the six numbers of a CSS matrix(). */
  matrix: [number, number, number, number, number, number];
  /** Which way the lifted corner lies from the fold, as a CSS gradient angle. */
  angle: number;
  /** How far the fold is from the middle of the sheet, in that direction. */
  shift: number;
  /** 0 is stuck down, 1 has come off completely. */
  progress: number;
}

/** Folds a sheet so that the point that was at `from` is now at `to`. */
export function fold(width: number, height: number, from: Point, to: Point): Fold {
  const pulled = Math.hypot(from[0] - to[0], from[1] - to[1]);
  const [nx, ny] = pulled ? [(from[0] - to[0]) / pulled, (from[1] - to[1]) / pulled] : [1, 0];
  // The fold is halfway between the two points, and square to the line that joins them.
  const at = (nx * (from[0] + to[0]) + ny * (from[1] + to[1])) / 2;
  const beyond = ([x, y]: Point) => nx * x + ny * y - at;

  const corners: Point[] = [[0, 0], [width, 0], [width, height], [0, height]];
  const furthest = Math.max(...corners.map((c) => nx * (from[0] - c[0]) + ny * (from[1] - c[1])));
  // Not pulled, or pulled away from the sheet: nothing folds.
  if (!pulled || furthest <= 0) return { stuck: corners, loose: [], matrix: [1, 0, 0, 1, 0, 0], angle: 90, shift: width, progress: 0 };

  const part = (side: 1 | -1) =>
    corners.flatMap((a, i): Point[] => {
      const b = corners[(i + 1) % 4]!;
      const [da, db] = [beyond(a) * side, beyond(b) * side];
      const cut = da / (da - db);
      return [...(da >= 0 ? [a] : []), ...(da * db < 0 ? [[a[0] + (b[0] - a[0]) * cut, a[1] + (b[1] - a[1]) * cut] as Point] : [])];
    });

  return {
    stuck: part(-1),
    loose: part(1),
    matrix: [1 - 2 * nx * nx, -2 * nx * ny, -2 * nx * ny, 1 - 2 * ny * ny, 2 * at * nx, 2 * at * ny],
    angle: (Math.atan2(nx, -ny) * 180) / Math.PI,
    shift: at - (nx * width + ny * height) / 2,
    progress: pulled / (2 * furthest),
  };
}
