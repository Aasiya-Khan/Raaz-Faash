import { EYES, FACE, FINGERS, HEAD, LASHES, SKIN, type Shape } from './figure';

const paint = ({ d, fill = 'none', line }: Shape) => (
  <path key={d} d={d} fill={fill} {...(line && { stroke: line[0], strokeWidth: line[1], strokeLinecap: 'round' })} />
);

export const PeekerHead = ({ className = '' }: { className?: string }) => (
  <svg className={`peeker-head ${className}`} viewBox={`${HEAD.x} ${HEAD.y} ${HEAD.width} ${HEAD.height}`} aria-hidden="true" focusable="false">
    {FACE.map(paint)}
    <g className="peeker-eyes">{EYES.map(paint)}</g>
    {LASHES.map(paint)}
  </svg>
);

/** One hand, gripping the edge of the photo from behind. */
export const PeekerHand = ({ side }: { side: 'left' | 'right' }) => (
  <svg className={`peeker-hand peeker-hand-${side}`} viewBox="-6 -2 134 82" aria-hidden="true" focusable="false">
    <g transform={side === 'right' ? 'translate(122 0) scale(-1 1)' : undefined}>
      {FINGERS.map(({ x, y, w, h, turn }) => (
        <g key={x} transform={`rotate(${turn} ${x + w / 2} 40)`}>
          <rect x={x} y={y} width={w} height={h} rx={w / 2} fill={SKIN[side].finger} />
          <rect x={x + w * 0.22} y={y + h - 21} width={w * 0.56} height="18" rx={w * 0.27} fill={SKIN[side].nail} />
        </g>
      ))}
    </g>
  </svg>
);
