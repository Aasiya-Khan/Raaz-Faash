import { useEffect, useState } from 'react';

/** Long enough for the slowest look. The stylesheets finish within this. */
export const REVEAL_MS = 1400;
const SKIP = ['keydown', 'pointerdown', 'wheel', 'touchmove'] as const;

/** Photos whose secrets have already come out. */
const seen = new Set<number>();

/**
 * True while a photo makes its entrance, which happens once per photo. Any key, tap or scroll ends it.
 * This only changes how things look: everything is on the page from the start.
 */
export function useReveal(id: number): boolean {
  const [playing, setPlaying] = useState(() => !seen.has(id) && !window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  useEffect(() => {
    seen.add(id);
    if (!playing) return;
    const stop = () => setPlaying(false);
    const timer = setTimeout(stop, REVEAL_MS);
    for (const event of SKIP) window.addEventListener(event, stop, { capture: true, passive: true });
    return () => {
      clearTimeout(timer);
      for (const event of SKIP) window.removeEventListener(event, stop, { capture: true });
    };
  }, [id, playing]);
  return playing;
}
