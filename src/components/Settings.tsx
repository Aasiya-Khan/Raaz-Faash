import type { RefObject } from 'react';
import { LANGUAGES, MODES, type SettingsState } from '../settings';
import { useText } from '../useText';
import { Switch } from './Switch';
import { ThemePicker } from './ThemePicker';

interface Props {
  ref: RefObject<HTMLDialogElement | null>;
  settings: SettingsState;
  onChange: (change: Partial<SettingsState>) => void;
}

export function Settings({ ref, settings, onChange }: Props) {
  const t = useText().settings;
  return (
    <dialog
      ref={ref}
      aria-label={t.title}
      className="panel settings"
      // A click on the dialog itself, rather than its contents, is a click outside the panel.
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
    >
      <div className="settings-inner">
        <h2 className="headline panel-title">{t.title}</h2>
        <ThemePicker legend={t.theme} theme={settings.theme} onChange={(theme) => onChange({ theme })} />
        <Switch legend={t.mode} options={MODES} labels={t} value={settings.mode} onChange={(mode) => onChange({ mode })} />
        <Switch legend={t.language} options={LANGUAGES} labels={t.languages} value={settings.language} onChange={(language) => onChange({ language })} />
        <button type="button" className="btn btn-solid" onClick={() => ref.current?.close()}>{t.done}</button>
      </div>
    </dialog>
  );
}
