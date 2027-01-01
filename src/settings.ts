import { useLayoutEffect, useState } from 'react';
import { useMedia } from './useMedia';

export const MODES = ['system', 'light', 'dark'] as const;

export interface SettingsState {
  mode: (typeof MODES)[number];
}

export function useSettings() {
  const [settings, setSettings] = useState<SettingsState>({ mode: 'system' });
  const systemDark = useMedia('(prefers-color-scheme: dark)');
  const dark = settings.mode === 'system' ? systemDark : settings.mode === 'dark';
  useLayoutEffect(() => {
    document.documentElement.dataset.mode = dark ? 'dark' : 'light';
  }, [dark]);
  return { settings, change: (change: Partial<SettingsState>) => setSettings((s) => ({ ...s, ...change })) };
}
