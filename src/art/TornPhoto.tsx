/** A print torn in two, for a file that couldn't be checked. Each look colours it in. */
export const TornPhoto = () => (
  <svg className="torn-photo" viewBox="0 0 140 108" aria-hidden="true" focusable="false">
    <g transform="translate(-2 9) rotate(-7 37 48)">
      <path className="torn-print" d="M8 10H66L58 24 69 38 57 53 68 67 60 86H8z" />
      <path className="torn-sky" d="M14 16H59L55 24 66 38 54 53 65 67 60 80H14z" />
      <path className="torn-hill" d="M14 72 36 48 47 60 54 53 65 67 60 80H14z" />
    </g>
    <g transform="translate(9 3) rotate(6 95 48)">
      <path className="torn-print" d="M66 10H124V86H60L68 67 57 53 69 38 58 24z" />
      <path className="torn-sky" d="M62.6 16H118V80H62.5L68 67 57 53 69 38 58 24z" />
      <circle className="torn-sun" cx="100" cy="34" r="8" />
      <path className="torn-hill" d="M57 53 72 40 92 64 101 56 118 71V80H62.5L68 67z" />
    </g>
  </svg>
);
