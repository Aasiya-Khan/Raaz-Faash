import { useEffect, useState } from 'react';
import { stickers } from '../lib/report';
import type { ReadyPhoto } from '../photos';

interface Props {
  photo: ReadyPhoto;
  name: string;
  showClean: boolean;
  onShowClean: (clean: boolean) => void;
}

/** The photo with its leaked details stuck on. They peel off on the clean copy. */
export function PhotoStage({ photo, name, showClean, onShowClean }: Props) {
  const [cleanUrl, setCleanUrl] = useState<string>();
  const verified = photo.clean?.verification.clean ? photo.clean.blob : undefined;
  useEffect(() => {
    if (!verified) return;
    const url = URL.createObjectURL(verified);
    setCleanUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [verified]);

  const labels = stickers(photo.metadata.facts);
  const canCompare = !!cleanUrl && photo.metadata.hasMetadata;
  return (
    <div className={`on-bright flex flex-col justify-between gap-5 p-5 text-blue transition-colors duration-500 ${showClean ? 'bg-mint' : 'bg-risk'}`}>
      <div className="relative my-auto flex min-h-56 items-center justify-center overflow-hidden py-2">
        <img
          src={showClean && cleanUrl ? cleanUrl : photo.previewUrl}
          alt={showClean ? `Clean copy of ${name}` : `Your photo, ${name}`}
          className="max-h-112 max-w-full rounded-md object-contain"
        />
        {labels.length > 0 && (
          <div aria-hidden="true" className="pointer-events-none absolute inset-x-3 bottom-4 flex flex-col items-start gap-1.5">
            {labels.map((s) => (
              <span key={s.text} data-kind={s.kind} className={`sticker ${showClean ? 'peeled' : ''}`}>
                {s.text}
              </span>
            ))}
          </div>
        )}
      </div>
      {canCompare && (
        <div role="group" aria-label="Which version to show" className="flex self-center rounded-full bg-white/60 p-1">
          {[false, true].map((clean) => (
            <button
              key={String(clean)}
              type="button"
              aria-pressed={showClean === clean}
              className={`min-h-11 cursor-pointer rounded-full px-5 font-semibold ${showClean === clean ? 'bg-blue text-white' : ''}`}
              onClick={() => onShowClean(clean)}
            >
              {clean ? 'Clean copy' : 'Original'}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
