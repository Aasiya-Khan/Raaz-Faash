import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react';
import { Detail } from './components/Detail';
import { DropOverlay } from './components/DropOverlay';
import { Header } from './components/Header';
import { Home } from './components/Home';
import { NoticeBar, UndoBar, type Notice } from './components/Messages';
import { Overview, type Filter } from './components/Overview';
import { Settings } from './components/Settings';
import { useFileDrop } from './drop';
import { MOST_PHOTOS, sortFiles } from './files';
import { cleanName } from './lib/clean';
import { makeSamplePhoto } from './lib/samplePhoto';
import { makeZip } from './lib/zip';
import { Library } from './library';
import { download, verifiedCopy, type Photo } from './photos';
import { focusHeading, go, useRoute, useViewChange, type Route } from './routes';
import { ThemeContext, useSettings } from './settings';
import { LANGUAGE } from './text';
import { TextContext } from './useText';

export function App() {
  const { settings, change } = useSettings();
  const t = LANGUAGE[settings.language].text;
  const [library] = useState(() => new Library());
  const { photos, removed, progress } = useSyncExternalStore(library.subscribe, library.getState);
  const [notice, setNotice] = useState<Notice>();
  const [filter, setFilter] = useState<Filter>('all');
  const [hideStickers, setHideStickers] = useState(false);
  const picker = useRef<HTMLInputElement>(null);
  const settingsPanel = useRef<HTMLDialogElement>(null);

  // The address can name photos that aren't here, such as after a reload. Show the nearest view that exists.
  const route = useRoute();
  const index = route.view === 'photo' ? photos.findIndex((p) => p.id === route.id) : -1;
  const view = !photos.length ? 'home' : route.view === 'photo' && index < 0 ? 'photos' : route.view;
  useEffect(() => {
    if (view !== 'photo' && view !== route.view) go({ view }, { replace: true });
  }, [view, route.view]);
  const { startAtTop } = useViewChange(view, view === 'photo' ? `photo ${photos[index]!.id}` : view);

  const title =
    view === 'home' ? t.titles.home : view === 'photos' ? t.titles.photos : t.titles.photo(index + 1, photos.length);
  useEffect(() => {
    document.title = title;
  }, [title]);

  const pasted = useEffectEvent((files: File[]) => files.length && addFiles(files));
  useEffect(() => {
    const paste = (e: ClipboardEvent) => pasted([...(e.clipboardData?.files ?? [])]);
    window.addEventListener('paste', paste);
    return () => window.removeEventListener('paste', paste);
  }, []);

  const dragging = useFileDrop(async (files) => addFiles(await files));

  async function addFiles(files: File[]) {
    const sorted = await sortFiles(files);
    const room = Math.max(0, MOST_PHOTOS - library.getState().photos.length);
    const found = sorted.photos.slice(0, room);
    const overLimit = sorted.photos.length - found.length;
    setNotice(
      overLimit || sorted.skipped.length ? { kind: 'leftOut', skipped: sorted.skipped, overLimit }
      : found.length ? undefined
      : { kind: 'nothing' },
    );
    if (!found.length) return;
    document.querySelectorAll<HTMLDialogElement>('dialog[open]').forEach((d) => d.close());
    const ids = library.add(found);
    setFilter('all');
    startAtTop();
    go(ids.length === 1 ? { view: 'photo', id: ids[0]! } : { view: 'photos' });
    requestAnimationFrame(focusHeading); // for when the overview was already open
  }

  async function trySample() {
    try {
      await addFiles([await makeSamplePhoto()]);
    } catch {
      setNotice({ kind: 'sampleFailed' });
    }
  }

  function remove(photo: Photo) {
    const at = photos.indexOf(photo);
    const next = photos[at + 1] ?? photos[at - 1];
    library.remove([photo.id]);
    go(next ? { view: 'photo', id: next.id } : { view: 'home' }, { replace: true });
  }

  function undo() {
    const ids = library.undo();
    go(ids.length === 1 ? { view: 'photo', id: ids[0]! } : { view: 'photos' }, { replace: view !== 'home' });
  }

  async function downloadZip() {
    try {
      const files = await Promise.all(
        photos.flatMap((p, i) => {
          const copy = verifiedCopy(p);
          if (!copy) return [];
          return [copy.blob.arrayBuffer().then((b) => ({ name: cleanName(i + 1, copy.format), bytes: new Uint8Array(b) }))];
        }),
      );
      download(new Blob([makeZip(files)], { type: 'application/zip' }), 'clean-photos.zip');
      setNotice(undefined);
    } catch {
      setNotice({ kind: 'zipFailed' });
    }
  }

  const openPicker = () => picker.current?.click();
  const backTo: Route = photos.length === 1 ? { view: 'photo', id: photos[0]!.id } : { view: 'photos' };

  return (
    <TextContext value={t}>
      <ThemeContext value={settings.theme}>
        <div className="app" data-view={view}>
          <a className="skip" href="#content" onClick={(e) => (e.preventDefault(), focusHeading())}>{t.app.skip}</a>
          <Header count={photos.length} progress={progress} view={view} onAdd={openPicker} onSettings={() => settingsPanel.current?.showModal()} />
          <div className="messages">
            {removed > 0 && <UndoBar count={removed} onUndo={undo} onForget={() => library.forget()} />}
            {notice && <NoticeBar notice={notice} onClose={() => setNotice(undefined)} />}
          </div>
          <main id="content">
            {view === 'home' && (
              <Home
                count={photos.length}
                backTo={backTo}
                onPick={openPicker}
                onSample={trySample}
                settings={settings}
                onSettings={change}
              />
            )}
            {view === 'photos' && (
              <Overview
                photos={photos}
                progress={progress}
                filter={filter}
                onFilter={setFilter}
                onZip={downloadZip}
                onClear={() => library.remove(photos.map((p) => p.id))}
              />
            )}
            {view === 'photo' && (
              <Detail
                photos={photos}
                index={index}
                // Moving between photos stays one step in the history, so Back leaves the photos.
                onGo={(i) => go({ view: 'photo', id: photos[i]!.id }, { replace: true })}
                onRemove={remove}
                hideStickers={hideStickers}
                onHideStickers={setHideStickers}
              />
            )}
          </main>
          <footer className="footer">{t.app.footer}</footer>
          <Settings ref={settingsPanel} settings={settings} onChange={change} />
          <DropOverlay open={dragging} />
          <input
            ref={picker}
            type="file"
            multiple
            hidden
            accept="image/jpeg,image/png,image/webp"
            onChange={(e) => {
              if (e.target.files?.length) addFiles([...e.target.files]);
              e.target.value = ''; // lets the same file be picked again
            }}
          />
        </div>
      </ThemeContext>
    </TextContext>
  );
}
