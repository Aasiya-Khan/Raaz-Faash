import { useLayoutEffect, useState, useSyncExternalStore } from 'react';

export const MODES = ['system', 'light', 'dark'] as const;

export interface SettingsState {
  mode: (typeof MODES)[number];
}

const prefersDark = () => window.matchMedia('(prefers-color-scheme: dark)');
const watchSystem = (listener: () => void) => {
  const query = prefersDark();
  query.addEventListener('change', listener);
  return () => query.removeEventListener('change', listener);
};

export function useSettings() {
  const [settings, setSettings] = useState<SettingsState>({ mode: 'system' });
  const systemDark = useSyncExternalStore(watchSystem, () => prefersDark().matches);
  const dark = settings.mode === 'system' ? systemDark : settings.mode === 'dark';
  useLayoutEffect(() => {
    document.documentElement.dataset.mode = dark ? 'dark' : 'light';
  }, [dark]);
  return { settings, change: (change: Partial<SettingsState>) => setSettings((s) => ({ ...s, ...change })) };
}
