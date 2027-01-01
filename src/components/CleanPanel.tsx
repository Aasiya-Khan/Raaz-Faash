import { cleanName } from '../lib/clean';
import { download, type ReadyPhoto } from '../photos';

export function CleanPanel({ photo, number }: { photo: ReadyPhoto; number: number }) {
  const { clean } = photo;
  if (!clean) {
    return (
      <p className="tear px-5 py-5 sm:px-7">
        <strong>No clean copy.</strong> {photo.cleanError}
      </p>
    );
  }
  const verified = clean.verification.clean;
  return (
    <div className="tear flex flex-wrap items-center justify-between gap-4 px-5 py-5 sm:px-7">
      <div className="max-w-md">
        {verified ? (
          <p className="font-display text-2xl leading-tight font-bold text-clear">
            <span aria-hidden="true">✓ </span>Verified clean
          </p>
        ) : (
          <p className="font-semibold">
            The clean copy failed its re-scan, so it can’t be downloaded. {clean.verification.problems.join('. ')}.
          </p>
        )}
        {verified && (
          <p className="mt-1 text-sm text-soft">
            {clean.redrawn
              ? 'We re-scanned the copy and found no hidden details. This photo was stored sideways or flipped, so it was redrawn upright at high quality. Colours may differ very slightly.'
              : 'We re-scanned the copy and found no hidden details. The picture itself is unchanged.'}
            {clean.mayBeSideways && ' This animated picture may now appear sideways.'}
          </p>
        )}
      </div>
      {verified && (
        <button type="button" className="btn btn-solid w-full sm:w-auto" onClick={() => download(clean.blob, cleanName(number, clean.format))}>
          Download clean copy
        </button>
      )}
    </div>
  );
}
