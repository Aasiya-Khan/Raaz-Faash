import { useState } from 'react';
import scene from '../assets/scene.svg';
import { PaperClip } from '../art/Office';
import { PeekerHand, PeekerHead } from '../art/Peeker';
import { PosterTitle } from '../art/Title';
import type { SecretKind } from '../lib/report';
import { hrefFor, type Route } from '../routes';
import { useTheme } from '../settings';
import { useMedia } from '../useMedia';
import { useText } from '../useText';
import { DropZone } from './DropZone';
import { Paper } from './Paper';
import { Shout } from './Shout';
import { Sticker } from './Sticker';

const SECRETS: { kind: SecretKind; text: string }[] = [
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
  const theme = useTheme();
  return (
    <div className="home">
      <div className="home-words">
        {theme === 'filmi' && <PosterTitle />}
        <Shout lines={t.home.shout} />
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

/** The idea in one picture: take the details off a made-up photo. */
function Example() {
  const t = useText().home;
  const theme = useTheme();
  const touch = useMedia('(pointer: coarse)');
  const [gone, setGone] = useState<number[]>([]);
  return (
    <figure className="example">
      <div className="example-scene">
        {theme === 'filmi' && <PeekerHead />}
        <Paper />
        <div className="print">
          <img src={scene} width="1200" height="900" alt={t.sceneAlt} draggable={false} />
          {theme === 'casefile' && <PaperClip />}
          {theme === 'filmi' && <><PeekerHand side="left" /><PeekerHand side="right" /></>}
        </div>
        <div className="tray">
          {SECRETS.map(({ kind, text }, i) => (
            <Sticker
              key={text}
              kind={kind}
              text={text}
              off={gone.includes(i)}
              action={{ label: t.remove[theme], onOff: () => setGone((all) => [...all, i]) }}
            />
          ))}
        </div>
      </div>
      <figcaption aria-live="polite">
        {gone.length === SECRETS.length ? (
          <>
            {t.done}{' '}
            <button type="button" className="text-button" onClick={() => setGone([])}>{t.again}</button>
          </>
        ) : (touch ? t.hintTouch : t.hintDrop)(t.hint[theme])}
      </figcaption>
    </figure>
  );
}
