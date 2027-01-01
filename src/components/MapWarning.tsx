import { useRef } from 'react';
import type { Coordinates } from '../lib/readMetadata';
import { formatCoordinates, mapUrl } from '../lib/report';
import { useText } from '../useText';

/** Opening a map is the only thing here that sends anything out, so ask first. */
export function MapWarning({ coordinates }: { coordinates: Coordinates }) {
  const t = useText().map;
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button type="button" className="btn btn-line btn-small" onClick={() => dialog.current?.showModal()}>
        {t.open}
      </button>
      <dialog ref={dialog} aria-label={t.open} className="panel">
        <h2 className="headline panel-title">{t.title}</h2>
        <p className="mt-3">{t.body}</p>
        <p className="mt-3 font-semibold tabular-nums">{formatCoordinates(coordinates)}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a className="btn btn-solid" href={mapUrl(coordinates)} target="_blank" rel="noopener noreferrer" onClick={close}>
            {t.confirm}
          </a>
          <button type="button" className="btn btn-line" onClick={close}>
            {t.cancel}
          </button>
        </div>
      </dialog>
    </>
  );
}
