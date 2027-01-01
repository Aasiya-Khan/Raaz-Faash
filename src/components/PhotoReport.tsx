import type { Photo, ReadyPhoto } from '../photos';
import { CleanPanel } from './CleanPanel';
import { MapWarning } from './MapWarning';
import { RawTable } from './RawTable';
import { RiskBadge } from './RiskBadge';

export function PhotoReport({ photo, number }: { photo: Photo; number: number }) {
  if (photo.status === 'ready') return <ReadyReport photo={photo} name={photo.name} number={number} />;
  return (
    <article className="arrive rounded bg-tag px-5 py-5 sm:px-7">
      <p className="text-sm break-all text-soft">{photo.name}</p>
      {photo.status === 'working' ? (
        <p className="mt-1 font-display text-2xl font-bold">Checking…</p>
      ) : (
        <>
          <h2 className="mt-1 font-display text-2xl font-bold">We couldn’t check this file</h2>
          <p className="mt-1">{photo.message}</p>
        </>
      )}
    </article>
  );
}

function ReadyReport({ photo, name, number }: { photo: ReadyPhoto; name: string; number: number }) {
  const { report, metadata } = photo;
  const { level, reasons } = report.risk;
  const edge = level === 'none' ? 'tag-edge-solid' : 'tag-edge';
  return (
    <article data-risk={level} className="arrive flex overflow-hidden rounded bg-tag">
      <div aria-hidden="true" className={`${edge} w-3 shrink-0 sm:w-5`} />
      <div className="min-w-0 flex-1">
        <header className="flex flex-col gap-5 px-5 pt-5 pb-5 sm:flex-row-reverse sm:justify-between sm:px-7 sm:pt-7">
          <div className="flex items-start justify-between gap-4 sm:flex-row-reverse">
            <span aria-hidden="true" className="eyelet order-2 shrink-0 sm:order-none" />
            <img src={photo.previewUrl} alt={`Your photo, ${name}`} className="h-28 max-w-44 rounded-sm object-contain sm:h-36" />
          </div>
          <div className="min-w-0">
            <RiskBadge level={level} />
            <h2 className="mt-3 font-display text-4xl leading-[1.05] font-bold text-balance sm:text-5xl">{report.headline}</h2>
            <ul className="mt-3 max-w-prose space-y-1">
              {reasons.map((r) => <li key={r}>{r}</li>)}
            </ul>
            <p className="mt-3 text-sm break-all text-soft">{name}</p>
          </div>
        </header>

        {level === 'none' ? (
          <div className="max-w-prose space-y-2 px-5 pb-6 sm:px-7">
            <p>Good news: there is no location, date or device information stored in this file.</p>
            <p>
              That doesn’t make the photo anonymous. Faces, street signs, uniforms, reflections and the view from a window can
              still show who or where you are.
            </p>
            <p className="text-sm text-soft">
              Some phones remove the location when you pick a photo in a browser, so the original on your phone may still have it.
            </p>
          </div>
        ) : (
          <dl className="px-5 pb-5 sm:px-7">
            {report.sections.map(({ title, findings }) => (
              <div key={title} className="grid gap-x-6 border-t border-rule py-3 sm:grid-cols-[7rem_1fr]">
                <dt className="font-display text-xl font-bold">{title}</dt>
                <dd>
                  {findings.length === 0 && <span className="text-soft">Nothing found</span>}
                  {findings.map((f) => (
                    <p key={f.label} className="break-words">
                      <span className="text-soft">{f.label}: </span>
                      <span className="font-semibold">{f.value}</span>
                    </p>
                  ))}
                  {title === 'Location' && metadata.facts.coordinates && <MapWarning coordinates={metadata.facts.coordinates} />}
                  {title === 'Other' && photo.thumbnailUrl && (
                    <img src={photo.thumbnailUrl} alt="The hidden thumbnail stored in this photo" className="mt-2 max-h-28 rounded-sm" />
                  )}
                </dd>
              </div>
            ))}
          </dl>
        )}
        <CleanPanel photo={photo} number={number} />
        <div className="border-t border-rule empty:hidden">
          <RawTable rows={metadata.raw} />
        </div>
      </div>
    </article>
  );
}
