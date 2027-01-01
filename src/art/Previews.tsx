import type { Theme } from '../settings';
import { CONFIDENTIAL, TITLE } from './lettering';
import { PeekerHead } from './Peeker';

/** Tiny posters for the theme picker. Drawn, so that looking at them loads no fonts. */
const frame = { viewBox: '0 0 160 110', 'aria-hidden': true, focusable: false, className: 'preview' } as const;

const Sticker = () => (
  <svg {...frame}>
    <path fill="#d6c8ff" d="M0 0h160v110H0z" />
    <path fill="#ff7d9c" d="M0 74l20-3 18 3 22-4 26 4 24-3 22 4 28-4v39H0z" />
    <path fill="#f5ff5e" d="M0 84l24 2 20-4 28 4 22-3 26 4 20-4 20 3v28H0z" />
    <g stroke="#fff" strokeWidth="4" strokeLinejoin="round">
      <rect x="14" y="16" width="78" height="26" rx="6" fill="#1f1680" transform="rotate(-5 53 29)" />
      <rect x="70" y="42" width="70" height="24" rx="12" fill="#86d8ff" transform="rotate(4 105 54)" />
      <path fill="#63f0b0" d="M112 12h34v22c-4 8-10 11-18 11h-16z" transform="rotate(7 130 28)" />
      <rect x="22" y="52" width="40" height="22" rx="5" fill="#ffc94a" transform="rotate(-3 42 63)" />
    </g>
    <path fill="#e9e6f5" d="M146 34c-4 8-10 11-18 11 2-4 2-8 1-12 6 2 11 2 17 1z" transform="rotate(7 130 28)" />
    <g fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round"><path d="M28 33l24-2M60 30l20-2" /></g>
    <g fill="none" stroke="#1f1680" strokeWidth="4" strokeLinecap="round"><path d="M84 53l42 3M31 63l22-1" /></g>
  </svg>
);

const Filmi = () => (
  <svg {...frame}>
    <path fill="#f5b02e" d="M0 0h160v110H0z" />
    <path fill="#fbcf62" d="M80 60L-20 20v26zM80 60L0-20h34zM80 60L70-20h28zM80 60L140-20h40zM80 60l110-30v28zM80 60l110 36v40zM80 60l40 80H84zM80 60l-32 80H10zM80 60L-30 84v32z" />
    <svg x="34" y="2" width="92" height="72" viewBox="100 20 400 310"><PeekerHead /></svg>
    <path fill="#0b4b50" d="M0 71l26-4 30 3 34-4 36 4 34-4v44H0z" />
    <g transform="translate(14 104) scale(.275 .33)">
      <path fill="#3b0a14" stroke="#3b0a14" strokeWidth="14" strokeLinejoin="round" d={TITLE} />
      <path fill="#ffcf3a" d={TITLE} />
    </g>
  </svg>
);

const CaseFile = () => (
  <svg {...frame}>
    <path fill="#2c6a52" d="M0 0h160v110H0z" />
    <path fill="#d3ab63" d="M12 24h44l6 8h86v70H12z" />
    <path fill="#ecd096" d="M12 34h136v68H12z" />
    <path fill="#fbfaf0" d="M22 42h58v52H22z" transform="rotate(-2 50 68)" />
    <g stroke="#3a4150" strokeWidth="3"><path d="M29 52h40M29 60h32" /><path strokeWidth="6" d="M29 70h26M29 80h38" /></g>
    <path fill="#fff" d="M92 40h46v42H92z" transform="rotate(4 115 60)" />
    <path fill="#4f8fe8" d="M96 44h38v28H96z" transform="rotate(4 115 60)" />
    <path fill="none" stroke="#c4242c" strokeWidth="2" d="M52 45q34 16 66-3" />
    <g fill="#c4242c"><circle cx="52" cy="45" r="4" /><circle cx="118" cy="42" r="4" /></g>
    <g transform="translate(88 96) rotate(-8) scale(.2)" fill="#54308c">
      <path fill="none" stroke="#54308c" strokeWidth="10" d="M-14-104h282V14H-14z" />
      <path d={CONFIDENTIAL} />
    </g>
  </svg>
);

const PREVIEWS: Record<Theme, () => React.JSX.Element> = { sticker: Sticker, filmi: Filmi, casefile: CaseFile };

export function Preview({ theme }: { theme: Theme }) {
  const Art = PREVIEWS[theme];
  return <Art />;
}
