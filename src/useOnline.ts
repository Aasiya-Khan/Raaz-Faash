import { useSyncExternalStore } from 'react';

const subscribe = (changed: () => void) => {
  for (const event of ['online', 'offline']) window.addEventListener(event, changed);
  return () => {
    for (const event of ['online', 'offline']) window.removeEventListener(event, changed);
  };
};

/** Whether the device has a connection at all. */
export const useOnline = () => useSyncExternalStore(subscribe, () => navigator.onLine);
