import { useEffect, useState } from 'react';
import { stickers } from '../lib/report';
import { verifiedCopy, type Photo, type ReadyPhoto } from '../photos';
import { useText } from '../useText';

interface Props {
  photo: Photo & ReadyPhoto;
  showClean: boolean;
  onShowClean: (clean: boolean) => void;
  hideStickers: boolean;
  onHideStickers: (hide: boolean) => void;
}

/** The photo with its secrets stuck along the bottom edge, where they can't cover what matters. */
export function PhotoStage({ photo, showClean, onShowClean, hideStickers, onHideStickers }: Props) {
  const t = useText();
  const [cleanUrl, setCleanUrl] = useState<string>();
  const verified = verifiedCopy(photo)?.blob;
  useEffect(() => {
    if (!verified) return;
    const url = URL.createObjectURL(verified);
    setCleanUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [verified]);

  const labels = stickers(photo.metadata.facts, t);
  const canCompare = !!cleanUrl && photo.metadata.hasMetadata;
  const { width, height } = photo.metadata.parsed;
  const turned = photo.metadata.orientation >= 5;
  return (
    <div className="stage" data-clean={showClean}>
      <div className="stage-scene">
        <div className="print">
          <img
            src={showClean && cleanUrl ? cleanUrl : photo.previewUrl}
            width={turned ? height : width}
            height={turned ? width : height}
            draggable={false}
            alt={showClean ? t.detail.cleanAlt(photo.name) : t.detail.originalAlt(photo.name)}
          />
        </div>
        {labels.length > 0 && (
          <ul aria-hidden="true" className="tray" hidden={hideStickers}>
            {labels.map((s) => (
              <li key={s.text} data-kind={s.kind} className={`sticker ${showClean ? 'peeled' : ''}`}>{s.text}</li>
            ))}
          </ul>
        )}
      </div>
      {(canCompare || labels.length > 0) && (
        <div className="stage-controls">
          {canCompare && (
            <div role="group" aria-label={t.detail.versions} className="switch">
              {[false, true].map((clean) => (
                <button key={String(clean)} type="button" aria-pressed={showClean === clean} onClick={() => onShowClean(clean)}>
                  {clean ? t.detail.clean : t.detail.original}
                </button>
              ))}
            </div>
          )}
          {labels.length > 0 && !showClean && (
            <button type="button" className="text-button" aria-pressed={hideStickers} onClick={() => onHideStickers(!hideStickers)}>
              {t.detail.hideStickers}
            </button>
          )}
        </div>
      )}
    </div>
  );
}
