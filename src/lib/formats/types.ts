export type Bytes = Uint8Array<ArrayBuffer>;
export type Format = 'jpeg' | 'png' | 'webp';

/** A piece of the file that is not needed to draw the picture (ICC excepted). */
export type Block =
  | { kind: 'exif'; data: Bytes } // starts at the TIFF header
  | { kind: 'xmp'; text: string }
  | { kind: 'iptc'; data: Bytes } // IPTC-IIM records
  | { kind: 'icc'; size: number }
  | { kind: 'text'; name: string; text: string }
  | { kind: 'thumbnail'; data: Bytes | null }
  | { kind: 'video'; size: number }
  | { kind: 'other'; name: string; size: number };

export interface Parsed {
  format: Format;
  width: number;
  height: number;
  animated: boolean;
  blocks: Block[];
}

export class CorruptFileError extends Error {
  constructor(detail: string) {
    super(detail);
    this.name = 'CorruptFileError';
  }
}
