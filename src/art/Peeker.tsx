/** Filmi's figure, who peeks over the top of a photo. Drawn for this app, and nobody in particular. */

export const PeekerHead = ({ className = '' }: { className?: string }) => (
  <svg className={`peeker-head ${className}`} viewBox="100 20 400 310" aria-hidden="true" focusable="false">
    <path fill="#2b0a18" d="M118 330C96 168 158 30 306 24c150-6 214 128 190 306z" />
    <path fill="#2b0a18" d="M118 330c-30-34-26-92 2-130l40 130zM496 330c30-36 24-96-4-132l-38 132z" />
    <path fill="#f09a4e" d="M172 330c-16-132 24-226 134-228 112-2 152 92 136 228z" />
    <path fill="#1d7a78" d="M172 330c-16-132 24-226 134-228-26 34-34 78-30 116 2 22-10 40-8 66 1 18 6 32 8 46z" />
    <path fill="#ffc46b" d="M404 330c18-60 22-112 4-156 30 40 42 96 34 156z" />
    <path fill="#0f4f55" d="M172 330c-10-84 2-146 34-186-16 52-16 120-6 186z" />
    <path fill="#d9742f" d="M300 224c10 30 10 66 2 106h22c-2-42-6-78-22-106z" />
    <path fill="#fff3d6" d="M196 262c18-32 66-36 88-2-24 22-64 24-88 2zM334 260c20-34 70-32 90 0-22 24-66 24-90 0z" />
    <g className="peeker-eyes">
      <g fill="#3a1408"><circle cx="226" cy="255" r="17" /><circle cx="364" cy="254" r="17" /></g>
      <g fill="#0d0508"><circle cx="225" cy="255" r="9" /><circle cx="363" cy="254" r="9" /></g>
      <g fill="#fff"><circle cx="231" cy="248" r="4.5" /><circle cx="369" cy="247" r="4.5" /></g>
    </g>
    <g fill="#2b0a18">
      <path d="M188 268c16-48 78-56 102-8-26-24-68-26-102 8zM328 262c20-50 84-46 104 4-32-28-72-28-104-4z" />
      <path d="M196 264c24 20 62 20 88-3-18 30-68 32-88 3zM334 262c24 20 64 20 90-2-18 30-72 32-90 2z" />
      <path d="M182 222c18-34 62-46 104-18-40-12-74-8-104 18zM332 200c36-36 84-32 106 10-32-22-70-26-106-10z" />
      <path d="M150 250c0-110 70-178 172-168 60 6 104 44 126 104-44-52-92-70-134-62-20 46-90 60-136 52-16 20-26 44-28 74z" />
    </g>
    <g fill="none" stroke="#2b0a18" strokeWidth="4" strokeLinecap="round"><path d="M200 234c20-20 54-24 78-8M342 226c22-18 56-16 78 6" /></g>
    <g fill="none" strokeLinecap="round">
      <path stroke="#7b2340" strokeWidth="7" d="M186 128c30-44 78-64 128-64M206 148c26-32 58-46 92-50" />
      <path stroke="#1d7a78" strokeWidth="5" d="M132 250c-6-66 8-118 40-156" />
      <path stroke="#e2561f" strokeWidth="5" d="M470 262c4-60-10-116-46-154" />
    </g>
  </svg>
);

const FINGERS = [
  { x: 2, y: 6, w: 30, h: 66, turn: -8 },
  { x: 32, y: 0, w: 31, h: 74, turn: -3 },
  { x: 63, y: 2, w: 30, h: 72, turn: 2 },
  { x: 93, y: 12, w: 26, h: 60, turn: 8 },
];

/** One hand, gripping the edge of the photo from behind. */
export const PeekerHand = ({ side }: { side: 'left' | 'right' }) => (
  <svg className={`peeker-hand peeker-hand-${side}`} viewBox="-6 -2 134 82" aria-hidden="true" focusable="false">
    <g transform={side === 'right' ? 'translate(122 0) scale(-1 1)' : undefined}>
      {FINGERS.map(({ x, y, w, h, turn }) => (
        <g key={x} transform={`rotate(${turn} ${x + w / 2} 40)`}>
          <rect x={x} y={y} width={w} height={h} rx={w / 2} fill={side === 'left' ? '#1d7a78' : '#f09a4e'} />
          <rect x={x + w * 0.22} y={y + h - 21} width={w * 0.56} height="18" rx={w * 0.27} fill={side === 'left' ? '#f3c7a0' : '#ffe3c2'} />
        </g>
      ))}
    </g>
  </svg>
);
