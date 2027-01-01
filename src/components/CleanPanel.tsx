import type { ReadyPhoto } from '../photos';
import { useText } from '../useText';

interface Props {
  photo: ReadyPhoto;
  onDownload: () => void;
}

export function CleanPanel({ photo, onDownload }: Props) {
  const t = useText().clean;
  const { clean } = photo;
  if (!clean?.verification.clean) {
    return (
      <p>
        <strong>{t.none} </strong>
        {clean ? t.heldBack : t.errors[photo.cleanError ?? 'other']}
        {/* For bug reports, so always in English. */}
        {clean && <span lang="en"> ({clean.verification.problems.join('. ')})</span>}
      </p>
    );
  }
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button type="button" className="btn btn-solid verdict-download" onClick={onDownload}>
          {t.download}
        </button>
        <p className="verified"><span aria-hidden="true">✓ </span>{t.verified}</p>
      </div>
      <p className="mt-3 text-sm text-soft">
        {clean.redrawn ? t.redrawn : t.copied}
        {clean.mayBeSideways && ` ${t.sideways}`}
      </p>
    </div>
  );
}
