import { expect, it } from 'vitest';
import { sortFiles } from '../src/files';
import { ascii } from '../src/lib/formats/bytes';
import * as fx from './fixtures';

it('sorts files by what is inside them, not by name', async () => {
  const unreadable = new File(['x'], 'moved.jpg');
  unreadable.slice = () => ({ arrayBuffer: () => Promise.reject(new Error('gone')) }) as unknown as Blob;
  const { photos, skipped } = await sortFiles([
    new File([fx.plainJpeg()], 'photo.txt'),
    new File([ascii('hello')], 'fake.jpg'),
    new File([fx.makePng()], '.hidden.png'),
    new File([ascii('\0\0\0\x18ftypheic')], 'phone.jpg'),
    new File([], 'empty.jpg'),
    new File([ascii('Bud1')], '.DS_Store'),
    new File([ascii('x')], 'Thumbs.db'),
    unreadable,
  ]);
  expect(photos.map((f) => f.name)).toEqual(['photo.txt', '.hidden.png']);
  expect(skipped).toEqual([
    { name: 'fake.jpg', reason: 'unknown' },
    { name: 'phone.jpg', reason: 'heic' },
    { name: 'empty.jpg', reason: 'empty' },
    { name: 'moved.jpg', reason: 'unopenable' },
  ]);
});
