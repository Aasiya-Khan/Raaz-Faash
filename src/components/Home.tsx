import { useState } from 'react';
import scene from '../assets/scene.svg';
import { hrefFor, type Route } from '../routes';
import { useMedia } from '../useMedia';
import { useText } from '../useText';
import { DropZone } from './DropZone';

const SECRETS = [
  { kind: 'where', text: '51.47790° N, 0.00150° W' },
  { kind: 'when', text: '3 May 2026 at 14:22' },
  { kind: 'device', text: 'Example Phone 12' },
  { kind: 'who', text: 'Sam Sample' },
];

interface Props {
  count: number;
  backTo: Route;
  onPick: () => void;
  onSample: () => void;
}

export function Home({ count, backTo, onPick, onSample }: Props) {
  const t = useText();
  return (
    <div className="home">
      <div className="home-words">
        <h1 tabIndex={-1} className="shout">
          {t.home.shout.map((line) => <span key={line}>{line} </span>)}
        </h1>
        <p className="lede">{t.home.lede}</p>
        {count > 0 && (
          <a className="btn btn-solid home-back" href={hrefFor(backTo)}>{t.home.back(count)}</a>
        )}
      </div>
      <DropZone onPick={onPick} onSample={onSample} />
      <Example />
    </div>
  );
}

/** The idea in one picture: peel the details off a made-up photo. */
function Example() {
  const t = useText().home;
  const touch = useMedia('(pointer: coarse)');
  const [peeled, setPeeled] = useState<number[]>([]);
  const done = peeled.length === SECRETS.length;
  return (
    <figure className="example">
      <div className="example-scene">
        <div className="print"><img src={scene} width="1200" height="900" alt={t.sceneAlt} draggable={false} /></div>
        <div className="tray">
          {SECRETS.map(({ kind, text }, i) => (
            <button
              key={text}
              type="button"
              data-kind={kind}
              disabled={peeled.includes(i)}
              className={`sticker ${peeled.includes(i) ? 'peeled' : ''}`}
              onClick={() => setPeeled((all) => [...all, i])}
            >
              <span className="sr-only">{t.peel}</span>
              {text}
            </button>
          ))}
        </div>
      </div>
      <figcaption aria-live="polite">
        {done ? (
          <>
            {t.peelDone}{' '}
            <button type="button" className="text-button" onClick={() => setPeeled([])}>{t.peelAgain}</button>
          </>
        ) : touch ? t.peelHintTouch : t.peelHint}
      </figcaption>
    </figure>
  );
}
