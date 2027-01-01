import { useEffect, useRef, useState } from 'react';
import { DropZone } from './components/DropZone';
import { PhotoReport } from './components/PhotoReport';
import { cleanName } from './lib/clean';
import { makeSamplePhoto } from './lib/samplePhoto';
import { makeZip } from './lib/zip';
import { download, processPhoto, releasePhoto, type Photo } from './photos';

const plural = (n: number) => `${n} ${n === 1 ? 'photo' : 'photos'}`;

function summary(photos: Photo[]): string {
  const working = photos.filter((p) => p.status === 'working').length;
  if (working) return `Checking ${plural(working)}…`;
  const ready = photos.filter((p) => p.status === 'ready');
  const count = (level: string) => ready.filter((p) => p.report.risk.level === level).length;
  const parts = [
    [count('high'), 'high risk'], [count('medium'), 'medium risk'], [count('low'), 'low risk'],
    [count('none'), 'with nothing found'], [photos.length - ready.length, 'not checked'],
  ].filter(([n]) => n);
  return `${plural(photos.length)}: ${parts.map(([n, label]) => `${n} ${label}`).join(', ')}.`;
}

export function App() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [zipError, setZipError] = useState('');
  const nextId = useRef(1);
  const queue = useRef(Promise.resolve());
  const live = useRef(new Set<number>());
  const results = useRef<HTMLHeadingElement>(null);

  // Without this, a photo dropped beside the target would replace the page.
  useEffect(() => {
    const stop = (e: DragEvent) => e.preventDefault();
    window.addEventListener('dragover', stop);
    window.addEventListener('drop', stop);
    return () => {
      window.removeEventListener('dragover', stop);
      window.removeEventListener('drop', stop);
    };
  }, []);

  function addFiles(files: File[]) {
    if (!files.length) return;
    const added = files.map((file) => ({ id: nextId.current++, file }));
    for (const { id } of added) live.current.add(id);
    setPhotos((all) => [...all, ...added.map(({ id, file }): Photo => ({ id, name: file.name, status: 'working' }))]);
    requestAnimationFrame(() => results.current?.focus());
    // One at a time: several large photos at once can exhaust a phone's memory.
    for (const { id, file } of added) {
      queue.current = queue.current.then(async () => {
        if (!live.current.has(id)) return;
        const done: Photo = { id, name: file.name, ...(await processPhoto(file)) };
        if (live.current.has(id)) setPhotos((all) => all.map((p) => (p.id === id ? done : p)));
        else releasePhoto(done);
      });
    }
  }

  function clearAll() {
    live.current.clear();
    photos.forEach(releasePhoto);
    setPhotos([]);
    setZipError('');
  }

  const downloadable = photos.flatMap((p, i) =>
    p.status === 'ready' && p.clean?.verification.clean ? [{ name: cleanName(i + 1, p.clean.format), blob: p.clean.blob }] : [],
  );

  async function downloadZip() {
    try {
      const files = await Promise.all(
        downloadable.map(async ({ name, blob }) => ({ name, bytes: new Uint8Array(await blob.arrayBuffer()) })),
      );
      download(new Blob([makeZip(files)], { type: 'application/zip' }), 'clean-photos.zip');
      setZipError('');
    } catch {
      setZipError('The ZIP couldn’t be made, probably because the photos are too large. Download them one at a time.');
    }
  }

  const empty = photos.length === 0;
  return (
    <div className="mx-auto max-w-4xl px-4 pb-12">
      <header className="py-5">
        <p className="font-display text-2xl font-bold">PhotoLeak</p>
      </header>
      <main>
        {empty && (
          <div className="pt-4 pb-8 sm:pt-10">
            <h1 className="max-w-2xl font-display text-5xl leading-none font-bold text-balance sm:text-7xl">
              Your photos say more than you think
            </h1>
            <p className="mt-4 max-w-xl text-lg text-soft">
              Many photos carry a hidden label with where you were, when, and on which phone. Read the label, then download a copy
              without it.
            </p>
          </div>
        )}
        {!empty && <h1 className="sr-only">PhotoLeak results</h1>}
        <DropZone compact={!empty} onFiles={addFiles} onSample={async () => addFiles([await makeSamplePhoto()])} />

        {!empty && (
          <section className="mt-8" aria-label="Results">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <h2 ref={results} tabIndex={-1} role="status" className="text-lg font-semibold outline-none">
                {summary(photos)}
              </h2>
              <div className="flex flex-wrap gap-3">
                {downloadable.length > 1 && (
                  <button type="button" className="btn btn-solid" onClick={downloadZip}>
                    Download all {downloadable.length} as ZIP
                  </button>
                )}
                <button type="button" className="btn btn-line" onClick={clearAll}>
                  Clear
                </button>
              </div>
            </div>
            {zipError && <p role="alert" className="mb-4 font-semibold">{zipError}</p>}
            <div className="space-y-6">
              {photos.map((p, i) => <PhotoReport key={p.id} photo={p} number={i + 1} />)}
            </div>
          </section>
        )}
      </main>
      <footer className="mt-12 max-w-prose text-sm text-soft">
        Everything happens in your browser. The published page blocks its own network requests, so it can’t upload your photos.
      </footer>
    </div>
  );
}
