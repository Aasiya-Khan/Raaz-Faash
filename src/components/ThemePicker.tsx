import { Preview } from '../art/Previews';
import { THEMES, type Theme } from '../settings';
import { useText } from '../useText';

/** Three small posters to choose from. Underneath they are radio buttons. */
export function ThemePicker({ theme, onChange }: { theme: Theme; onChange: (theme: Theme) => void }) {
  const t = useText().settings;
  return (
    <fieldset>
      <legend>{t.theme}</legend>
      <div className="picker">
        {THEMES.map((option) => (
          <label key={option} className="picker-option">
            <input type="radio" name="theme" value={option} checked={option === theme} onChange={() => onChange(option)} />
            <Preview theme={option} />
            <span>{t.themes[option]}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
