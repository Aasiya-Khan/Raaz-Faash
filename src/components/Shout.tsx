import { useLayoutEffect, useRef } from 'react';
import { useTheme } from '../settings';

/** Makes every line fill the width. The theme's --fit says how: by stretching the letters first, by size alone, or not at all. */
function fit(box: HTMLElement) {
  const how = getComputedStyle(box).getPropertyValue('--fit').trim();
  for (const line of box.children as HTMLCollectionOf<HTMLElement>) {
    line.style.fontStretch = line.style.fontSize = '';
    if (!box.clientWidth || (how !== 'stretch' && how !== 'size')) continue;
    const widthAt = (stretch: number) => {
      line.style.fontStretch = `${stretch}%`;
      return line.offsetWidth;
    };
    if (how === 'stretch') {
      const [narrow, normal, wide] = [widthAt(50), widthAt(100), widthAt(150)];
      const wanted = box.clientWidth;
      const stretch =
        wanted < normal ? 50 + (50 * (wanted - narrow)) / (normal - narrow) : 100 + (50 * (wanted - normal)) / (wide - normal);
      if (wide > narrow) widthAt(Math.min(150, Math.max(50, stretch)));
    }
    // What stretching couldn't do, size does.
    line.style.fontSize = `${(parseFloat(getComputedStyle(line).fontSize) * box.clientWidth) / line.offsetWidth}px`;
  }
}

interface Props {
  lines: string[];
  /** The page's heading, unless it is only decoration. */
  as?: 'h1' | 'p';
  className?: string;
  /** Change this when the lettering becomes visible, so it can be measured. */
  shown?: boolean;
}

/** Lettering that gets louder as it gets wider. */
export function Shout({ lines, as: Tag = 'h1', className = '', shown }: Props) {
  const ref = useRef<HTMLHeadingElement & HTMLParagraphElement>(null);
  const theme = useTheme();
  useLayoutEffect(() => {
    const box = ref.current!;
    let width = -1;
    const refit = () => fit(box);
    // Fitting changes the height, which would set the observer off again.
    const observer = new ResizeObserver(() => {
      if (box.clientWidth === width) return;
      width = box.clientWidth;
      refit();
    });
    observer.observe(box);
    refit();
    document.fonts.addEventListener('loadingdone', refit);
    return () => {
      observer.disconnect();
      document.fonts.removeEventListener('loadingdone', refit);
    };
  }, [lines, theme, shown]);
  return (
    <Tag ref={ref} tabIndex={Tag === 'h1' ? -1 : undefined} className={`shout ${className}`}>
      {lines.map((line) => <span key={line}>{line} </span>)}
    </Tag>
  );
}
