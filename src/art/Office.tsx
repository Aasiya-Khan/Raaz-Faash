import { CONFIDENTIAL } from './lettering';

/** Things found on a Case file desk. */
export const PaperClip = () => (
  <svg className="clip" viewBox="0 0 40 92" aria-hidden="true" focusable="false">
    <path fill="none" stroke="#0003" strokeWidth="5" strokeLinecap="round" d="M31 24v44a11 11 0 0 1-22 0V20a8 8 0 0 1 16 0v42a4 4 0 0 1-8 0V28" transform="translate(2 3)" />
    <path fill="none" stroke="#8b949c" strokeWidth="5" strokeLinecap="round" d="M31 24v44a11 11 0 0 1-22 0V20a8 8 0 0 1 16 0v42a4 4 0 0 1-8 0V28" />
    <path fill="none" stroke="#dfe5e9" strokeWidth="1.6" strokeLinecap="round" d="M30.3 24v44M9 64V20a8 8 0 0 1 9-7.5" />
  </svg>
);

/** गोपनीय, the stamp on every file that isn't yours to read. */
export const ConfidentialStamp = () => (
  <svg className="confidential" viewBox="-22 -108 300 126" aria-hidden="true" focusable="false">
    <rect x="-16" y="-102" width="288" height="114" rx="5" fill="none" stroke="currentColor" strokeWidth="5" />
    <rect x="-8" y="-94" width="272" height="98" rx="2" fill="none" stroke="currentColor" strokeWidth="2" />
    <path fill="currentColor" d={CONFIDENTIAL} transform="translate(14 -8) scale(.9)" />
  </svg>
);
