import { ConfidentialStamp } from '../art/Office';
import { useTheme } from '../settings';
import { useMedia } from '../useMedia';
import { useText } from '../useText';
import { Paper } from './Paper';

interface Props {
  onPick: () => void;
  onSample: () => void;
}

/** Files can be dropped anywhere on the page. This is the part that says so, and opens the picker. */
export function DropZone({ onPick, onSample }: Props) {
  const t = useText().add;
  const theme = useTheme();
  const touch = useMedia('(pointer: coarse)');
  return (
    <section
      aria-labelledby="drop-title"
      className="drop"
      // For the mouse only: keyboards and screen readers have the button.
      onClick={(e) => !(e.target as Element).closest('button') && onPick()}
    >
      <Paper />
      {theme === 'casefile' && <ConfidentialStamp />}
      <div className="drop-words">
        <h2 id="drop-title" className="headline drop-title">{touch ? t.titleTouch : t.title}</h2>
        <p>{touch ? t.bodyTouch : t.body}</p>
      </div>
      <div className="drop-buttons">
        <button type="button" className="btn btn-ink" onClick={onPick}>{t.choose}</button>
        <button type="button" className="btn btn-line" onClick={onSample}>{t.sample}</button>
      </div>
    </section>
  );
}
