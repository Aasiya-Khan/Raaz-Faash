import { processPhoto, releasePhoto, type Photo, type PhotoState } from './photos';

export interface LibraryState {
  /** The photos on show, in the order they were added. */
  photos: Photo[];
  /** How many were just removed and can still be brought back. */
  removed: number;
  /** Set while photos are being checked. */
  progress?: { current: number; total: number };
}

/** Holds the photos while the page is open. Nothing here is ever stored. */
export class Library {
  private items: Photo[] = [];
  private removed = new Set<number>();
  private batch = new Set<number>();
  private nextId = 1;
  private queue = Promise.resolve();
  private listeners = new Set<() => void>();
  private state: LibraryState = { photos: [], removed: 0 };
  private process: (file: File) => Promise<PhotoState>;
  private release: (photo: Photo) => void;

  constructor(process = processPhoto, release = releasePhoto) {
    this.process = process;
    this.release = release;
  }

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };
  getState = () => this.state;

  /** Returns the new ids, in order. */
  add(files: File[]): number[] {
    this.dropRemoved();
    const added = files.map((file) => ({ id: this.nextId++, file }));
    this.items = [...this.items, ...added.map(({ id, file }): Photo => ({ id, name: file.name, status: 'working' }))];
    for (const { id, file } of added) {
      this.batch.add(id);
      // One at a time: several large photos at once can exhaust a phone's memory.
      this.queue = this.queue.then(() => this.check(id, file));
    }
    this.update();
    return added.map(({ id }) => id);
  }

  /** Hides photos. They stay in memory until forget(), so that undo() can bring them back in place. */
  remove(ids: number[]) {
    this.dropRemoved();
    this.removed = new Set(ids);
    this.update();
  }

  /** Returns the ids that came back. */
  undo(): number[] {
    const back = [...this.removed];
    this.removed.clear();
    this.update();
    return back;
  }

  forget() {
    this.dropRemoved();
    this.update();
  }

  private async check(id: number, file: File) {
    if (!this.items.some((p) => p.id === id)) return;
    // One bad photo must not stop the ones queued behind it.
    const result = await this.process(file).catch((): PhotoState => ({ status: 'failed', reason: 'unexpected' }));
    const done: Photo = { id, name: file.name, ...result };
    if (this.items.some((p) => p.id === id)) {
      this.items = this.items.map((p) => (p.id === id ? done : p));
      this.update();
    } else {
      this.release(done);
    }
  }

  private dropRemoved() {
    const gone = this.items.filter((p) => this.removed.has(p.id));
    this.items = this.items.filter((p) => !this.removed.has(p.id));
    this.removed.clear();
    gone.forEach(this.release);
  }

  private update() {
    const photos = this.items.filter((p) => !this.removed.has(p.id));
    const batch = photos.filter((p) => this.batch.has(p.id));
    const waiting = batch.filter((p) => p.status === 'working').length;
    if (!this.items.some((p) => p.status === 'working')) this.batch.clear();
    this.state = {
      photos,
      removed: this.removed.size,
      progress: waiting ? { current: batch.length - waiting + 1, total: batch.length } : undefined,
    };
    this.listeners.forEach((l) => l());
  }
}
