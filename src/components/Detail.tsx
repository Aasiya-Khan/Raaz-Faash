import { useEffect, useEffectEvent, useRef } from 'react';
import type { Photo } from '../photos';
import { Pager } from './Pager';
import { Report } from './Report';

interface Props {
  photos: Photo[];
  index: number;
  onGo: (index: number) => void;
  onRemove: (photo: Photo) => void;
  hideStickers: boolean;
  onHideStickers: (hide: boolean) => void;
}

/** Things that use the arrow keys, a tap or a sideways drag themselves. */
const CONTROLS = 'a, button, input, select, textarea, summary, dialog, [contenteditable], [role="region"]';

export function Detail({ photos, index, onGo, onRemove, hideStickers, onHideStickers }: Props) {
  const view = useRef<HTMLDivElement>(null);
  const photo = photos[index]!;
  const move = useEffectEvent((by: number) => {
    if (photos[index + by]) onGo(index + by);
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const by = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!by || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (document.querySelector('dialog[open]') || (e.target as Element).closest?.(CONTROLS)) return;
      move(by);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  useEffect(() => {
    const el = view.current!;
    let from: { x: number; y: number; at: number } | undefined;
    const start = (e: TouchEvent) => {
      const touch = e.touches[0]!;
      const atEdge = touch.clientX < 24 || touch.clientX > window.innerWidth - 24; // the phone's own back gesture
      const zoomed = (window.visualViewport?.scale ?? 1) > 1.05;
      const taken = (e.target as Element).closest(`${CONTROLS}, [data-no-swipe]`);
      from = e.touches.length > 1 || atEdge || zoomed || taken ? undefined : { x: touch.clientX, y: touch.clientY, at: e.timeStamp };
    };
    const end = (e: TouchEvent) => {
      const touch = e.changedTouches[0]!;
      if (!from) return;
      const [dx, dy] = [touch.clientX - from.x, touch.clientY - from.y];
      const quick = e.timeStamp - from.at < 800;
      from = undefined;
      if (quick && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 2) move(dx < 0 ? 1 : -1);
    };
    const cancel = () => {
      from = undefined; // the browser took over to scroll
    };
    el.addEventListener('touchstart', start, { passive: true });
    el.addEventListener('touchend', end, { passive: true });
    el.addEventListener('touchcancel', cancel, { passive: true });
    return () => {
      el.removeEventListener('touchstart', start);
      el.removeEventListener('touchend', end);
      el.removeEventListener('touchcancel', cancel);
    };
  }, []);

  return (
    <div ref={view} className="detail">
      {photos.length > 1 && <Pager photos={photos} index={index} onGo={onGo} />}
      <Report
        key={photo.id}
        photo={photo}
        index={index}
        total={photos.length}
        onGo={onGo}
        onRemove={() => onRemove(photo)}
        hideStickers={hideStickers}
        onHideStickers={onHideStickers}
      />
    </div>
  );
}
