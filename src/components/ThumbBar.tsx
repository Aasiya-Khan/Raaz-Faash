import { useText } from '../useText';
import { Icon } from './Icon';
import { Paper } from './Paper';

interface Props {
  index: number;
  total: number;
  onGo: (index: number) => void;
  onDownload?: () => void;
}

/** Previous, Download and Next within reach of a thumb. Small screens only. */
export function ThumbBar({ index, total, onGo, onDownload }: Props) {
  const t = useText();
  if (total < 2 && !onDownload) return null;
  return (
    <div className="thumb-bar">
      <Paper />
      {total > 1 && (
        <button type="button" className="step" aria-label={t.detail.previous} disabled={index === 0} onClick={() => onGo(index - 1)}>
          <Icon name="previous" />
        </button>
      )}
      {onDownload ? (
        <button type="button" className="btn btn-solid" onClick={onDownload}>{t.clean.download}</button>
      ) : (
        <p>{t.detail.position(index + 1, total)}</p>
      )}
      {total > 1 && (
        <button type="button" className="step" aria-label={t.detail.next} disabled={index === total - 1} onClick={() => onGo(index + 1)}>
          <Icon name="next" />
        </button>
      )}
    </div>
  );
}
