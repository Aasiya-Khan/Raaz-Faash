import { createContext, useContext, useLayoutEffect, useState } from 'react';
import { LANGUAGE } from './text';
import { useMedia } from './useMedia';

export const THEMES = ['sticker', 'filmi', 'casefile'] as const;
export const MODES = ['system', 'light', 'dark'] as const;
export const LANGUAGES = ['en', 'hinglish'] as const;
export type Theme = (typeof THEMES)[number];
export type Language = (typeof LANGUAGES)[number];

export interface SettingsState {
  theme: Theme;
  mode: (typeof MODES)[number];
  language: Language;
}

/** The only thing this app ever stores. Nothing about a photo belongs here. */
const KEY = 'raaz-faash';

function load(): SettingsState {
  let saved: Record<string, unknown> = {};
  try {
    saved = Object(JSON.parse(localStorage.getItem(KEY) ?? '{}'));
  } catch {
    // Storage can be blocked, or hold something else. The defaults still work.
  }
  const known = <T extends string>(options: readonly T[], value: unknown): T => options.find((o) => o === value) ?? options[0]!;
  return { theme: known(THEMES, saved.theme), mode: known(MODES, saved.mode), language: known(LANGUAGES, saved.language) };
}

function save(settings: SettingsState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(settings));
  } catch {
    // The choice still lasts until the page closes.
  }
}

/** The look lives in attributes on <html>, so a change restyles the page without touching what is on it. */
export function useSettings() {
  const [settings, setSettings] = useState(load);
  const systemDark = useMedia('(prefers-color-scheme: dark)');
  const dark = settings.mode === 'system' ? systemDark : settings.mode === 'dark';
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = settings.theme;
    document.documentElement.dataset.mode = dark ? 'dark' : 'light';
    document.documentElement.lang = LANGUAGE[settings.language].tag;
  }, [settings.theme, settings.language, dark]);

  const change = (part: Partial<SettingsState>) => {
    const next = { ...settings, ...part };
    setSettings(next);
    save(next);
  };
  return { settings, dark, change };
}

export const ThemeContext = createContext<Theme>('sticker');
/** For the few parts that differ in more than style. */
export const useTheme = () => useContext(ThemeContext);
