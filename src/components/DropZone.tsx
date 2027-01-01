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
      className={`on-bright rounded-lg rounded-br-[4rem] text-blue transition-colors ${over ? 'bg-mint' : 'bg-lemon'} ${
        compact ? 'flex flex-wrap items-center justify-between gap-4 py-5 pr-12 pl-6' : 'px-6 py-9 sm:px-10 sm:py-12'
      }`}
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
        <h2 className={`headline ${compact ? 'text-2xl' : 'text-4xl sm:text-5xl'}`}>
          {over ? 'Let go to check them' : compact ? 'Check more photos' : 'Drop your photos here'}
        </h2>
        {!compact && (
          <p className="mt-3 max-w-lg">JPEG, PNG or WebP. You can also paste one. They stay on this device and are never uploaded.</p>
        )}
      </div>
      <div className={`flex flex-wrap gap-3 ${compact ? '' : 'mt-6'}`}>
        <button type="button" className="btn btn-blue" onClick={() => input.current?.click()}>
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
    </section>
  );
}
