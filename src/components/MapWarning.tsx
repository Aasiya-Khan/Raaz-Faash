import { useRef } from 'react';
import type { Coordinates } from '../lib/readMetadata';
import { formatCoordinates, mapUrl } from '../lib/report';

/** Opening a map is the only thing here that sends anything out, so ask first. */
export function MapWarning({ coordinates }: { coordinates: Coordinates }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button type="button" className="btn btn-line mt-2" onClick={() => dialog.current?.showModal()}>
        Open in map
      </button>
      <dialog
        ref={dialog}
        aria-label="Open in map"
        className="m-auto w-[min(28rem,calc(100%-2rem))] rounded bg-tag p-6 text-ink"
      >
        <h3 className="font-display text-2xl leading-tight font-bold">This sends the location to OpenStreetMap</h3>
        <p className="mt-3">
          The map opens in a new tab. OpenStreetMap will receive these coordinates and your IP address, but not your photo.
        </p>
        <p className="mt-3 font-semibold tabular-nums">{formatCoordinates(coordinates)}</p>
        <div className="mt-5 flex flex-wrap gap-3">
          <a className="btn btn-solid" href={mapUrl(coordinates)} target="_blank" rel="noopener noreferrer" onClick={close}>
            Send and open map
          </a>
          <button type="button" className="btn btn-line" onClick={close}>
            Cancel
          </button>
        </div>
      </dialog>
    </>
  );
}
