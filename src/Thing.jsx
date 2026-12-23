// One living thing per letter, drawn in a 100 x 100 box with its foot at y = 100.
const INK = '#35213f';
const Eye = ({ x, y, r = 3.4 }) => (
  <>
    <circle cx={x} cy={y} r={r} fill={INK} />
    <circle cx={x + r * 0.3} cy={y - r * 0.35} r={r * 0.35} fill="#fff" />
  </>
);
const Smile = ({ x, y, w = 6 }) => <path d={`M${x - w} ${y} Q${x} ${y + w} ${x + w} ${y}`} fill="none" stroke={INK} strokeWidth="2.4" />;

const ART = {
  a: (
    <>
      <path d="M50 38 C32 24 10 36 14 64 C17 88 34 102 50 95 C66 102 83 88 86 64 C90 36 68 24 50 38Z" fill="#d93b4a" />
      <path d="M50 38 Q48 24 54 14" fill="none" stroke="#7a5540" strokeWidth="5" />
      <path d="M55 24 C62 10 78 10 84 16 C78 28 64 30 55 24Z" fill="#5a9a48" />
      <Eye x={38} y={62} />
      <Eye x={62} y={62} />
      <Smile x={50} y={71} />
    </>
  ),
  b: (
    <>
      <ellipse cx="40" cy="30" rx="15" ry="21" fill="#fff" transform="rotate(-24 40 30)" />
      <ellipse cx="60" cy="28" rx="15" ry="21" fill="#fff" transform="rotate(18 60 28)" />
      <ellipse cx="50" cy="62" rx="36" ry="26" fill="#f7b928" />
      <path d="M36 39 V85 M51 36 V88" stroke={INK} strokeWidth="9" />
      <path d="M14 62 L4 58" stroke={INK} strokeWidth="4" />
      <path d="M70 40 Q74 26 84 26 M78 44 Q86 34 94 38" fill="none" stroke={INK} strokeWidth="3" />
      <Eye x={71} y={57} />
      <Smile x={74} y={67} w={5} />
    </>
  ),
  c: (
    <>
      <path d="M74 90 C98 90 98 62 86 54" fill="none" stroke="#e58a3a" strokeWidth="9" />
      <path d="M22 100 C18 72 32 62 50 62 C68 62 82 72 78 100Z" fill="#e58a3a" />
      <path d="M20 14 L38 26 H62 L80 14 L80 48 C80 64 66 70 50 70 C34 70 20 64 20 48Z" fill="#f09a4a" />
      <path d="M44 27 V36 M50 26 V38 M56 27 V36" stroke="#c96f22" strokeWidth="3.6" />
      <Eye x={37} y={46} r={4} />
      <Eye x={63} y={46} r={4} />
      <path d="M46 54 H54 L50 58Z" fill={INK} />
      <path d="M50 58 Q44 65 40 60 M50 58 Q56 65 60 60" fill="none" stroke={INK} strokeWidth="2.2" />
    </>
  ),
  d: (
    <>
      <path d="M8 60 C10 90 28 100 50 100 C78 100 88 84 84 66 C70 74 62 62 50 62 C34 62 24 72 8 60Z" fill="#fff" />
      <circle cx="64" cy="38" r="22" fill="#fff" />
      <rect x="48" y="46" width="28" height="24" fill="#fff" />
      <path d="M83 34 L99 40 L83 48Z" fill="#f08a24" />
      <path d="M28 78 Q42 90 56 76" fill="none" stroke="#c9d6da" strokeWidth="4" />
      <Eye x={70} y={34} r={4} />
    </>
  ),
  e: (
    <>
      <path d="M50 14 C74 14 86 50 86 68 C86 88 70 100 50 100 C30 100 14 88 14 68 C14 50 26 14 50 14Z" fill="#fbf3df" />
      <path d="M17 54 L28 62 L39 53 L50 62 L61 53 L72 62 L83 54" fill="none" stroke="#1f6fa8" strokeWidth="5" />
      <Eye x={39} y={74} />
      <Eye x={61} y={74} />
      <Smile x={50} y={82} />
    </>
  ),
  f: (
    <>
      <path d="M26 64 L4 42 V86Z" fill="#d86a1c" />
      <ellipse cx="56" cy="64" rx="38" ry="26" fill="#f08a34" />
      <path d="M46 40 Q58 22 70 41Z" fill="#d86a1c" />
      <path d="M44 48 Q52 64 44 80" fill="none" stroke="#fff" strokeWidth="5" />
      <Eye x={74} y={58} r={4} />
      <Smile x={82} y={70} w={5} />
      <circle cx="96" cy="36" r="4" fill="#fff" />
    </>
  ),
  g: (
    <>
      <path d="M50 26 V8" stroke="#7a5540" strokeWidth="5" />
      <path d="M52 20 C64 4 84 10 86 22 C74 32 60 30 52 20Z" fill="#5a9a48" />
      {[[26, 38], [50, 36], [74, 38], [38, 57], [62, 57], [50, 77]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="14.5" fill={y > 50 && x === 50 ? '#6b3590' : '#7a3fa0'} />
      ))}
      <Eye x={40} y={54} />
      <Eye x={60} y={54} />
      <Smile x={50} y={62} />
    </>
  ),
  h: (
    <>
      <path d="M26 82 C24 40 32 26 50 30 C68 26 76 40 74 82Z" fill="#c98d3a" />
      <path d="M25 66 H75 V80 H25Z" fill="#c92f63" />
      <ellipse cx="50" cy="86" rx="46" ry="13" fill="#dba554" />
      <path d="M66 66 C64 48 78 40 84 42 C84 56 76 66 66 66Z" fill="#5a9a48" />
    </>
  ),
  i: (
    <>
      <path d="M6 100 C6 54 26 30 50 30 C74 30 94 54 94 100Z" fill="#f4fbff" />
      <path d="M13 70 H87 M28 44 H72 M50 30 V44 M34 44 V70 M66 44 V70" fill="none" stroke="#a9cfe0" strokeWidth="3.6" />
      <path d="M34 100 C34 78 40 70 50 70 C60 70 66 78 66 100Z" fill="#1f5a80" />
    </>
  ),
  j: (
    <>
      <rect x="20" y="32" width="60" height="68" rx="13" fill="#c92f63" />
      <rect x="20" y="32" width="60" height="13" fill="#e88aa6" />
      <path d="M16 18 H84 V34 H16Z" fill="#fff" />
      <path d="M28 18 V34 M44 18 V34 M60 18 V34 M76 18 V34" stroke="#1f6fa8" strokeWidth="6" />
      <rect x="30" y="54" width="40" height="32" rx="5" fill="#fff" />
      <Eye x={42} y={67} />
      <Eye x={58} y={67} />
      <Smile x={50} y={73} w={5} />
    </>
  ),
  k: (
    <>
      <path d="M50 72 Q70 82 56 90 T62 100" fill="none" stroke={INK} strokeWidth="2.6" />
      <path d="M50 4 L82 36 L50 76 L18 36Z" fill="#1f6fa8" />
      <path d="M50 4 L82 36 H50Z M50 76 L18 36 H50Z" fill="#f7b928" />
      <path d="M58 88 L46 81 V95Z M58 88 L70 81 V95Z" fill="#c42b5e" />
    </>
  ),
  l: (
    <>
      <path d="M22 96 V88 M44 98 V90 M66 96 V88" stroke={INK} strokeWidth="5" />
      <path d="M66 90 C66 66 74 58 84 58 C96 58 98 74 92 90Z" fill={INK} />
      <path d="M6 90 C6 54 24 40 42 40 C62 40 78 56 78 90Z" fill="#d9363e" />
      <path d="M42 40 V90" stroke={INK} strokeWidth="3.6" />
      {[[24, 62], [58, 60], [28, 80], [60, 79]].map(([x, y]) => (
        <circle key={`${x}${y}`} cx={x} cy={y} r="6" fill={INK} />
      ))}
      <circle cx="86" cy="70" r="4.4" fill="#fff" />
      <circle cx="87" cy="70" r="2" fill={INK} />
    </>
  ),
  m: (
    <>
      <path d="M36 56 H64 C62 76 66 88 70 100 H30 C34 88 38 76 36 56Z" fill="#fbeedb" />
      <path d="M6 60 C6 28 26 12 50 12 C74 12 94 28 94 60 C70 68 30 68 6 60Z" fill="#d9363e" />
      <circle cx="30" cy="40" r="7" fill="#fff" />
      <circle cx="56" cy="28" r="8" fill="#fff" />
      <circle cx="76" cy="48" r="6" fill="#fff" />
      <Eye x={43} y={76} />
      <Eye x={57} y={76} />
      <Smile x={50} y={83} w={5} />
    </>
  ),
  n: (
    <>
      <path d="M34 62 C32 40 40 26 52 26 C64 26 70 40 68 62Z" fill="#f7b928" />
      <path d="M50 27 C48 20 51 17 55 16 M53 27 C54 22 57 20 60 21" fill="none" stroke="#f7b928" strokeWidth="4" />
      <path d="M46 46 L52 43 L58 46 L52 52Z" fill="#f08a24" />
      <Eye x={43} y={41} />
      <Eye x={61} y={41} />
      <ellipse cx="22" cy="56" rx="11" ry="14" fill="#a9d3e4" />
      <ellipse cx="80" cy="56" rx="11" ry="14" fill="#c4e4ef" />
      <path d="M4 60 Q50 70 96 60 C94 88 74 100 50 100 C26 100 6 88 4 60Z" fill="#8f6240" />
      <path d="M10 72 L40 74 M34 84 L72 76 M62 90 L88 76 M24 88 L48 92 M2 58 L16 64 M98 57 L84 65" stroke="#c4935f" strokeWidth="4" />
    </>
  ),
  o: (
    <>
      <circle cx="50" cy="62" r="38" fill="#f08a24" />
      <path d="M50 26 C54 8 74 8 80 14 C76 26 62 32 50 26Z" fill="#5a9a48" />
      <Eye x={38} y={58} />
      <Eye x={62} y={58} />
      <Smile x={50} y={68} w={8} />
    </>
  ),
  p: (
    <>
      <path d="M50 32 Q46 18 58 10" fill="none" stroke="#3e6b35" strokeWidth="8" />
      <ellipse cx="26" cy="66" rx="22" ry="32" fill="#e0701a" />
      <ellipse cx="74" cy="66" rx="22" ry="32" fill="#e0701a" />
      <ellipse cx="50" cy="66" rx="25" ry="35" fill="#f08a34" />
      <Eye x={40} y={60} />
      <Eye x={60} y={60} />
      <Smile x={50} y={72} w={8} />
    </>
  ),
  q: (
    <>
      <path d="M18 100 C20 78 34 70 50 70 C66 70 80 78 82 100Z" fill="#7a3fa0" />
      <path d="M26 46 C20 70 26 80 34 82 H66 C74 80 80 70 74 46Z" fill="#6b3a22" />
      <circle cx="50" cy="52" r="22" fill="#d79a6b" />
      <path d="M26 36 V8 L38 22 L50 4 L62 22 L74 8 V36Z" fill="#f7b928" />
      <circle cx="50" cy="26" r="4" fill="#c92f63" />
      <Eye x={42} y={51} />
      <Eye x={58} y={51} />
      <Smile x={50} y={60} />
    </>
  ),
  r: (
    <g fill="none" strokeWidth="9.4">
      {['#d9363e', '#f08a24', '#f7c63a', '#5a9a48', '#2f7fb8'].map((c, i) => (
        <path key={c} d={`M${7 + i * 9} 90 V78 A${43 - i * 9} ${43 - i * 9} 0 0 1 ${93 - i * 9} 78 V90`} stroke={c} />
      ))}
      <path d="M8 94 H36 M64 94 H92" stroke="#fff" strokeWidth="15" />
    </g>
  ),
  s: (
    <>
      <path d="M50 4 V16 M50 84 V96 M4 50 H16 M84 50 H96 M17 17 L26 26 M74 74 L83 83 M83 17 L74 26 M26 74 L17 83" stroke="#f09a1c" strokeWidth="7" />
      <circle cx="50" cy="50" r="28" fill="#f9c234" />
      <Eye x={41} y={46} />
      <Eye x={59} y={46} />
      <Smile x={50} y={54} w={8} />
    </>
  ),
  t: (
    <>
      <path d="M42 60 H58 L62 100 H38Z" fill="#7a5540" />
      <circle cx="30" cy="48" r="22" fill="#4c8a40" />
      <circle cx="70" cy="48" r="22" fill="#4c8a40" />
      <circle cx="50" cy="30" r="27" fill="#5fa050" />
      <circle cx="34" cy="50" r="4.4" fill="#d9363e" />
      <circle cx="68" cy="42" r="4.4" fill="#d9363e" />
      <Eye x={43} y={30} />
      <Eye x={57} y={30} />
      <Smile x={50} y={38} />
    </>
  ),
  u: (
    <>
      <path d="M50 48 V86 C50 100 68 100 68 86" fill="none" stroke="#7a5540" strokeWidth="5.4" />
      <path d="M4 54 C4 24 26 8 50 8 C74 8 96 24 96 54 C88 46 74 46 66 54 C60 46 40 46 34 54 C26 46 12 46 4 54Z" fill="#c92f63" />
      <path d="M34 54 C34 30 42 14 50 8 C58 14 66 30 66 54 C60 46 40 46 34 54Z" fill="#fff" />
    </>
  ),
  v: (
    <>
      <path d="M6 40 C6 30 12 26 20 26 H68 C76 26 80 30 84 40 L96 60 V88 H6Z" fill="#1f6fa8" />
      <path d="M6 58 H96 V70 H6Z" fill="#fff" />
      <path d="M16 36 H34 V52 H16Z M42 36 H60 V52 H42Z M68 36 H74 L84 52 H68Z" fill="#d6eef8" />
      <circle cx="28" cy="88" r="12" fill={INK} />
      <circle cx="74" cy="88" r="12" fill={INK} />
      <circle cx="28" cy="88" r="4.6" fill="#fff" />
      <circle cx="74" cy="88" r="4.6" fill="#fff" />
    </>
  ),
  w: (
    <>
      <path d="M8 92 C20 92 20 62 36 62 C52 62 48 92 62 92 C76 92 74 70 74 46" fill="none" stroke="#dd6f86" strokeWidth="17" />
      <circle cx="75" cy="40" r="15" fill="#e8879b" />
      <Eye x={71} y={36} />
      <Eye x={83} y={36} />
      <Smile x={77} y={44} w={5} />
    </>
  ),
  x: (
    <>
      <path d="M70 92 C98 94 100 66 88 52 C84 66 76 72 66 76Z" fill="#d86a1c" />
      <path d="M92 60 C92 56 90 54 88 52 C85 60 82 64 80 67Z" fill="#fff" />
      <path d="M28 100 C24 78 34 66 50 66 C66 66 76 78 72 100Z" fill="#d86a1c" />
      <path d="M14 8 L36 24 H64 L86 8 C90 40 76 58 50 74 C24 58 10 40 14 8Z" fill="#e87a2c" />
      <path d="M15 38 C26 40 40 50 50 74 C60 50 74 40 85 38 C80 54 68 63 50 74 C32 63 20 54 15 38Z" fill="#fff" />
      <Eye x={35} y={40} r={4} />
      <Eye x={65} y={40} r={4} />
      <circle cx="50" cy="70" r="5" fill={INK} />
    </>
  ),
  y: (
    <>
      <path d="M50 30 V8" stroke={INK} strokeWidth="2.6" />
      <circle cx="50" cy="4" r="6" fill="none" stroke={INK} strokeWidth="3.4" />
      <circle cx="58" cy="66" r="34" fill="#235c34" />
      <circle cx="46" cy="66" r="34" fill="#2f7a45" />
      <circle cx="46" cy="66" r="25" fill="none" stroke="#fff" strokeWidth="3.6" />
      <circle cx="46" cy="66" r="19" fill="#f7b928" />
      <Eye x={39} y={63} />
      <Eye x={53} y={63} />
      <Smile x={46} y={71} w={5} />
    </>
  ),
  z: (
    <>
      <path d="M24 100 C22 80 34 70 50 70 C66 70 78 80 76 100Z" fill="#fff" />
      <path d="M27 84 H40 M60 84 H73 M25 94 H37 M63 94 H75" stroke={INK} strokeWidth="5" />
      <path d="M27 26 C16 22 14 10 18 4 C28 6 36 14 38 22Z M73 26 C84 22 86 10 82 4 C72 6 64 14 62 22Z" fill="#fff" />
      <path d="M27 20 C22 17 20 12 21 9 M73 20 C78 17 80 12 79 9" fill="none" stroke="#e8879b" strokeWidth="4" />
      <path d="M50 14 C72 14 78 28 76 44 C75 58 68 82 50 82 C32 82 25 58 24 44 C22 28 28 14 50 14Z" fill="#fff" />
      <path d="M41 18 C41 6 45 2 50 2 C55 2 59 6 59 18 L54 30 H46Z" fill={INK} />
      <path d="M25 38 L34 41 M75 38 L66 41 M25 56 L33 56 M75 56 L67 56" stroke={INK} strokeWidth="5" />
      <path d="M32 68 C34 58 66 58 68 68 C66 84 34 84 32 68Z" fill="#6d5a75" />
      <path d="M43 67 h0 M57 67 h0" stroke={INK} strokeWidth="4" />
      <Smile x={50} y={73} w={5} />
      <Eye x={40} y={48} r={4} />
      <Eye x={60} y={48} r={4} />
    </>
  ),
};

// In the sky, so no shadow on the grass.
const FLIES = 'bkrs';
/** What makes a thing stand in the garden instead of floating over it. */
const Ground = ({ letter }) =>
  letter === 'f' ? (
    <>
      <ellipse cx="50" cy="90" rx="64" ry="17" fill="#9fd0e2" />
      <path d="M4 88 h20 M76 97 h24 M96 86 h10" stroke="#fff" strokeOpacity=".8" strokeWidth="3" />
    </>
  ) : FLIES.includes(letter) ? null : (
    <ellipse cx={letter === 'u' ? 56 : 50} cy={letter === 'g' ? 93 : letter === 'a' ? 97 : 99.5} rx={letter === 'u' ? 18 : 42} ry="6" fill="var(--leaf)" fillOpacity=".2" />
  );
const Flower = ({ x, y, s = 1 }) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <path d="M0 0 V-20 M0 -7 q-8 -1 -9 -8" fill="none" stroke="var(--leaf)" strokeWidth="3.2" />
    {[0, 72, 144, 216, 288].map((a) => (
      <circle key={a} cx={6 * Math.sin((a * Math.PI) / 180)} cy={-25 - 6 * Math.cos((a * Math.PI) / 180)} r="4.8" fill="#fff" />
    ))}
    <circle cy="-25" r="3.8" fill="var(--sun)" />
  </g>
);
const WINGS = ['#c42b5e', '#1f6fa8', '#7a3fa0', '#f08a24', '#fff'];
const Butterfly = ({ letter }) => (
  <g className="butterfly">
    <g transform="translate(88 16) rotate(14)">
      <path className="wings" d="M0 0 C-4 -16 -22 -16 -18 -3 C-22 8 -8 12 0 2 C8 12 22 8 18 -3 C22 -16 4 -16 0 0Z" fill={WINGS[letter.charCodeAt(0) % WINGS.length]} />
      <path d="M0 -7 V8 M0 -7 l-4 -6 M0 -7 l4 -6" fill="none" stroke={INK} strokeWidth="2.6" />
    </g>
  </g>
);

/** days: on how many different days it was written from memory. A flower comes on the second, a butterfly on the third. */
export const ThingArt = ({ letter, grounded = false, days = 1 }) => (
  <g strokeLinecap="round" strokeLinejoin="round">
    {grounded && <Ground letter={letter} />}
    {days > 1 && !FLIES.includes(letter) && <Flower x={2} y={101} s={1.05} />}
    {ART[letter]}
    {days > 1 && <Flower x={FLIES.includes(letter) ? 88 : 99} y={102} s={0.85} />}
    {days > 2 && <Butterfly letter={letter} />}
  </g>
);
export default function Thing({ letter, ...props }) {
  return (
    <svg viewBox="-10 -6 120 112" aria-hidden="true">
      <ThingArt letter={letter} {...props} />
    </svg>
  );
}
