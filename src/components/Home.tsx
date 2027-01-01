import { useState } from 'react';
import scene from '../assets/scene.svg';
import { PaperClip } from '../art/Office';
import { PeekerHand, PeekerHead } from '../art/Peeker';
import { PosterTitle } from '../art/Title';
import { formatCoordinates, formatTaken, type Sticker as Secret } from '../lib/report';
import { hrefFor, type Route } from '../routes';
import { LANGUAGES, useTheme, type SettingsState } from '../settings';
import type { Text } from '../text';
import { useMedia } from '../useMedia';
import { useText } from '../useText';
import { DropZone } from './DropZone';
import { Paper } from './Paper';
import { Privacy } from './Privacy';
import { Shout } from './Shout';
import { Sticker } from './Sticker';
import { Switch } from './Switch';
import { ThemePicker } from './ThemePicker';

/** The same made-up details as the sample photo. */
const secrets = (t: Text): Secret[] => [
  { kind: 'where', text: formatCoordinates({ lat: 51.4779, lon: -0.0015 }) },
  { kind: 'when', text: formatTaken('2026-05-03 14:22', t) },
  { kind: 'device', text: 'Example Phone 12' },
  { kind: 'who', text: 'Sam Sample' },
];

interface Props {
  count: number;
  backTo: Route;
  onPick: () => void;
  onSample: () => void;
  settings: SettingsState;
  onSettings: (change: Partial<SettingsState>) => void;
}

export function Home({ count, backTo, onPick, onSample, settings, onSettings }: Props) {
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
      <Privacy />
      <section className="looks">
        <ThemePicker
          legend={<h2 className="headline">{t.home.look}</h2>}
          theme={settings.theme}
          onChange={(theme) => onSettings({ theme })}
        />
        <Switch
          legend={t.settings.language}
          options={LANGUAGES}
          labels={t.settings.languages}
          value={settings.language}
          onChange={(language) => onSettings({ language })}
        />
      </section>
    </div>
  );
}

/** The idea in one picture: take the details off a made-up photo. */
function Example() {
  const text = useText();
  const t = text.home;
  const theme = useTheme();
  const touch = useMedia('(pointer: coarse)');
  const [gone, setGone] = useState<number[]>([]);
  const all = secrets(text);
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
          {all.map((secret, i) => (
            <Sticker
              key={secret.kind}
              {...secret}
              off={gone.includes(i)}
              action={{ label: t.remove[theme], onOff: () => setGone((before) => [...before, i]) }}
            />
          ))}
        </div>
      </div>
      <figcaption aria-live="polite">
        {gone.length === all.length ? (
          <>
            {t.done}{' '}
            <button type="button" className="text-button" onClick={() => setGone([])}>{t.again}</button>
          </>
        ) : (touch ? t.hintTouch : t.hintDrop)(t.hint[theme])}
      </figcaption>
    </figure>
  );
}
