import { describe, expect, it } from 'vitest';
import { Library } from '../src/library';
import type { Photo, PhotoState } from '../src/photos';
import { hrefFor, parseRoute } from '../src/routes';

/** A library whose checks finish only when the test says so. */
function setUp() {
  const waiting: { name: string; finish: (fail?: boolean) => Promise<void> }[] = [];
  const released: string[] = [];
  const library = new Library(
    (file) =>
      new Promise<PhotoState>((resolve, reject) => {
        const settle = () => new Promise<void>((done) => setTimeout(done));
        waiting.push({
          name: file.name,
          finish: (fail) => (fail ? reject(new Error()) : resolve({ status: 'failed', reason: 'damaged' }), settle()),
        });
      }),
    (photo: Photo) => released.push(photo.name),
  );
  const add = (...names: string[]) => library.add(names.map((n) => new File(['x'], n)));
  const names = () => library.getState().photos.map((p) => p.name);
  return { library, waiting, released, add, names };
}
const settle = () => new Promise<void>((done) => setTimeout(done));

describe('library', () => {
  it('checks one photo at a time, counts them, and survives a failure', async () => {
    const { library, waiting, add } = setUp();
    add('a', 'b', 'c');
    await settle();
    expect(waiting.map((w) => w.name)).toEqual(['a']);
    expect(library.getState().progress).toEqual({ current: 1, total: 3 });
    await waiting[0]!.finish(true);
    expect(waiting.map((w) => w.name)).toEqual(['a', 'b']);
    expect(library.getState().photos[0]).toMatchObject({ status: 'failed', reason: 'unexpected' });
    expect(library.getState().progress).toEqual({ current: 2, total: 3 });
    await waiting[1]!.finish();
    await waiting[2]!.finish();
    expect(library.getState().progress).toBeUndefined();
    add('d');
    expect(library.getState().progress).toEqual({ current: 1, total: 1 });
  });

  it('puts removed photos back in their place, still being checked', async () => {
    const { library, waiting, released, add, names } = setUp();
    const ids = add('a', 'b', 'c');
    await settle();
    library.remove([ids[1]!]);
    expect(names()).toEqual(['a', 'c']);
    expect(library.getState().removed).toBe(1);
    await waiting[0]!.finish();
    await waiting[1]!.finish();
    expect(library.undo()).toEqual([ids[1]]);
    expect(names()).toEqual(['a', 'b', 'c']);
    expect(library.getState().photos[1]!.status).toBe('failed');
    expect(released).toEqual([]);
  });

  it('lets go of each photo exactly once, including one that is still being checked', async () => {
    const { library, waiting, released, add } = setUp();
    const first = add('a', 'b', 'c');
    await settle();
    library.remove(first);
    expect(released).toEqual([]);
    library.forget();
    expect(released).toEqual(['a', 'b', 'c']);
    await waiting[0]!.finish();
    expect(released).toEqual(['a', 'b', 'c', 'a']); // the finished check's own pictures
    expect(waiting).toHaveLength(1); // b and c were never started
    expect(library.undo()).toEqual([]);
  });

  it('forgets earlier removals when photos are added or removed again', () => {
    const { library, released, add, names } = setUp();
    const [a, b] = add('a', 'b', 'c');
    library.remove([a!]);
    library.remove([b!]);
    expect(released).toEqual(['a']);
    add('d');
    expect(released).toEqual(['a', 'b']);
    expect(names()).toEqual(['c', 'd']);
  });
});

describe('addresses', () => {
  it('reads and writes the three views, and treats anything else as Home', () => {
    for (const hash of ['#/', '#/photos', '#/photo/12']) expect(hrefFor(parseRoute(hash))).toBe(hash);
    for (const hash of ['', '#', '#/photo/', '#/photo/x', '#/photo/1/2', '#content']) expect(parseRoute(hash)).toEqual({ view: 'home' });
  });
});
