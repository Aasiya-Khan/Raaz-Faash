import type { RefObject } from 'react';
import { MODES, type SettingsState } from '../settings';
import { useText } from '../useText';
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
        <ThemePicker theme={settings.theme} onChange={(theme) => onChange({ theme })} />
        <fieldset>
          <legend>{t.mode}</legend>
          <div className="switch">
            {MODES.map((mode) => (
              <label key={mode}>
                <input type="radio" name="mode" value={mode} checked={settings.mode === mode} onChange={() => onChange({ mode })} />
                <span>{t[mode]}</span>
              </label>
            ))}
          </div>
        </fieldset>
        <button type="button" className="btn btn-solid" onClick={() => ref.current?.close()}>{t.done}</button>
      </div>
    </dialog>
  );
}
