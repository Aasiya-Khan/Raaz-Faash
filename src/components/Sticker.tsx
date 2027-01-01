import { useRef } from 'react';
import type { SecretKind } from '../lib/report';
import { usePeel } from '../usePeel';

interface Props {
  kind: SecretKind;
  text: string;
  /** Taken off: peeled, torn up or blacked out, depending on the theme. */
  off: boolean;
  /** Its place in the row, so that several go one after another. */
  order?: number;
  /** For stickers that people take off themselves. */
  action?: { label: string; onOff: () => void };
}

/** One secret, stuck on the photo. The back is the sticker's underside, half a ticket or a black bar. */
export function Sticker({ kind, text, off, order = 0, action }: Props) {
  const ref = useRef<HTMLButtonElement & HTMLLIElement>(null);
  usePeel(ref, off, order, action?.onOff);
  const Tag = action ? 'button' : 'li';
  return (
    <Tag
      ref={ref}
      {...(action && { type: 'button', disabled: off, onClick: action.onOff })}
      data-kind={kind}
      className={`sticker ${off ? 'peeled' : ''}`}
    >
      {action && <span className="sr-only">{action.label}</span>}
      <span className="sticker-front">{text}</span>
      <span className="sticker-back" aria-hidden="true">
        <span data-text={text} />
      </span>
    </Tag>
  );
}
