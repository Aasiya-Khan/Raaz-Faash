import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { TornPhoto } from '../art/TornPhoto';
import { cleanName } from '../lib/clean';
import { buildReport, stickers } from '../lib/report';
import { countSecrets, totalOf } from '../lib/secrets';
import { download, verifiedCopy, type Photo, type ReadyPhoto } from '../photos';
import { focusHeading } from '../routes';
import { useReveal } from '../useReveal';
import { useText } from '../useText';
import { CleanPanel } from './CleanPanel';
import { MapWarning } from './MapWarning';
import { Paper } from './Paper';
import { PhotoStage } from './PhotoStage';
import { RawTable } from './RawTable';
import { RiskBadge } from './RiskBadge';
import { ShareCard } from './ShareCard';
import { Story } from './Story';
import { ThumbBar } from './ThumbBar';

interface Props {
  photo: Photo;
  index: number;
  total: number;
  onGo: (index: number) => void;
  onRemove: () => void;
  hideStickers: boolean;
  onHideStickers: (hide: boolean) => void;
}

/** One photo: what it gives away, and the copy that doesn't. */
export function Report(props: Props) {
  const { photo, onRemove } = props;
  const t = useText();

  // The heading is a new element once the check is done. Keep the reader on it.
  useEffect(() => {
    if (photo.status !== 'working' && document.activeElement === document.body) focusHeading();
  }, [photo.status]);

  if (photo.status === 'ready') return <ReadyReport {...props} photo={photo} />;
  const failed = photo.status === 'failed';
  return (
    <>
      <article className="sheet report" data-risk={photo.status} aria-busy={!failed}>
        <div className="stage">
          <Paper />
          <div className="stage-scene">{failed && <TornPhoto />}</div>
        </div>
        <div className="verdict">
          {failed && <RiskBadge level="failed" />}
          <h1 tabIndex={-1} className="headline verdict-title">{failed ? t.detail.failed : t.detail.checking}</h1>
          {failed && (
            <div className="verdict-reasons">
              <p>{t.failures[photo.reason]}</p>
              <p>{t.nextSteps[photo.reason]}</p>
              <p className="text-sm text-soft">{t.detail.stillHidden}</p>
            </div>
          )}
          <FileRow name={photo.name} onRemove={onRemove} />
        </div>
      </article>
      <ThumbBar {...props} />
    </>
  );
}

const FileRow = ({ name, onRemove }: { name: string; onRemove: () => void }) => {
  const t = useText().detail;
  return (
    <div className="file-row">
      <p className="file-name">{name}</p>
      <button type="button" className="text-button" aria-label={t.removeNamed(name)} onClick={onRemove}>
        {t.remove}
      </button>
    </div>
  );
};

function ReadyReport({ photo, index, onRemove, hideStickers, onHideStickers, ...bar }: Props & { photo: Photo & ReadyPhoto }) {
  const t = useText();
  const [showClean, setShowClean] = useState(false);
  const revealing = useReveal(photo.id);
  const { metadata, level } = photo;
  const report = buildReport(metadata, t);
  const filled = report.sections.filter((s) => s.findings.length);
  const absent = report.sections.filter((s) => !s.findings.length && s.kind !== 'extra').map((s) => t.kinds[s.kind].toLowerCase());
  const counts = countSecrets([metadata]);
  const copy = verifiedCopy(photo);
  const onDownload = copy && (() => {
    setShowClean(true);
    download(copy.blob, cleanName(index + 1, copy.format));
  });

  return (
    <>
      <article
        className="sheet report"
        data-risk={showClean ? 'none' : level}
        data-reveal={revealing}
        style={{ '--count': stickers(metadata.facts, t).length } as CSSProperties}
      >
        <PhotoStage
          photo={photo}
          showClean={showClean}
          onShowClean={setShowClean}
          hideStickers={hideStickers}
          onHideStickers={onHideStickers}
          revealing={revealing}
        />
        <div className="verdict">
          <div aria-live="polite">
            <RiskBadge level={showClean ? 'none' : level} />
            <h1 tabIndex={-1} className="headline verdict-title">{showClean ? t.detail.quiet : report.headline}</h1>
          </div>
          <div className="verdict-reasons">
            {showClean ? <p>{t.detail.quietBody}</p> : report.risk.reasons.map((r) => <p key={r}>{r}</p>)}
            {(showClean || level === 'none') && <p>{t.detail.notAnonymous}</p>}
            {level === 'none' && <p className="text-sm text-soft">{t.detail.maybeStripped}</p>}
          </div>
          <div className="verdict-clean">
            <CleanPanel photo={photo} onDownload={onDownload ?? (() => {})} />
          </div>
          <FileRow name={photo.name} onRemove={onRemove} />
        </div>
      </article>

      <div className="more">
        {metadata.hasMetadata && (
          <Story facts={metadata.facts} quiet={showClean}>
            {totalOf(counts) > 0 && <ShareCard counts={counts} photos={1} />}
          </Story>
        )}
        {filled.length > 0 && (
          <section className="sheet findings">
            <h2 className="headline">{t.detail.found}</h2>
            <dl className="findings-grid">
              {filled.map(({ kind, findings }) => (
                <Group key={kind} title={t.kinds[kind]}>
                  {findings.map((f) => (
                    <p key={f.label}>
                      <span className="text-soft">{f.label}: </span>
                      {/* Keeps "0.00150° W" in one piece. */}
                      <span className="finding-value">{f.value.replace(/° (?=[NSEW])/g, '°\u00a0')}</span>
                    </p>
                  ))}
                  {kind === 'where' && metadata.facts.coordinates && <MapWarning coordinates={metadata.facts.coordinates} />}
                  {kind === 'extra' && photo.hiddenUrl && <img src={photo.hiddenUrl} alt={t.detail.thumbnailAlt} className="hidden-thumb" />}
                </Group>
              ))}
            </dl>
            {absent.length > 0 && <p className="mt-6 text-soft">{t.detail.notFound(absent.join(t.detail.or))}</p>}
            <RawTable rows={metadata.raw} />
          </section>
        )}
      </div>
      {!filled.length && <RawTable rows={metadata.raw} />}
      <ThumbBar index={index} {...bar} onDownload={onDownload} />
    </>
  );
}

const Group = ({ title, children }: { title: string; children: ReactNode }) => (
  <div>
    <dt className="headline">{title}</dt>
    <dd>{children}</dd>
  </div>
);
