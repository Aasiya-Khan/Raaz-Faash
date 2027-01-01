import { useEffect, useRef } from 'react';
import { ConfidentialStamp } from '../art/Office';
import { PeekerHead } from '../art/Peeker';
import { useTheme } from '../settings';
import { useText } from '../useText';
import { Paper } from './Paper';
import { Shout } from './Shout';

/** Covers the page while files are dragged over it. As a popover it also covers open dialogs. */
export function DropOverlay({ open }: { open: boolean }) {
  const t = useText().add;
  const theme = useTheme();
  const overlay = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (open) overlay.current?.showPopover?.();
    else if (overlay.current?.matches(':popover-open')) overlay.current.hidePopover();
  }, [open]);
  return (
    <div ref={overlay} popover="manual" className="overlay" aria-hidden="true">
      <div className="overlay-inner">
        <Paper />
        <Shout as="p" lines={t.overlay} shown={open} />
        {theme === 'casefile' && <ConfidentialStamp />}
      </div>
      {theme === 'filmi' && <PeekerHead />}
    </div>
  );
}
