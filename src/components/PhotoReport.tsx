import { useState } from 'react';
import type { Photo, ReadyPhoto } from '../photos';
import { CleanPanel } from './CleanPanel';
import { MapWarning } from './MapWarning';
import { PhotoStage } from './PhotoStage';
import { RawTable } from './RawTable';
import { RiskBadge } from './RiskBadge';

interface Props {
  photo: Photo;
  number: number;
  onRemove: () => void;
}

export function PhotoReport({ photo, number, onRemove }: Props) {
  if (photo.status === 'ready') return <ReadyReport photo={photo} name={photo.name} number={number} onRemove={onRemove} />;
  return (
    <article className="rounded-lg bg-sheet p-6">
      <p className="text-sm break-all text-soft">{photo.name}</p>
      {photo.status === 'working' ? (
        <p className="headline mt-1 text-2xl">Checking…</p>
      ) : (
        <>
          <h3 className="headline mt-1 text-2xl">We couldn’t check this file</h3>
          <p className="mt-2">{photo.message}</p>
          <RemoveButton name={photo.name} onRemove={onRemove} />
        </>
      )}
    </article>
  );
}

const RemoveButton = ({ name, onRemove }: { name: string; onRemove: () => void }) => (
  <button
    type="button"
    aria-label={`Remove ${name}`}
    className="mt-2 min-h-11 cursor-pointer text-sm font-semibold underline underline-offset-4"
    onClick={onRemove}
  >
    Remove from list
  </button>
);

function ReadyReport({ photo, name, number, onRemove }: Props & { photo: ReadyPhoto; name: string }) {
  const [showClean, setShowClean] = useState(false);
  const { report, metadata } = photo;
  const { level, reasons } = report.risk;
  const filled = report.sections.filter((s) => s.findings.length);
  const absent = report.sections.filter((s) => !s.findings.length && s.title !== 'Other').map((s) => s.title.toLowerCase());
  return (
    <article data-risk={level} className="overflow-hidden rounded-lg bg-sheet">
      <div className="grid lg:grid-cols-2">
        <PhotoStage photo={photo} name={name} showClean={showClean} onShowClean={setShowClean} />
        <div className="min-w-0 p-6 sm:p-8">
          <div aria-live="polite">
            <RiskBadge level={showClean ? 'none' : level} />
            <h3 className="headline mt-4 text-4xl text-balance sm:text-5xl">
              {showClean ? 'This copy keeps quiet.' : report.headline}
            </h3>
          </div>
          <div className="mt-4 max-w-prose space-y-2">
            {showClean ? <p>The hidden details are gone from this copy.</p> : reasons.map((r) => <p key={r}>{r}</p>)}
            {(showClean || level === 'none') && (
              <>
                <p>
                  That doesn’t make the photo anonymous. Faces, street signs, uniforms, reflections and the view from a window can
                  still show who or where you are.
                </p>
                {level === 'none' && (
                  <p className="text-sm text-soft">
                    Some phones remove the location when you pick a photo in a browser, so the original may still have it.
                  </p>
                )}
              </>
            )}
          </div>
          <div className="mt-6">
            <CleanPanel photo={photo} number={number} onDownload={() => setShowClean(true)} />
          </div>
          <div className="mt-3 flex flex-wrap items-baseline justify-between gap-x-4">
            <p className="text-sm break-all text-soft">{name}</p>
            <RemoveButton name={name} onRemove={onRemove} />
          </div>
        </div>
      </div>

      {filled.length > 0 && !showClean && (
        <dl className="grid gap-x-10 gap-y-7 border-t border-rule p-6 sm:grid-cols-2 sm:p-8">
          {filled.map(({ title, findings }) => (
            <div key={title}>
              <dt className="headline text-xl">{title}</dt>
              <dd className="mt-2 space-y-1">
                {findings.map((f) => (
                  <p key={f.label} className="break-words">
                    <span className="text-soft">{f.label}: </span>
                    <span className="font-semibold">{f.value}</span>
                  </p>
                ))}
                {title === 'Location' && metadata.facts.coordinates && <MapWarning coordinates={metadata.facts.coordinates} />}
                {title === 'Other' && photo.thumbnailUrl && (
                  <img src={photo.thumbnailUrl} alt="The hidden thumbnail stored in this photo" className="mt-3 max-h-28 rounded-sm" />
                )}
              </dd>
            </div>
          ))}
          {absent.length > 0 && <p className="text-soft sm:col-span-2">No {absent.join(' or ')} details found.</p>}
        </dl>
      )}
      <div className="border-t border-rule empty:hidden">
        {!showClean && <RawTable rows={metadata.raw} />}
      </div>
    </article>
  );
}
