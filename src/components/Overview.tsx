import { useMemo, useState } from 'react';
import { findLinks, findPatterns } from '../lib/patterns';
import { buildReport } from '../lib/report';
import { countSecrets, totalOf } from '../lib/secrets';
import type { LibraryState } from '../library';
import { verifiedCopy, type Photo } from '../photos';
import { hrefFor } from '../routes';
import { useTheme } from '../settings';
import { useMedia } from '../useMedia';
import { useText } from '../useText';
import { Paper } from './Paper';
import { RedString } from './RedString';
import { RiskBadge, type Level } from './RiskBadge';
import { ShareCard } from './ShareCard';

export type Filter = Level | 'all';
const FILTERS: Filter[] = ['all', 'high', 'medium', 'low', 'none', 'failed'];

const levelOf = (photo: Photo): Level => (photo.status === 'ready' ? photo.level : photo.status);

interface Props {
  photos: Photo[];
  progress: LibraryState['progress'];
  filter: Filter;
  onFilter: (filter: Filter) => void;
  onZip: () => void;
  onClear: () => void;
}

export function Overview({ photos, progress, filter, onFilter, onZip, onClear }: Props) {
  const t = useText();
  const theme = useTheme();
  const count = (f: Filter) => (f === 'all' ? photos.length : photos.filter((p) => levelOf(p) === f).length);
  const active = count(filter) ? filter : 'all';
  const shown = photos.flatMap((photo, i) => (active === 'all' || levelOf(photo) === active ? [{ photo, number: i + 1 }] : []));
  const choices = FILTERS.filter(count);
  const copies = photos.filter(verifiedCopy).length;
  const read = useMemo(() => photos.flatMap((p) => (p.status === 'ready' ? [p.metadata] : [])), [photos]);
  const patterns = useMemo(() => findPatterns(read.map((m) => m.facts), t), [read, t]);
  const counts = useMemo(() => countSecrets(read), [read]);
  const links = useMemo(() => findLinks(photos.map((p) => (p.status === 'ready' ? p.metadata.facts : undefined))), [photos]);

  const title = t.overview.title(count('high') + count('medium'), photos.length);
  // Read aloud when checking starts and ends, and when the filter changes, but not for every photo.
  const status = progress ? t.overview.checkingAll(progress.total) : active === 'all' ? title : t.overview.showing(shown.length, photos.length);

  return (
    <div className="overview" data-together={patterns.length > 0}>
      <div className="overview-head">
        <p role="status" className="sr-only">{status}</p>
        <h1 tabIndex={-1} className="headline overview-title">
          {progress ? t.overview.checking(progress.current, progress.total) : title}
        </h1>
        <div className="flex flex-wrap gap-3">
          {copies > 1 && (
            <button type="button" className="btn btn-solid" onClick={onZip}>{t.overview.zip(copies)}</button>
          )}
          <button type="button" className="btn btn-line" onClick={onClear}>{t.overview.clear}</button>
        </div>
      </div>

      {patterns.length > 0 && <Together patterns={patterns} />}

      <section className="overview-grid" aria-label={t.overview.grid}>
        {choices.length > 2 && (
          <div role="group" aria-label={t.overview.filters} className="filters">
            {choices.map((f) => (
              <button key={f} type="button" className="filter" data-risk={f} aria-pressed={f === active} onClick={() => onFilter(f)}>
                {t.overview.filter[f]} <span className="filter-count">{count(f)}</span>
              </button>
            ))}
          </div>
        )}
        <div className="board">
          <ul className="cards">
            {shown.map(({ photo, number }) => <Card key={photo.id} photo={photo} number={number} />)}
          </ul>
          {theme === 'casefile' && active === 'all' && links.length > 0 && <RedString links={links} />}
        </div>
        {!progress && totalOf(counts) > 0 && (
          <div className="share-row">
            <Paper />
            <p className="headline">{t.share.headline(totalOf(counts), read.length).map((line) => line.text).join(' ')}.</p>
            <ShareCard counts={counts} photos={read.length} />
          </div>
        )}
      </section>
    </div>
  );
}

/** Small screens show the most important line, so the photos stay in view. */
function Together({ patterns }: { patterns: string[] }) {
  const t = useText().together;
  const wide = useMedia('(min-width: 64rem)');
  const [all, setAll] = useState(false);
  const shown = wide || all ? patterns : patterns.slice(0, 1);
  const more = patterns.length - shown.length;
  return (
    <section className="together">
      <Paper />
      <h2 className="headline">{t.title}</h2>
      <ul>{shown.map((p) => <li key={p}>{p}</li>)}</ul>
      {more > 0 && <button type="button" className="text-button" onClick={() => setAll(true)}>{t.more(more)}</button>}
    </section>
  );
}

function Card({ photo, number }: { photo: Photo; number: number }) {
  const t = useText();
  const level = levelOf(photo);
  const finding =
    photo.status === 'ready' ? buildReport(photo.metadata, t).headline : photo.status === 'failed' ? t.failures[photo.reason] : '';
  return (
    <li className="card" data-risk={level} aria-busy={photo.status === 'working'}>
      <a href={hrefFor({ view: 'photo', id: photo.id })}>
        <span className="sr-only">{t.overview.item(number)}. </span>
        <span className="card-photo">{photo.status === 'ready' && <img src={photo.smallUrl} alt="" draggable={false} />}</span>
        <RiskBadge level={level} />
        <span className="card-finding">{finding}</span>
        <span className="card-name">{photo.name}</span>
      </a>
    </li>
  );
}
