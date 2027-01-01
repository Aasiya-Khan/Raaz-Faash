import { useState } from 'react';
import { useText } from '../useText';

interface Props {
  onFiles: (files: File[]) => void;
  onPick: () => void;
  onSample: () => void;
}

export function DropZone({ onFiles, onPick, onSample }: Props) {
  const t = useText().add;
  const [over, setOver] = useState(false);

  return (
    <section
      aria-label={t.title}
      className="drop"
      data-over={over}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOver(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onFiles([...e.dataTransfer.files]);
      }}
    >
      <div>
        <h2 className="headline drop-title">{t.title}</h2>
        <p className="mt-2 max-w-lg">{t.body}</p>
      </div>
      <div className="flex flex-wrap gap-3">
        <button type="button" className="btn btn-ink" onClick={onPick}>{t.choose}</button>
        <button type="button" className="btn btn-line" onClick={onSample}>{t.sample}</button>
      </div>
    </section>
  );
}
