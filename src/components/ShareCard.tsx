import { useEffect, useEffectEvent, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { makeCard, wordsFor, type CardInput } from '../card/make';
import { download } from '../photos';
import { useTheme } from '../settings';
import { useText } from '../useText';

type Card = { status: 'making' | 'heldBack' | 'failed' } | { status: 'ready'; blob: Blob; url: string };

/** A button that makes a picture to show off with. It is only ever given numbers, never the photo. */
export function ShareCard(input: CardInput) {
  const t = useText().share;
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" className="btn btn-line" onClick={() => setOpen(true)}>{t.open}</button>
      {open && createPortal(<ShareDialog {...input} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function ShareDialog({ onClose, ...input }: CardInput & { onClose: () => void }) {
  const text = useText();
  const t = text.share;
  const theme = useTheme();
  const ref = useRef<HTMLDialogElement>(null);
  const [card, setCard] = useState<Card>({ status: 'making' });
  const make = useEffectEvent(() => makeCard(input, theme, text));

  useLayoutEffect(() => ref.current!.showModal(), []);
  useEffect(() => {
    let url: string | undefined;
    let closed = false;
    make().then(
      (made) => {
        if (closed) return;
        if (made === 'heldBack') return setCard({ status: made });
        url = URL.createObjectURL(made);
        setCard({ status: 'ready', blob: made, url });
      },
      () => closed || setCard({ status: 'failed' }),
    );
    return () => {
      closed = true;
      if (url) URL.revokeObjectURL(url);
    };
  }, []);

  const { headline, secrets } = wordsFor(input, text);
  const described = `${headline.map((line) => line.text).join(' ')}. ${secrets.map((s) => `${s.label}: ${s.count}`).join(', ')}.`;
  return (
    <dialog
      ref={ref}
      aria-label={t.title}
      className="panel share"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <div className="share-inner">
        <div className="share-card">{card.status === 'ready' && <img src={card.url} width="1080" height="1350" alt={described} />}</div>
        <div className="share-words">
          <h2 className="headline panel-title">{t.title}</h2>
          <p>{t.body}</p>
          <p role="status" className="share-status">{card.status === 'ready' ? t.verified : t[card.status]}</p>
          <div className="share-buttons">
            {card.status === 'ready' && (
              <button type="button" className="btn btn-solid" onClick={() => download(card.blob, 'raaz-faash-card.png')}>{t.download}</button>
            )}
            <button type="button" className="btn btn-line" onClick={() => ref.current?.close()}>{t.close}</button>
          </div>
        </div>
      </div>
    </dialog>
  );
}
