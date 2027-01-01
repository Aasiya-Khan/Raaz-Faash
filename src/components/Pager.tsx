import { useLayoutEffect, useRef } from 'react';
import type { Photo } from '../photos';
import { useText } from '../useText';
import { Icon } from './Icon';

interface Props {
  photos: Photo[];
  index: number;
  onGo: (index: number) => void;
}

/** Previous, "2 of 5", Next and the strip. On phones the two buttons move to the thumb bar. */
export function Pager({ photos, index, onGo }: Props) {
  const t = useText();
  const strip = useRef<HTMLOListElement>(null);

  // Keeps the current photo in the middle of the strip, without scrolling the page.
  useLayoutEffect(() => {
    const list = strip.current;
    const item = list?.children[index] as HTMLElement | undefined;
    if (list && item) list.scrollLeft = item.offsetLeft - (list.clientWidth - item.clientWidth) / 2;
  }, [index, photos.length]);

  return (
    <div className="pager">
      <div className="pager-steps">
        <button type="button" className="step step-previous" disabled={index === 0} onClick={() => onGo(index - 1)}>
          <Icon name="previous" />
          {t.detail.previous}
        </button>
        <p className="pager-position">{t.detail.position(index + 1, photos.length)}</p>
        <button type="button" className="step step-next" disabled={index === photos.length - 1} onClick={() => onGo(index + 1)}>
          {t.detail.next}
          <Icon name="next" />
        </button>
      </div>
      <nav aria-label={t.detail.strip} className="strip-nav">
        <ol ref={strip} className="strip" data-no-swipe>
          {photos.map((p, i) => {
            const level = p.status === 'ready' ? p.level : p.status;
            return (
              <li key={p.id}>
                <button
                  type="button"
                  className="strip-item"
                  data-risk={level}
                  aria-label={t.detail.stripItem(i + 1, t.risk[level])}
                  aria-current={i === index ? 'true' : undefined}
                  onClick={() => onGo(i)}
                >
                  {p.status === 'ready' && <img src={p.smallUrl} alt="" draggable={false} />}
                </button>
              </li>
            );
          })}
        </ol>
      </nav>
    </div>
  );
}
