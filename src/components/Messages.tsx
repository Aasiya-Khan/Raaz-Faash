import type { Skipped } from '../files';
import type { Text } from '../text';
import { useText } from '../useText';
import { Icon } from './Icon';

export type Notice = { kind: 'skipped'; files: Skipped[] } | { kind: 'sampleFailed' | 'zipFailed' };

const words = (notice: Exclude<Notice, { kind: 'skipped' }>, t: Text) =>
  notice.kind === 'zipFailed' ? t.overview.zipFailed : t.add.sampleFailed;

export function NoticeBar({ notice, onClose }: { notice: Notice; onClose: () => void }) {
  const t = useText();
  return (
    <div role="alert" className="message message-notice">
      {notice.kind === 'skipped' ? <SkippedFiles files={notice.files} /> : <p>{words(notice, t)}</p>}
      <button type="button" className="message-close" aria-label={t.messages.close} onClick={onClose}>
        <Icon name="close" />
      </button>
    </div>
  );
}

/** One message for everything that wasn't a photo, with each reason said once. */
function SkippedFiles({ files }: { files: Skipped[] }) {
  const t = useText();
  const named = files.slice(0, 4).map((f) => (f.name.length > 40 ? `${f.name.slice(0, 24)}…${f.name.slice(-12)}` : f.name));
  const reasons = [...new Set(files.map((f) => f.reason))].map((r) => (r === 'unopenable' ? t.failures.unopenable : t.unsupported[r]));
  return (
    <div>
      <p className="font-semibold break-words">{t.messages.skipped(named, files.length)}</p>
      <p>{reasons.join(' ')}</p>
    </div>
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
