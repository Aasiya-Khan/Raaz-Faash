import { useRef, useState } from 'react';

interface Props {
  compact: boolean;
  onFiles: (files: File[]) => void;
  onSample: () => void;
}

export function DropZone({ compact, onFiles, onSample }: Props) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);

  return (
    <section
      aria-label="Add photos"
      className={`drop-tag flex gap-5 pr-10 pl-5 sm:pl-8 ${compact ? 'py-5' : 'py-10 sm:py-14'}`}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onFiles([...e.dataTransfer.files]);
      }}
    >
      <div className={`w-full rounded border-2 border-dashed p-5 ${over ? 'border-[#14212b] bg-white/50' : 'border-[#14212b]/45'}`}>
        <h2 className={`font-display leading-tight font-bold ${compact ? 'text-2xl' : 'text-3xl sm:text-4xl'}`}>
          {over ? 'Let go to check them' : compact ? 'Check more photos' : 'Drop photos here'}
        </h2>
        {!compact && <p className="mt-2 max-w-md">JPEG, PNG or WebP. They stay on this device and are never uploaded.</p>}
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="button" className="btn bg-[#14212b] text-white hover:bg-[#33444f]" onClick={() => input.current?.click()}>
            Choose photos
          </button>
          {!compact && (
            <button type="button" className="btn btn-line" onClick={onSample}>
              Try a sample photo
            </button>
          )}
        </div>
        <input
          ref={input}
          type="file"
          multiple
          hidden
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => {
            onFiles([...(e.target.files ?? [])]);
            e.target.value = ''; // lets the same file be picked again
          }}
        />
      </div>
    </section>
  );
}
