import { MOST_PHOTOS, type Skipped } from '../files';
import { useText } from '../useText';
import { Icon } from './Icon';

export type Notice =
  | { kind: 'sampleFailed' | 'zipFailed' | 'nothing' }
  /** What was left out of the last files to be added. */
  | { kind: 'leftOut'; skipped: Skipped[]; overLimit: number };

export function NoticeBar({ notice, onClose }: { notice: Notice; onClose: () => void }) {
  const t = useText();
  return (
    <div role="alert" className="message message-notice">
      <div>
        {notice.kind === 'sampleFailed' && <p>{t.add.sampleFailed}</p>}
        {notice.kind === 'zipFailed' && <p>{t.overview.zipFailed}</p>}
        {notice.kind === 'nothing' && <p>{t.messages.nothing}</p>}
        {notice.kind === 'leftOut' && notice.skipped.length > 0 && <SkippedFiles files={notice.skipped} />}
        {notice.kind === 'leftOut' && notice.overLimit > 0 && <p>{t.messages.full(notice.overLimit, MOST_PHOTOS)}</p>}
      </div>
      <button type="button" className="message-close" aria-label={t.messages.close} onClick={onClose}>
        <Icon name="close" />
      </button>
    </div>
  );
}

const short = (name: string) => (name.length > 40 ? `${name.slice(0, 24)}…${name.slice(-12)}` : name);

/** One message for everything that wasn't a photo, with each reason said once. */
function SkippedFiles({ files }: { files: Skipped[] }) {
  const t = useText();
  const reasons = [...new Set(files.map((f) => f.reason))];
  return (
    <>
      <p className="font-semibold">{t.messages.skipped(files.length)}</p>
      {reasons.map((reason) => {
        const names = files.filter((f) => f.reason === reason).map((f) => short(f.name));
        return (
          <p key={reason} className="break-words">
            {t.messages.names(names.slice(0, 3), Math.max(0, names.length - 3))}
            {reason === 'unopenable' ? t.failures.unopenable : t.unsupported[reason]}
          </p>
        );
      })}
    </>
  );
}

export function UndoBar({ count, onUndo, onForget }: { count: number; onUndo: () => void; onForget: () => void }) {
  const t = useText().undo;
  return (
    <div role="status" className="message message-undo">
      <p className="font-semibold">{t.removed(count)}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className="btn btn-solid btn-small" onClick={onUndo}>{t.undo}</button>
        <button type="button" className="btn btn-line btn-small" onClick={onForget}>{t.forget}</button>
      </div>
    </div>
  );
}
