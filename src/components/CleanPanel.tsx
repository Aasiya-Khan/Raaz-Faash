import { cleanName } from '../lib/clean';
import { download, type ReadyPhoto } from '../photos';

interface Props {
  photo: ReadyPhoto;
  number: number;
  onDownload: () => void;
}

export function CleanPanel({ photo, number, onDownload }: Props) {
  const { clean } = photo;
  if (!clean || !clean.verification.clean) {
    return (
      <p>
        <strong>No clean copy. </strong>
        {clean ? `It failed the re-scan, so it was held back. ${clean.verification.problems.join('. ')}.` : photo.cleanError}
      </p>
    );
  }
  return (
    <div>
      <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
        <button
          type="button"
          className="btn btn-solid w-full sm:w-auto"
          onClick={() => {
            onDownload();
            download(clean.blob, cleanName(number, clean.format));
          }}
        >
          Download clean copy
        </button>
        <p className="font-semibold"><span aria-hidden="true">✓ </span>Verified clean</p>
      </div>
      <p className="mt-3 text-sm text-soft">
        {clean.redrawn
          ? 'We re-scanned the copy and found no hidden details. This photo was stored sideways or flipped, so it was redrawn upright at high quality. Colours may differ very slightly.'
          : 'We re-scanned the copy and found no hidden details. The picture itself was not re-compressed.'}
        {clean.mayBeSideways && ' This animated picture may now appear sideways.'}
      </p>
    </div>
  );
}
