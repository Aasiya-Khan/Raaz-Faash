import { useId, type ReactNode } from 'react';
import { Preview } from '../art/Previews';
import { THEMES, type Theme } from '../settings';
import { useText } from '../useText';

interface Props {
  legend: ReactNode;
  theme: Theme;
  onChange: (theme: Theme) => void;
}

/** Three small posters to choose from. Underneath they are radio buttons. */
export function ThemePicker({ legend, theme, onChange }: Props) {
  const t = useText().settings;
  const name = useId();
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className="picker">
        {THEMES.map((option) => (
          <label key={option} className="picker-option">
            <input type="radio" name={name} value={option} checked={option === theme} onChange={() => onChange(option)} />
            <Preview theme={option} />
            <span>{t.themes[option]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
