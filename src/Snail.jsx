/** Lexi. Drawn with its foot on y = 0, facing right, about 60 units long. */
export default function Snail({ shell, hiding = false, happy = false, asleep = false }) {
  return (
    <g className="snail" strokeLinecap="round" strokeLinejoin="round">
      {!hiding && !asleep && (
        <g>
          <path d="M15 -34 L10 -47 M22 -34 L26 -47" fill="none" stroke="#E9B44C" strokeWidth="4" />
          <path d="M-32 0 C-28 -7 -18 -9 -6 -9 C4 -9 7 -15 7 -24 C7 -34 13 -39 19 -39 C27 -39 31 -33 30 -25 C29 -12 28 0 18 0 Z" fill="#F4C763" />
          <g className="snail-eyes">
            <path d="M10 -48 h0 M26 -48 h0" stroke="#F4C763" strokeWidth="14.5" />
            <circle cx="10" cy="-48" r="4.6" fill="#35213F" />
            <circle cx="26" cy="-48" r="4.6" fill="#35213F" />
            <circle cx="11.4" cy="-49.4" r="1.5" fill="#fff" />
            <circle cx="27.4" cy="-49.4" r="1.5" fill="#fff" />
          </g>
          <path d={happy ? 'M17 -26 Q22 -18 27 -26 Z' : 'M18 -24 Q22 -20.5 26 -24'} fill={happy ? '#35213F' : 'none'} stroke="#35213F" strokeWidth="2" />
        </g>
      )}
      {asleep && <path d="M-32 0 C-28 -7 -18 -9 -6 -9 C8 -9 14 -8 18 0 Z" fill="#F4C763" />}
      <circle cx="-8" cy="-23" r="20" fill={shell} />
      <path d="M-8 -23 C-8 -27 -2 -27 -2 -22 C-2 -15 -15 -14 -15 -24 C-15 -35 3 -36 4 -23 C4 -12 -5 -8 -13 -9" fill="none" stroke="#fff" strokeOpacity=".75" strokeWidth="3.4" />
      {asleep && <path className="snooze" d="M16 -40 h7 l-7 9 h7 M29 -56 h9 l-9 11 h9" fill="none" stroke="#35213F" strokeWidth="2.6" />}
    </g>
  );
}
