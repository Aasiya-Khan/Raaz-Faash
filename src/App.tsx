import { useEffect, useRef, useState } from 'react';
import { DropZone } from './components/DropZone';
import { Hero } from './components/Hero';
import { PhotoReport } from './components/PhotoReport';
import { cleanName } from './lib/clean';
import { findPatterns } from './lib/patterns';
import { makeSamplePhoto } from './lib/samplePhoto';
import { makeZip } from './lib/zip';
import { download, processPhoto, releasePhoto, type Photo, type PhotoState } from './photos';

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

/** One bad photo must not stop the ones queued behind it. */
const unexpected = (): PhotoState => ({ status: 'failed', message: 'Something went wrong while checking this photo.' });

export function App() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [notice, setNotice] = useState('');
  const [dim, setDim] = useState(false);
  const nextId = useRef(1);
  const queue = useRef(Promise.resolve());
  const live = useRef(new Set<number>());
  const results = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    document.documentElement.dataset.theme = dim ? 'dim' : 'light';
  }, [dim]);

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

  useEffect(() => {
    const paste = (e: ClipboardEvent) => addFiles([...(e.clipboardData?.files ?? [])]);
    window.addEventListener('paste', paste);
    return () => window.removeEventListener('paste', paste);
  }, []);

  function addFiles(files: File[]) {
    if (!files.length) return;
    setNotice('');
    const added = files.map((file) => ({ id: nextId.current++, file }));
    for (const { id } of added) live.current.add(id);
    setPhotos((all) => [...all, ...added.map(({ id, file }): Photo => ({ id, name: file.name, status: 'working' }))]);
    requestAnimationFrame(() => results.current?.focus());
    // One at a time: several large photos at once can exhaust a phone's memory.
    for (const { id, file } of added) {
      queue.current = queue.current.then(async () => {
        if (!live.current.has(id)) return;
        const done: Photo = { id, name: file.name, ...(await processPhoto(file).catch(unexpected)) };
        if (live.current.has(id)) setPhotos((all) => all.map((p) => (p.id === id ? done : p)));
        else releasePhoto(done);
      });
    }
  }

  function clearAll() {
    live.current.clear();
    photos.forEach(releasePhoto);
    setPhotos([]);
    setNotice('');
  }

  function remove(photo: Photo) {
    live.current.delete(photo.id);
    releasePhoto(photo);
    setPhotos((all) => all.filter((p) => p.id !== photo.id));
    results.current?.focus();
  }

  async function trySample() {
    try {
      addFiles([await makeSamplePhoto()]);
    } catch {
      setNotice('The sample photo couldn’t be made in this browser. Try one of your own.');
    }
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
      setNotice('');
    } catch {
      setNotice('The ZIP couldn’t be made, probably because the photos are too large. Download them one at a time.');
    }
  }

  const empty = photos.length === 0;
  const patterns = findPatterns(photos.flatMap((p) => (p.status === 'ready' ? [p.metadata.facts] : [])));
  return (
    <div className="mx-auto max-w-6xl px-4 pb-12 sm:px-8">
      <header className="flex items-center justify-between py-4">
        <p className="font-display text-xl font-extrabold">Raaz Faash</p>
        <button
          type="button"
          aria-pressed={dim}
          className="min-h-11 cursor-pointer font-semibold underline underline-offset-4"
          onClick={() => setDim(!dim)}
        >
          Dark mode
        </button>
      </header>
      <main>
        {empty ? <Hero /> : <h1 className="sr-only">Raaz Faash results</h1>}
        {empty && <DropZone compact={false} onFiles={addFiles} onSample={trySample} />}
        {notice && <p role="alert" className="mt-4 font-semibold">{notice}</p>}

        {!empty && (
          <section className="mt-2" aria-label="Results">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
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
                  Clear all
                </button>
              </div>
            </div>
            {patterns.length > 0 && (
              <section className="on-bright mb-6 rounded-lg bg-pink p-6 text-blue sm:p-8">
                <h3 className="headline text-3xl sm:text-4xl">Together, they say even more</h3>
                <ul className="mt-4 max-w-prose list-disc space-y-2 pl-5">
                  {patterns.map((p) => <li key={p}>{p}</li>)}
                </ul>
              </section>
            )}
            <div className="space-y-6">
              {photos.map((p, i) => <PhotoReport key={p.id} photo={p} number={i + 1} onRemove={() => remove(p)} />)}
              <DropZone compact onFiles={addFiles} onSample={trySample} />
            </div>
          </section>
        )}
      </main>
      <footer className="mt-12 max-w-prose text-sm text-soft">
        Everything happens in your browser. This page blocks its own network requests, so it can’t upload your photos.
      </footer>
    </div>
  );
}
