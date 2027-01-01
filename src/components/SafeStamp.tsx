import { useText } from '../useText';

/** Points of a star with rounded company: a seal, as seen on jam jars and certificates. */
const SEAL = Array.from({ length: 36 }, (_, i) => {
  const turn = (i / 36) * 2 * Math.PI;
  const r = i % 2 ? 66 : 76;
  return `${(80 + r * Math.cos(turn)).toFixed(1)} ${(80 + r * Math.sin(turn)).toFixed(1)}`;
}).join('L');

/** The ending. Only ever shown for a copy that passed the re-scan, which the page also says in words. */
export function SafeStamp() {
  const t = useText().clean;
  return (
    <div className="safe" aria-hidden="true">
      <svg viewBox="0 0 160 160" focusable="false"><path d={`M${SEAL}z`} /></svg>
      <p>{t.stamp.map((word) => <span key={word}>{word} </span>)}</p>
    </div>
  );
}
