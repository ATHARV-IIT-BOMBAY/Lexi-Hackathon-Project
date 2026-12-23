import { useState } from 'react';
import { Bands, Drift, Hills, Strokes, SnailAt } from '../Land.jsx';
import { ThingArt } from '../Thing.jsx';
import Snail from '../Snail.jsx';
import { SETS, box, layout, setOf } from '../letters.js';
import { SHELLS, chooseChild, levelOf, planListen, planWalk, useStore, wordsFor } from '../store.js';

const TABS = { small: 'abc', capital: 'ABC', number: '123', shape: 'Shapes', word: 'Words' };
const STATE = ['not started', 'traced', 'copied', 'written from memory'];

function Tile({ item, child, here, onPick }) {
  const entry = child.items[item];
  const level = entry?.level ?? 0;
  const own = level === 3 && entry.ink;
  const strokes = own || layout(item).strokes;
  const b = box(strokes);
  const w = setOf(item) === 'word' ? b.x1 - b.x0 + 70 : 116;
  const shift = w / 2 - (b.x0 + b.x1) / 2;
  const shell = SHELLS[child.shell];
  return (
    <button className="tile" style={{ '--w': w / 186 }} onClick={() => onPick(item)} aria-label={`${item}, ${STATE[level]}`}>
      <svg viewBox={`0 -26 ${w} 186`} aria-hidden="true">
        <Bands x={-1200} y={-500} w={w + 2400} h={1100} line={1.4} />
        <g transform={`translate(${shift} 0)`}>
          {level === 0 && <Strokes strokes={strokes} stroke="var(--ink)" strokeOpacity=".5" strokeWidth="4" strokeDasharray="0.1 9" />}
          {(level === 1 || level === 2) && <Strokes strokes={strokes} stroke={shell} strokeOpacity={level === 1 ? 0.4 : 1} strokeWidth="8" />}
          {level === 3 && <Strokes strokes={strokes} stroke={shell} strokeWidth="9" />}
        </g>
        {level === 3 && <Flower x={w - 9} />}
        {here && <SnailAt at={[12, 101]} shell={shell} size={0.42} happy />}
      </svg>
    </button>
  );
}
const Flower = ({ x }) => (
  <g>
    <path d={`M${x} 101 V76`} stroke="var(--leaf)" strokeWidth="3.4" />
    {[0, 72, 144, 216, 288].map((a) => (
      <circle key={a} cx={x + 6.4 * Math.sin((a * Math.PI) / 180)} cy={70 - 6.4 * Math.cos((a * Math.PI) / 180)} r="5" fill="#fff" />
    ))}
    <circle cx={x} cy="70" r="4" fill="var(--sun)" />
  </g>
);

const Pebble = ({ letter, x, y, fill }) => (
  <g transform={`translate(${x} ${y})`}>
    <ellipse rx="29" ry="25" fill={fill} />
    <g transform="translate(-14 -20) scale(.36)">
      <Strokes strokes={layout(letter).strokes} stroke="var(--ink)" strokeWidth="12" />
    </g>
  </g>
);

export default function Home({ child, onWalk, onPick, onGrownups, onAdd, onListen, onHunt, onGarden }) {
  const { children } = useStore();
  const [tab, setTab] = useState('small');
  const walk = planWalk(child);
  const canListen = planListen(child) !== null;
  const items = tab === 'word' ? wordsFor(child) : SETS[tab];
  const grown = SETS.small.filter((l) => levelOf(child, l) === 3);
  const shell = SHELLS[child.shell];

  return (
    <main className="home">
      <header className="home-sky">
        <Hills />
        <Drift />
        <div className="hello">
          <h1>Hello, {child.name}</h1>
          <p>
            {child.example
              ? 'This is an example child with made-up writing.'
              : grown.length === 0
                ? 'Learn a letter and something will grow in your garden.'
                : grown.length === 26
                  ? 'You wrote the whole alphabet from memory.'
                  : `${grown.length} of 26 letters have grown in your garden.`}
          </p>
        </div>
        <nav className="who" aria-label="Who is writing">
          {children.length > 1 &&
            children.map((c) => (
              <button key={c.id} className="face" aria-pressed={c.id === child.id} onClick={() => chooseChild(c.id)}>
                <svg viewBox="-34 -56 68 60" aria-hidden="true">
                  <Snail shell={SHELLS[c.shell]} />
                </svg>
                {c.name}
              </button>
            ))}
          <button className="quiet" onClick={onAdd}>
            Add a child
          </button>
          <button className="quiet" onClick={onGrownups}>
            Grown-ups
          </button>
        </nav>
        <nav className="acts" aria-label="Things to do">
          <button className="act walk" onClick={() => onWalk(walk)}>
            <svg viewBox="-36 -58 72 62" aria-hidden="true">
              <Snail shell={shell} happy />
            </svg>
            <span>
              <strong>Today’s walk</strong>
              <span className="walk-letters">{walk.join(' ')}</span>
            </span>
          </button>
          <button className="act" onClick={onGarden}>
            <svg viewBox="0 0 150 104" aria-hidden="true">
              <ThingArt letter={grown.at(-1) ?? 't'} />
              <g transform="translate(88 40) scale(.6)">
                <ThingArt letter={grown.at(-2) ?? 'm'} />
              </g>
            </svg>
            <strong>My garden</strong>
          </button>
          <button className="act" onClick={onHunt}>
            <svg viewBox="0 0 150 104" aria-hidden="true">
              <Pebble letter="d" x="34" y="72" fill="#c9d6da" />
              <Pebble letter="p" x="116" y="74" fill="#c9d6da" />
              <Pebble letter="b" x="75" y="38" fill="var(--sun)" />
            </svg>
            <strong>Letter hunt</strong>
          </button>
          <button className="act" onClick={onListen} disabled={!canListen}>
            <svg viewBox="0 0 150 104" aria-hidden="true">
              <g transform="translate(48 98) scale(1.5)">
                <Snail shell={shell} />
              </g>
              <path d="M112 34 q8 12 0 24 M124 24 q15 22 0 44 M136 14 q22 32 0 64" fill="none" stroke="var(--ink)" strokeWidth="5" strokeLinecap="round" />
            </svg>
            <span>
              <strong>Listen and write</strong>
              {!canListen && <small>Copy 3 letters first</small>}
            </span>
          </button>
        </nav>
      </header>
      <section className={`tiles ${tab}`} aria-label={TABS[tab]}>
        {items.map((item) => (
          <Tile key={item} item={item} child={child} here={tab === 'small' && item === walk[0]} onPick={onPick} />
        ))}
      </section>
      <nav className="tabs" aria-label="What to write">
        {Object.entries(TABS).map(([id, label]) => (
          <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
            {label}
          </button>
        ))}
      </nav>
    </main>
  );
}
