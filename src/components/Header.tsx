import type { LibraryState } from '../library';
import { hrefFor, type Route } from '../routes';
import { useText } from '../useText';
import { Icon } from './Icon';
import { Paper } from './Paper';

interface Props {
  count: number;
  progress: LibraryState['progress'];
  view: Route['view'];
  onAdd: () => void;
  onSettings: () => void;
}

export function Header({ count, progress, view, onAdd, onSettings }: Props) {
  const t = useText();
  const current = (v: Route['view']) => (v === view ? 'page' : undefined);
  const toTop = (v: Route['view']) => () => v === view && window.scrollTo(0, 0);
  return (
    <header className="bar">
      <Paper />
      <div className="bar-inner">
        <a className="logo" href={hrefFor({ view: 'home' })} aria-label={t.app.home} aria-current={current('home')} onClick={toTop('home')}>
          {t.app.name}
        </a>
        <nav aria-label={t.nav.label} className="bar-nav">
          {count > 0 && (
            <a className="bar-item" href={hrefFor({ view: 'photos' })} aria-current={current('photos')} onClick={toTop('photos')}>
              <Icon name="photos" />
              <span className="bar-text">{t.nav.all}</span>
              <span className="bar-count">{count}</span>
            </a>
          )}
          <button type="button" className="bar-item" onClick={onAdd}>
            <Icon name="add" />
            <span className="bar-text">{t.nav.add}</span>
          </button>
          <button type="button" className="bar-item" aria-haspopup="dialog" onClick={onSettings}>
            <Icon name="settings" />
            <span className="bar-text">{t.nav.settings}</span>
          </button>
        </nav>
      </div>
      {progress && progress.total > 1 && (
        <progress
          className="bar-progress"
          max={progress.total}
          value={progress.current - 1}
          aria-label={t.overview.checking(progress.current, progress.total)}
        />
      )}
    </header>
  );
}
