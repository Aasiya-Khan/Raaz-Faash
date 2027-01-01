import { useId, useLayoutEffect, useRef, useState } from 'react';

interface Drawing {
  strings: string[];
  /** Where the captions are. The string goes behind them, so they stay readable. */
  captions: { x: number; y: number; width: number; height: number }[];
}

/** A Case file touch: string from pin to pin, between photos that give each other away. The list next to it says the same in words. */
export function RedString({ links }: { links: [number, number][] }) {
  const id = useId();
  const ref = useRef<SVGSVGElement>(null);
  const [{ strings, captions }, setDrawing] = useState<Drawing>({ strings: [], captions: [] });
  useLayoutEffect(() => {
    const board = ref.current!.parentElement!;
    const cards = [...board.querySelectorAll<HTMLElement>('.card')];
    const draw = () =>
      setDrawing({
        strings: links.map(([from, to]) => {
          const [[x1, y1], [x2, y2]] = [from, to].map((i) => {
            const { offsetLeft, offsetTop, offsetWidth } = cards[i]!;
            return [offsetLeft + offsetWidth / 2, offsetTop + 2];
          }) as [[number, number], [number, number]];
          const sag = 12 + Math.hypot(x2 - x1, y2 - y1) * 0.06;
          return `M${x1} ${y1}Q${(x1 + x2) / 2} ${(y1 + y2) / 2 + sag} ${x2} ${y2}`;
        }),
        captions: cards.map((card) => {
          const top = card.querySelector<HTMLElement>('.risk')!.offsetTop;
          return { x: card.offsetLeft, y: card.offsetTop + top, width: card.offsetWidth, height: card.offsetHeight - top };
        }),
      });
    const observer = new ResizeObserver(draw);
    observer.observe(board);
    draw();
    return () => observer.disconnect();
  }, [links]);
  return (
    <svg ref={ref} className="red-string" aria-hidden="true" focusable="false">
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="100%" height="100%">
        <rect width="100%" height="100%" fill="#fff" />
        {captions.map((box, i) => <rect key={i} {...box} />)}
      </mask>
      <g mask={`url(#${id})`} fill="none" strokeLinecap="round">
        {strings.map((d) => <path key={d} d={d} stroke="#0005" strokeWidth="3" transform="translate(2 5)" />)}
        {strings.map((d) => <path key={d} d={d} stroke="var(--string)" strokeWidth="2.5" />)}
      </g>
    </svg>
  );
}
