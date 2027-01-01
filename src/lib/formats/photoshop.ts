import { hasAscii, view } from './bytes';
import type { Block, Bytes } from './types';

/** Photoshop "image resources": where JPEGs keep IPTC and a second thumbnail. */
export function parsePhotoshop(data: Bytes): Block[] {
  const blocks: Block[] = [];
  const dv = view(data);
  let p = 0;
  while (p + 12 <= data.length && hasAscii(data, p, '8BIM')) {
    const id = dv.getUint16(p + 4);
    const nameLength = data[p + 6]! + 1;
    const sizeAt = p + 6 + nameLength + (nameLength % 2);
    if (sizeAt + 4 > data.length) break;
    const size = dv.getUint32(sizeAt);
    const body = data.slice(sizeAt + 4, sizeAt + 4 + size);
    if (id === 0x0404) blocks.push({ kind: 'iptc', data: body });
    else if (id === 0x0409 || id === 0x040c) blocks.push({ kind: 'thumbnail', data: id === 0x040c ? body.slice(28) : null });
    p = sizeAt + 4 + size + (size % 2);
  }
  return blocks.length ? blocks : [{ kind: 'other', name: 'Photoshop data', size: data.length }];
}
