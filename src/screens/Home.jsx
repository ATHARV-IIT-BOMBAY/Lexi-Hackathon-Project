import { useEffect } from 'react';
import { Bands, Clouds, Hills, SnailAt, Strokes } from '../Land.jsx';
import { ThingArt } from '../Thing.jsx';
import Snail from '../Snail.jsx';
import { Muted } from '../Icons.jsx';
import Hear from '../Hear.jsx';
import { SETS, box, layout, nameOf, setOf } from '../letters.js';
import { clueFor, daysRemembered, levelOf, planListen, standing, wordsFor } from '../plan.js';
import { SHELLS, setSound, useStore, walkOf } from '../store.js';
import { hush, say } from '../sound.js';
import { useFreshFocus } from '../useSize.js';

const TABS = { small: 'abc', capital: 'ABC', number: '123', shape: 'Shapes', word: 'Words' };
const STATE = ['not started', 'traced', 'copied', 'written from memory'];

function Tile({ item, child, here, onPick }) {
  const entry = child.items[item];
  const level = levelOf(child, item);
  const word = setOf(item) === 'word';
  const strokes = (level === 3 && entry.good?.ink) || layout(item, child.forms).strokes;
  const b = box(strokes);
  const picture = word && clueFor(child, item);
  const w = word ? b.x1 - b.x0 + (picture ? 130 : 70) : 116;
  const shift = (picture ? 30 : w / 2 - (b.x1 - b.x0) / 2) - b.x0;
  const shell = SHELLS[child.shell];
  const wide = b.x1 - b.x0 > 74;
  return (
    <button className="tile" style={{ '--w': w / 186 }} onClick={() => onPick(item)}>
      <span className="hidden">
        <span lang={word ? child.lang : undefined}>{nameOf(item)}</span>, {STATE[level]}
      </span>
      <svg viewBox={`0 -26 ${w} 186`} aria-hidden="true">
        <Bands x={-1400} y={-500} w={w + 2800} h={1100} line={1.4} />
        {level === 3 && !wide && !word && <Bloom x={w - 11} many={standing(entry) === 'steady'} />}
        <g transform={`translate(${shift} 0)`}>
          {level === 0 && <Strokes strokes={strokes} stroke="var(--ink)" strokeOpacity=".72" strokeWidth="4.6" strokeDasharray="0.1 9" />}
          {level > 0 && <Strokes strokes={strokes} stroke={shell} strokeWidth={[0, 3.4, 7, 9][level]} />}
        </g>
        {picture && (
          <g transform={`translate(${w - 84} 32) scale(.68)`}>
            <ThingArt letter={picture} grounded />
          </g>
        )}
        {here && <SnailAt at={[w / 2, Math.max(-2, b.y0 - 5)]} shell={shell} size={0.5} happy />}
      </svg>
    </button>
  );
}
const Bloom = ({ x, many }) => (
  <g>
    {(many ? [[x, 1], [x - 95, 0.8]] : [[x, 1]]).map(([at, s]) => (
      <g key={at} transform={`translate(${at} 101) scale(${s * 0.8})`}>
        <path d="M0 0 V-25" stroke="var(--leaf)" strokeWidth="3.4" />
        {[0, 72, 144, 216, 288].map((a) => (
          <circle key={a} cx={6.4 * Math.sin((a * Math.PI) / 180)} cy={-31 - 6.4 * Math.cos((a * Math.PI) / 180)} r="5" fill="#fff" />
        ))}
        <circle cy="-31" r="4" fill="var(--sun)" />
      </g>
    ))}
  </g>
);

/** The path: one stone for each part of today's walk. Stones already passed take the colour of the snail's shell. */
function Path({ walk, forms, shell }) {
  const done = !walk.left.length;
  const n = walk.items.length;
  // Up to eight stones fit: more of them stand closer together and get a little smaller.
  const gap = Math.min(92, 440 / Math.max(n, 1));
  const small = gap / 92;
  const stones = walk.items.map((item, i) => ({ item, x: 196 + i * gap, y: 140 - i * 5 * small + (i % 2 ? -12 : 8), past: !walk.left.includes(item) }));
  const next = stones.findIndex((s) => !s.past);
  const snail = done ? [stones[n - 1].x + 100, 158] : next > 0 ? [(stones[next - 1].x + stones[next].x) / 2, stones[next].y - 34] : [88, 178];
  return (
    <svg viewBox="0 0 640 214" aria-hidden="true">
      <path d="M-40 196 C60 184 140 172 230 164 S420 140 540 130 S640 124 700 122" fill="none" stroke="#ead6b8" strokeWidth="50" strokeLinecap="round" />
      {stones.map(({ item, x, y, past }) => {
        const { strokes, width } = layout(item, forms);
        const word = setOf(item) === 'word';
        const k = (word ? Math.min(0.32, 72 / width) : 0.46) * small;
        const rx = (word ? 49 : 40) * small;
        const ry = 31 * small;
        return (
          <g key={item} transform={`translate(${x} ${y})`}>
            <ellipse cy="8" rx={rx} ry={ry} fill="#a9bab1" />
            <ellipse rx={rx} ry={ry} fill={past ? shell : '#fff'} />
            <g transform={`translate(${(-width * k) / 2} ${-70 * k}) scale(${k})`}>
              <Strokes strokes={strokes} stroke={past ? '#fff' : 'var(--ink)'} strokeWidth={word ? 11 : 9.5} />
            </g>
          </g>
        );
      })}
      <SnailAt at={snail} shell={shell} size={next > 0 && !done ? 1.1 : 2.3} happy={!done} asleep={done} />
    </svg>
  );
}
const Pebble = ({ letter, x, y, fill }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse cy="6" rx="30" ry="24" fill="#a9bab1" />
    <ellipse rx="30" ry="24" fill={fill} />
    <g transform="translate(-14 -22) scale(.36)">
      <Strokes strokes={layout(letter).strokes} stroke="var(--ink)" strokeWidth="12" />
    </g>
  </g>
);

export default function Home({ child, tab, onTab, onWalk, onPick, onGrownups, onWho, onListen, onHunt, onGarden, onCompare }) {
  const { children, sound, unsaved } = useStore();
  const heading = useFreshFocus('home');
  const walk = walkOf(child);
  const done = !walk.left.length;
  const begun = walk.left.length < walk.items.length;
  const canListen = planListen(child) !== null;
  const items = tab === 'word' ? wordsFor(child) : SETS[tab];
  const grown = SETS.small.filter((l) => levelOf(child, l) === 3).sort((a, b) => child.items[a].tries.at(-1).at - child.items[b].tries.at(-1).at);
  const shell = SHELLS[child.shell];
  const line = child.example
    ? `Sam is a made-up child whose b keeps coming out as d. ${tab === 'small' ? 'Tap the b below' : 'Open abc, tap b'}, write a d, and see what Lexi says.`
    : done
      ? 'The snail is asleep. Play in the garden, or walk again.'
      : begun
        ? 'Your walk is waiting for you.'
        : grown.length === 0
          ? 'Tap the snail to go for a walk.'
          : grown.length === 26
            ? 'Your whole garden has grown.'
            : `${grown.length} of 26 letters have grown in your garden.`;
  const next = done ? null : walk.left[0];
  useEffect(() => {
    if (!child.example) say(line);
    return hush;
    // Only when the page opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="home">
      <header className="home-sky">
        <Hills />
        <Clouds />
        <div className="hello">
          <h1 ref={heading} tabIndex={-1}>
            Hello, {child.name}
          </h1>
          <p>
            {line}
            {!child.example && <Hear small onHear={() => say(`Hello. ${line}`)} />}
          </p>
          {unsaved && <p className="note">Lexi can’t save on this tablet right now. A grown-up can save a copy.</p>}
        </div>
        <nav className="who" aria-label="People">
          {child.example && (
            <button className="quiet compare" onClick={onCompare}>
              Compare old and new
            </button>
          )}
          <button className="quiet" onClick={onWho}>
            <svg className="mini" viewBox="-34 -56 68 60" aria-hidden="true">
              <Snail shell={shell} />
            </svg>
            {children.length > 1 ? `Not ${child.name}?` : 'Add a child'}
          </button>
          <button className="quiet" onClick={() => setSound(!sound)}>
            {!sound && <Muted />}
            {sound ? 'Sound on' : 'Sound off'}
          </button>
          <button className="quiet" onClick={onGrownups}>
            Grown-ups
          </button>
        </nav>
        <nav className="scene" aria-label="Things to do">
          <button className="spot walk" onClick={() => onWalk(done)}>
            <Path walk={walk} forms={child.forms} shell={shell} />
            <strong>{done ? 'Walk again' : begun ? 'Carry on walking' : 'Today’s walk'}</strong>
            <span className="hidden">{walk.left.map(nameOf).join(', ')}</span>
          </button>
          <button className="spot" onClick={onGarden}>
            <svg viewBox="0 0 220 150" aria-hidden="true">
              <path d="M8 146 V96 M212 146 V96 M8 112 H212 M8 130 H212 M42 146 V102 M76 146 V102 M144 146 V102 M178 146 V102" stroke="#fff" strokeWidth="8" strokeLinecap="round" fill="none" />
              {[[grown.at(-3) ?? 't', 118, 10, 0.86], [grown.at(-2) ?? 'm', 18, 40, 0.74], [grown.at(-1) ?? 'a', 78, 62, 0.72]].map(([l, x, y, s], i) => (
                <g key={i} transform={`translate(${x} ${y}) scale(${s})`} opacity={grown.at(-3 + i) ? 1 : 0.35}>
                  <ThingArt letter={l} grounded days={daysRemembered(child.items[l])} />
                </g>
              ))}
            </svg>
            <strong>My garden</strong>
          </button>
          <button className="spot" onClick={onHunt}>
            <svg viewBox="0 0 160 126" aria-hidden="true">
              <Pebble letter="a" x={38} y={92} fill="#e6ece8" />
              <Pebble letter="t" x={122} y={94} fill="#e6ece8" />
              <Pebble letter="c" x={80} y={54} fill="var(--sun)" />
            </svg>
            <strong>Letter hunt</strong>
          </button>
          <button className={canListen ? 'spot' : 'spot later'} onClick={canListen ? onListen : () => say('Copy three letters first. Then you can listen and write.')}>
            <svg viewBox="0 0 160 126" aria-hidden="true">
              <g transform="translate(62 118) scale(1.4)">
                <Snail shell={shell} />
              </g>
              <path d="M118 46 q8 12 0 24 M130 36 q14 22 0 44 M142 26 q21 32 0 64" fill="none" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
            </svg>
            <strong>Listen and write</strong>
            {!canListen && <small>Copy 3 letters first</small>}
          </button>
        </nav>
      </header>
      <section className={`tiles ${tab}`} aria-label={TABS[tab]}>
        {items.map((item) => (
          <Tile key={item} item={item} child={child} here={item === next} onPick={onPick} />
        ))}
      </section>
      <nav className="tabs" aria-label="What to write">
        {Object.entries(TABS).map(([id, label]) => (
          <button key={id} aria-pressed={tab === id} onClick={() => onTab(id)}>
            {label}
          </button>
        ))}
      </nav>
    </main>
  );
}
