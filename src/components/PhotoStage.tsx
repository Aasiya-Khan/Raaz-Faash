import { useEffect, useState } from 'react';
import { stickers } from '../lib/report';
import { PaperClip } from '../art/Office';
import { PosterTitle } from '../art/Title';
import { verifiedCopy, type Photo, type ReadyPhoto } from '../photos';
import { useTheme } from '../settings';
import { useText } from '../useText';
import { Paper } from './Paper';
import { SafeStamp } from './SafeStamp';
import { Sticker } from './Sticker';

interface Props {
  photo: Photo & ReadyPhoto;
  showClean: boolean;
  onShowClean: (clean: boolean) => void;
  hideStickers: boolean;
  onHideStickers: (hide: boolean) => void;
  /** The photo is making its entrance. */
  revealing: boolean;
}

/** The photo with its secrets stuck along the bottom edge, where they can't cover what matters. */
export function PhotoStage({ photo, showClean, onShowClean, hideStickers, onHideStickers, revealing }: Props) {
  const t = useText();
  const theme = useTheme();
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
      <Paper />
      <div className="stage-scene">
        <div className="print">
          <img
            src={showClean && cleanUrl ? cleanUrl : photo.previewUrl}
            width={turned ? height : width}
            height={turned ? width : height}
            draggable={false}
            alt={showClean ? t.detail.cleanAlt(photo.name) : t.detail.originalAlt(photo.name)}
          />
          {theme === 'casefile' && <PaperClip />}
        </div>
        {labels.length > 0 && (
          <ul aria-hidden="true" className="tray" hidden={hideStickers}>
            {labels.map((s, i) => <Sticker key={s.text} {...s} off={showClean} order={i} />)}
          </ul>
        )}
        {showClean && verified && <SafeStamp />}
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
              {t.detail.hideStickers[theme]}
            </button>
          )}
        </div>
      )}
      {revealing && theme === 'filmi' && (
        <div className="rip" aria-hidden="true">
          <div><PosterTitle /></div>
          <div><PosterTitle /></div>
        </div>
      )}
    </div>
  );
}
