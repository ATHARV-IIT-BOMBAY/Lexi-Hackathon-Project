import { useState } from 'react';
import { Cloud, Drift, Hills, Strokes } from '../Land.jsx';
import Thing from '../Thing.jsx';
import { NAMES, SETS, box, layout, saysOf } from '../letters.js';
import { SHELLS, levelOf, updateChild } from '../store.js';
import { pop, say } from '../sound.js';

const SKY = ['s', 'k', 'r', 'b'];
const GROUND = SETS.small.filter((l) => !SKY.includes(l));

/** Everything the child has grown, one living thing for each letter written from memory. */
export default function Garden({ child, onBack, onDraw, onPractise }) {
  const [picked, setPicked] = useState(null); // {id, n}: n restarts the hop on every tap
  const english = child.lang === 'en';
  const tap = (id, words) => {
    setPicked((p) => ({ id, n: (p?.n ?? 0) + 1 }));
    pop();
    if (words) say(words);
  };
  const grown = SETS.small.filter((l) => levelOf(child, l) === 3).length;
  const drawing = child.drawings.find((d) => d.id === picked?.id);

  const plot = (l) => {
    const entry = child.items[l];
    if (levelOf(child, l) < 3)
      return (
        <button key={l} className="plot seed" onClick={() => onPractise(l)} aria-label={`${l} has not grown yet. Practise it.`}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            {SKY.includes(l) ? <g fill="#fff"><Cloud x={50} y={62} s={1.15} /></g> : <ellipse cx="50" cy="98" rx="34" ry="9" fill="var(--earth)" />}
            {!SKY.includes(l) && levelOf(child, l) > 0 && <path d="M50 92 V74 M50 80 q-14 0 -15 -13 q14 0 15 13 M50 78 q12 -1 13 -12 q-13 0 -13 12" fill="var(--leaf)" stroke="var(--leaf)" strokeWidth="3" />}
            <g transform={SKY.includes(l) ? 'translate(34 30) scale(.36)' : 'translate(32 14) scale(.36)'}>
              <Strokes strokes={layout(l).strokes} stroke="var(--ink)" strokeOpacity=".6" strokeWidth="9" strokeDasharray="0.1 15" />
            </g>
          </svg>
        </button>
      );
    const on = picked?.id === l;
    return (
      <button key={l} className={on ? 'plot on' : 'plot'} onClick={() => tap(l, english ? saysOf(l) : l)} aria-label={english ? saysOf(l) : l}>
        <span key={on ? picked.n : 0} className="hop">
          <Thing letter={l} />
        </span>
        {on && (
          <span className="tag">
            <svg viewBox={`${box(entry.ink ?? layout(l).strokes).x0 - 10} -10 ${box(entry.ink ?? layout(l).strokes).x1 - box(entry.ink ?? layout(l).strokes).x0 + 20} 160`} aria-hidden="true">
              <Strokes strokes={entry.ink ?? layout(l).strokes} stroke={SHELLS[child.shell]} strokeWidth="12" />
            </svg>
            {english && NAMES[l]}
          </span>
        )}
      </button>
    );
  };

  return (
    <main className="garden">
      <Hills />
      <Drift />
      <header className="garden-top">
        <button className="quiet" onClick={onBack}>
          Back
        </button>
        <h1>{child.name}’s garden</h1>
        <button className="second" onClick={onDraw}>
          Draw something
        </button>
      </header>
      <section className="garden-sky" aria-label="In the sky">
        {SKY.map(plot)}
      </section>
      <section className="garden-ground" aria-label="On the ground">
        {GROUND.map(plot)}
        {child.drawings.map((d) => {
          const b = box(d.lines.map((l) => l.ink));
          const on = picked?.id === d.id;
          return (
            <button key={d.id} className={on ? 'plot on' : 'plot'} onClick={() => tap(d.id)} aria-label="Your drawing">
              <span key={on ? picked.n : 0} className="hop">
                <svg viewBox={`${b.x0 - 8} ${b.y0 - 8} ${b.x1 - b.x0 + 16} ${b.y1 - b.y0 + 16}`} preserveAspectRatio="xMidYMax meet" aria-hidden="true">
                  {d.lines.map((l, i) => (
                    <Strokes key={i} strokes={[l.ink]} stroke={l.colour} strokeWidth="9" />
                  ))}
                </svg>
              </span>
            </button>
          );
        })}
      </section>
      <footer className="garden-foot">
        {drawing ? (
          <>
            <p>You drew this.</p>
            <button className="quiet" onClick={() => updateChild(child.id, { drawings: child.drawings.filter((d) => d !== drawing) })}>
              Take it away
            </button>
          </>
        ) : (
          <p>{grown === 26 ? 'Everything has grown. Tap to say hello.' : grown === 0 ? 'Tap a letter to learn it. When you can write it on your own, something grows.' : 'Tap what has grown, or tap a letter to grow the next one.'}</p>
        )}
      </footer>
    </main>
  );
}
