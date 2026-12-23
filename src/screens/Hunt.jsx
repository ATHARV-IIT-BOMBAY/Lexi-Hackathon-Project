import { useCallback, useEffect, useState } from 'react';
import { Strokes } from '../Land.jsx';
import Snail from '../Snail.jsx';
import { box, layout } from '../letters.js';
import { SHELLS, planHunt } from '../store.js';
import { chime, hush, pop, say } from '../sound.js';

/** Spot one letter among the ones it gets mixed up with. Wrong taps are named, never counted. */
export default function Hunt({ child, onBack }) {
  const [rounds] = useState(() => planHunt(child));
  const [n, setN] = useState(0);
  const [found, setFound] = useState([]);
  const [slip, setSlip] = useState(null);
  const { target, stones } = rounds[n];
  const all = found.length === stones.filter((s) => s === target).length;
  const last = n === rounds.length - 1;
  const message = all ? (last ? 'You found them all. Good looking.' : `You found every ${target}.`) : slip !== null ? `That one is ${stones[slip.i]}. Look for ${target}.` : `Find every ${target}.`;
  const speak = useCallback(() => say(message), [message]);
  useEffect(() => {
    speak();
    return hush;
  }, [speak]);

  const tap = (i) => {
    if (found.includes(i)) return;
    if (stones[i] !== target) return setSlip((s) => ({ i, n: (s?.n ?? 0) + 1 }));
    setSlip(null);
    setFound([...found, i]);
    if (found.length + 1 === stones.filter((s) => s === target).length) chime();
    else pop();
  };

  return (
    <main className="hunt">
      <header className="practice-top">
        <button className="quiet" onClick={onBack}>
          Stop
        </button>
        <div className="bubble" role="status">
          <svg viewBox="-34 -56 68 60" aria-hidden="true">
            <Snail shell={SHELLS[child.shell]} happy={all} />
          </svg>
          <p>{message}</p>
          <button className="quiet" onClick={speak}>
            Hear it
          </button>
        </div>
        <p className="round">
          {n + 1} of {rounds.length}
        </p>
      </header>
      <section className="stones" aria-label="Stones">
        {stones.map((letter, i) => {
          const { strokes } = layout(letter);
          const b = box(strokes);
          const on = found.includes(i);
          return (
            <button key={`${n}-${i}`} className={on ? 'stone found' : 'stone'} style={{ '--shell': SHELLS[child.shell] }} onClick={() => tap(i)} aria-label={letter} aria-pressed={on}>
              <svg key={slip?.i === i ? slip.n : 0} className={slip?.i === i ? 'shake' : ''} viewBox="0 0 200 180" aria-hidden="true">
                <path className="rock" d="M22 96 C16 44 58 10 104 12 C156 12 190 46 184 100 C180 146 146 168 98 168 C52 168 26 142 22 96Z" />
                <g transform={`translate(${100 - ((b.x0 + b.x1) / 2) * 0.86} 32) scale(.86)`}>
                  <line x1={(b.x0 + b.x1) / 2 - 52} x2={(b.x0 + b.x1) / 2 + 52} y1="100" y2="100" stroke="currentColor" strokeOpacity=".35" strokeWidth="2.5" />
                  <Strokes strokes={strokes} stroke="currentColor" strokeWidth="10" />
                </g>
              </svg>
            </button>
          );
        })}
      </section>
      <footer className="actions">
        {all && (
          <button
            className="go"
            onClick={() => {
              if (last) return onBack();
              setN(n + 1);
              setFound([]);
              setSlip(null);
            }}
          >
            {last ? 'Back to my letters' : 'Next hunt'}
          </button>
        )}
      </footer>
    </main>
  );
}
