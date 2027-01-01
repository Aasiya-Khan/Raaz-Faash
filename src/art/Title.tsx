import { useId } from 'react';
import { TITLE } from './lettering';

/** How far the painted letters stand out from the poster. */
const DEPTH = Array.from({ length: 9 }, (_, i) => 9 - i);

/** राज़ फ़ाश, painted the way a poster would: thick, outlined and lit from above. */
export function PosterTitle() {
  const id = useId();
  return (
    <svg className="poster-title" viewBox="-14 -90 512 126" role="img" aria-label="राज़ फ़ाश" lang="hi">
      <defs>
        <linearGradient id={`${id}fill`} x2="0" y2="1">
          <stop offset=".1" className="title-top" />
          <stop offset=".55" className="title-middle" />
          <stop offset="1" className="title-bottom" />
        </linearGradient>
        <clipPath id={`${id}clip`}><path d={TITLE} /></clipPath>
      </defs>
      {DEPTH.map((n) => <path key={n} className="title-depth" d={TITLE} transform={`translate(${n * 1.1} ${n * 1.3})`} />)}
      <path className="title-outline" d={TITLE} />
      <path fill={`url(#${id}fill)`} d={TITLE} />
      {/* Brush marks, where the light catches the paint. */}
      <g clipPath={`url(#${id}clip)`} className="title-shine">
        <path d="M-10-58c60-8 130-4 210-7M250-60c70-6 150 0 240-6M20-34c16-4 26-2 36 2M118-40c18-8 28-4 34 6M262-38c16 6 30 2 44-10M404-50c8-10 18-10 26 0" />
      </g>
    </svg>
  );
}
