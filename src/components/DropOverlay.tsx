import { useEffect, useRef } from 'react';
import { useText } from '../useText';

/** Covers the page while files are dragged over it. As a popover it also covers open dialogs. */
export function DropOverlay({ open }: { open: boolean }) {
  const t = useText().add;
  const overlay = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) overlay.current?.showPopover?.();
    else if (overlay.current?.matches(':popover-open')) overlay.current.hidePopover();
  }, [open]);
  return (
    <div ref={overlay} popover="manual" className="overlay" aria-hidden="true">
      <p className="overlay-words">{t.overlay.map((line) => <span key={line}>{line} </span>)}</p>
    </div>
  );
}
