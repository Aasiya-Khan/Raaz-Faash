import { useEffect, useEffectEvent, useState } from 'react';

/** More than this in one folder is almost certainly not a folder of photos. */
const MOST_FILES = 2000;

const byName = (a: FileSystemEntry, b: FileSystemEntry) => a.name.localeCompare(b.name, undefined, { numeric: true });

async function readFolder(folder: FileSystemDirectoryEntry, files: File[]): Promise<void> {
  const reader = folder.createReader();
  const entries: FileSystemEntry[] = [];
  // Browsers hand over a folder in parts. An empty part means the end.
  for (let part: FileSystemEntry[]; entries.length < MOST_FILES; entries.push(...part)) {
    part = await new Promise<FileSystemEntry[]>((resolve) => reader.readEntries(resolve, () => resolve([])));
    if (!part.length) break;
  }
  for (const entry of entries.sort(byName)) {
    if (files.length >= MOST_FILES) return;
    if (entry.isDirectory) await readFolder(entry as FileSystemDirectoryEntry, files);
    else {
      const file = await new Promise<File | null>((resolve) => (entry as FileSystemFileEntry).file(resolve, () => resolve(null)));
      if (file) files.push(file);
    }
  }
}

/** The files in a drop, including those inside folders. Call it during the event: afterwards the drop can't be read. */
export async function droppedFiles(data: DataTransfer): Promise<File[]> {
  const items = Array.from(data.items)
    .filter((item) => item.kind === 'file')
    .map((item) => ({ entry: item.webkitGetAsEntry?.(), file: item.getAsFile() }));
  const files: File[] = [];
  for (const { entry, file } of items) {
    if (entry?.isDirectory) await readFolder(entry as FileSystemDirectoryEntry, files);
    else if (file) files.push(file);
  }
  return files;
}

/** Accepts files dropped anywhere in the window. Returns true while some are being dragged over it. */
export function useFileDrop(onDrop: (files: Promise<File[]>) => void): boolean {
  const [dragging, setDragging] = useState(false);
  const dropped = useEffectEvent(onDrop);

  useEffect(() => {
    let leaving: number | undefined;
    let shown = false;
    let fromPage = false; // a picture, link or text dragged from this page itself
    const show = (dragging: boolean) => {
      window.clearTimeout(leaving);
      if (dragging !== shown) setDragging(dragging);
      shown = dragging;
    };

    const over = (e: DragEvent) => {
      e.preventDefault(); // without this, a dropped photo or link would replace the page
      if (!e.dataTransfer) return;
      const files = !fromPage && e.dataTransfer.types.includes('Files');
      e.dataTransfer.dropEffect = files ? 'copy' : 'none';
      if (files) show(true);
    };
    // Moving from one element to the next also counts as leaving, so wait to see if the drag goes on.
    const leave = () => {
      window.clearTimeout(leaving);
      leaving = window.setTimeout(show, 100, false);
    };
    const drop = (e: DragEvent) => {
      e.preventDefault();
      show(false);
      if (!fromPage && e.dataTransfer?.types.includes('Files')) dropped(droppedFiles(e.dataTransfer));
    };
    const start = () => {
      fromPage = true;
    };
    const end = () => {
      fromPage = false;
      show(false);
    };

    const listeners: [string, (e: never) => void][] = [
      ['dragenter', over], ['dragover', over], ['dragleave', leave], ['drop', drop], ['dragstart', start], ['dragend', end],
      // These never happen during a drag. If one does, the drag ended without telling us.
      ['pointermove', end], ['pointerdown', end], ['keydown', end],
    ];
    for (const [name, listener] of listeners) window.addEventListener(name, listener as EventListener);
    return () => {
      window.clearTimeout(leaving);
      for (const [name, listener] of listeners) window.removeEventListener(name, listener as EventListener);
    };
  }, []);

  return dragging;
}
