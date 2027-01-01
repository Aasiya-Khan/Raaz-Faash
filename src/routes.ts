import { useEffect, useLayoutEffect, useMemo, useRef, useSyncExternalStore } from 'react';

/** Addresses hold a photo's number on this page and nothing about the photo itself. */
export type Route = { view: 'home' } | { view: 'photos' } | { view: 'photo'; id: number };

export function parseRoute(hash: string): Route {
  const photo = hash.match(/^#\/photo\/(\d{1,9})$/);
  if (photo) return { view: 'photo', id: Number(photo[1]) };
  return { view: hash === '#/photos' ? 'photos' : 'home' };
}

export const hrefFor = (route: Route) =>
  route.view === 'home' ? '#/' : route.view === 'photos' ? '#/photos' : `#/photo/${route.id}`;

const listeners = new Set<() => void>();
const notify = () => listeners.forEach((l) => l());

function subscribe(listener: () => void) {
  if (!listeners.size) window.addEventListener('hashchange', notify);
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (!listeners.size) window.removeEventListener('hashchange', notify);
  };
}

/** Changes the view. With `replace`, Back skips the view being left. */
export function go(route: Route, { replace = false } = {}) {
  const href = hrefFor(route);
  if (href !== location.hash) history[replace ? 'replaceState' : 'pushState'](null, '', href);
  notify();
}

export function useRoute(): Route {
  const hash = useSyncExternalStore(subscribe, () => location.hash);
  return useMemo(() => parseRoute(hash), [hash]);
}

/** Starts each view at the top with focus on its heading, and returns to the same place in the overview. */
export function useViewChange(view: Route['view'], key: string) {
  const shown = useRef(key);
  const overviewScroll = useRef(0);

  useEffect(() => {
    history.scrollRestoration = 'manual';
  }, []);

  // A layout effect, so it stops listening before the next view scrolls to the top.
  useLayoutEffect(() => {
    if (view !== 'photos') return;
    const remember = () => {
      overviewScroll.current = window.scrollY;
    };
    window.addEventListener('scroll', remember, { passive: true });
    return () => window.removeEventListener('scroll', remember);
  }, [view]);

  useLayoutEffect(() => {
    if (shown.current === key) return;
    shown.current = key;
    window.scrollTo(0, view === 'photos' ? overviewScroll.current : 0);
    focusHeading();
  }, [view, key]);

  return {
    /** For when the overview has new photos in it. */
    startAtTop: () => {
      overviewScroll.current = 0;
      window.scrollTo(0, 0);
    },
  };
}

export const focusHeading = () => document.querySelector<HTMLElement>('main h1')?.focus({ preventScroll: true });
