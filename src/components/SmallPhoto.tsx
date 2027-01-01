import { TornPhoto } from '../art/TornPhoto';
import type { Photo } from '../photos';

/** The small picture on a card or in the strip. Only decoration: the words beside it say the same. */
export function SmallPhoto({ photo }: { photo: Photo }) {
  if (photo.status === 'ready') return <img src={photo.smallUrl} alt="" draggable={false} />;
  return photo.status === 'failed' && <TornPhoto />;
}
