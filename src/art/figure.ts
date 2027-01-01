/** Filmi's figure, who peeks over the top of a photo. Drawn for this app, and nobody in particular.
    Kept as plain shapes, so that the page and the share card can both paint it. */

export interface Shape {
  d: string;
  fill?: string;
  /** Painted as a line instead: its colour and width. */
  line?: [colour: string, width: number];
}

const dot = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const both = (fill: string, r: number, [lx, ly]: [number, number], [rx, ry]: [number, number]): Shape => ({
  fill, d: dot(lx, ly, r) + dot(rx, ry, r),
});

/** Where the head sits in its own drawing. */
export const HEAD = { x: 100, y: 20, width: 400, height: 310 };

export const FACE: Shape[] = [
  { fill: '#2b0a18', d: 'M118 330C96 168 158 30 306 24c150-6 214 128 190 306z' },
  { fill: '#2b0a18', d: 'M118 330c-30-34-26-92 2-130l40 130zM496 330c30-36 24-96-4-132l-38 132z' },
  { fill: '#f09a4e', d: 'M172 330c-16-132 24-226 134-228 112-2 152 92 136 228z' },
  { fill: '#1d7a78', d: 'M172 330c-16-132 24-226 134-228-26 34-34 78-30 116 2 22-10 40-8 66 1 18 6 32 8 46z' },
  { fill: '#ffc46b', d: 'M404 330c18-60 22-112 4-156 30 40 42 96 34 156z' },
  { fill: '#0f4f55', d: 'M172 330c-10-84 2-146 34-186-16 52-16 120-6 186z' },
  { fill: '#d9742f', d: 'M300 224c10 30 10 66 2 106h22c-2-42-6-78-22-106z' },
  { fill: '#fff3d6', d: 'M196 262c18-32 66-36 88-2-24 22-64 24-88 2zM334 260c20-34 70-32 90 0-22 24-66 24-90 0z' },
];

export const EYES: Shape[] = [
  both('#3a1408', 17, [226, 255], [364, 254]),
  both('#0d0508', 9, [225, 255], [363, 254]),
  both('#ffffff', 4.5, [231, 248], [369, 247]),
];

export const LASHES: Shape[] = [
  { fill: '#2b0a18', d: 'M188 268c16-48 78-56 102-8-26-24-68-26-102 8zM328 262c20-50 84-46 104 4-32-28-72-28-104-4z' },
  { fill: '#2b0a18', d: 'M196 264c24 20 62 20 88-3-18 30-68 32-88 3zM334 262c24 20 64 20 90-2-18 30-72 32-90 2z' },
  { fill: '#2b0a18', d: 'M182 222c18-34 62-46 104-18-40-12-74-8-104 18zM332 200c36-36 84-32 106 10-32-22-70-26-106-10z' },
  { fill: '#2b0a18', d: 'M150 250c0-110 70-178 172-168 60 6 104 44 126 104-44-52-92-70-134-62-20 46-90 60-136 52-16 20-26 44-28 74z' },
  { line: ['#2b0a18', 4], d: 'M200 234c20-20 54-24 78-8M342 226c22-18 56-16 78 6' },
  { line: ['#7b2340', 7], d: 'M186 128c30-44 78-64 128-64M206 148c26-32 58-46 92-50' },
  { line: ['#1d7a78', 5], d: 'M132 250c-6-66 8-118 40-156' },
  { line: ['#e2561f', 5], d: 'M470 262c4-60-10-116-46-154' },
];

/** One hand, 122 wide, holding on to the edge of something. */
export const FINGERS = [
  { x: 2, y: 6, w: 30, h: 66, turn: -8 },
  { x: 32, y: 0, w: 31, h: 74, turn: -3 },
  { x: 63, y: 2, w: 30, h: 72, turn: 2 },
  { x: 93, y: 12, w: 26, h: 60, turn: 8 },
];
export const SKIN = {
  left: { finger: '#1d7a78', nail: '#f3c7a0' },
  right: { finger: '#f09a4e', nail: '#ffe3c2' },
};
