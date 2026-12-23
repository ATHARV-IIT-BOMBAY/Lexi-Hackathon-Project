import { useEffect, useRef, useState } from 'react';
import { Hills, Strokes } from '../Land.jsx';
import Snail from '../Snail.jsx';
import { Again, Back, Muted, Speaker } from '../Icons.jsx';
import { box, layout } from '../letters.js';
import { planHunt } from '../plan.js';
import { SHELLS, setSound, useStore } from '../store.js';
import { chime, hush, pop, say } from '../sound.js';
import { useFreshFocus } from '../useSize.js';

const ROCK = 'M22 96 C16 44 58 10 104 12 C156 12 190 46 184 100 C180 146 146 168 98 168 C52 168 26 142 22 96Z';
/** A letter on a stone, with a bit of ground line so b and q can't be confused by turning the head. */
function Stone({ letter, forms, className, spiral }) {
  const { strokes } = layout(letter, forms);
  const b = box(strokes);
  const mid = (b.x0 + b.x1) / 2;
  return (
    <svg className={className} viewBox="0 0 200 184" aria-hidden="true">
      <path className="rock-side" d={ROCK} transform="translate(0 9)" />
      <path className="rock" d={ROCK} />
      {spiral && <path d="M100 92 C100 78 122 78 122 94 C122 116 78 118 78 88 C78 54 134 50 140 92 C140 132 100 146 72 138" fill="none" stroke="#fff" strokeOpacity=".2" strokeWidth="12" strokeLinecap="round" />}
      <g transform={`translate(${100 - mid * 0.86} 32) scale(.86)`}>
        <line x1={mid - 52} x2={mid + 52} y1="100" y2="100" stroke="currentColor" strokeOpacity=".4" strokeWidth="2.5" />
        <Strokes strokes={strokes} stroke="currentColor" strokeWidth="10" />
      </g>
    </svg>
  );
}

/** Spot one letter among others. Wrong taps are named, never counted. */
export default function Hunt({ child, onBack }) {
  const { sound } = useStore();
  const [rounds, setRounds] = useState(() => planHunt(child));
  const [n, setN] = useState(0);
  const [found, setFound] = useState([]);
  const [slip, setSlip] = useState(null);
  const heading = useFreshFocus(n);
  const { target, stones } = rounds[n];
  const all = found.length === 4;
  const last = n === rounds.length - 1;
  const message = all ? (last ? 'You found them all. Well spotted.' : `You found every ${target}.`) : slip ? `That one is ${stones[slip.i]}. Look for ${target}.` : `Find every ${target}.`;
  const latest = useRef(message);
  useEffect(() => {
    latest.current = message;
  });
  useEffect(() => {
    say(latest.current);
    return hush;
  }, [message, slip?.n]);

  const tap = (i) => {
    if (found.includes(i)) return;
    if (stones[i] !== target) return setSlip((s) => ({ i, n: (s?.n ?? 0) + 1 }));
    setSlip(null);
    setFound([...found, i]);
    if (found.length === 3) chime();
    else pop();
  };
  const go = (to, next = rounds) => {
    setRounds(next);
    setN(to);
    setFound([]);
    setSlip(null);
  };

  return (
    <main className="hunt" style={{ '--shell': SHELLS[child.shell] }}>
      <Hills />
      <h1 className="hidden" ref={heading} tabIndex={-1}>
        Letter hunt, {n + 1} of {rounds.length}
      </h1>
      <header className="practice-top">
        <button className="quiet" onClick={onBack}>
          <Back />
          Stop
        </button>
        <div className="bubble" role="status">
          {all ? (
            <svg className="speaker" viewBox="-34 -56 68 60" aria-hidden="true">
              <Snail shell={SHELLS[child.shell]} happy />
            </svg>
          ) : (
            <Stone letter={target} forms={child.forms} className="wanted" />
          )}
          <p>{message}</p>
          <button className="quiet" onClick={() => say(message)} disabled={!sound} aria-label="Hear it">
            <Speaker />
            <span className="wide">Hear it</span>
          </button>
        </div>
        <button className="quiet" aria-label={sound ? 'Sound on' : 'Sound off'} onClick={() => setSound(!sound)}>
          {sound ? <Speaker /> : <Muted />}
          <span className="wide">{sound ? 'Sound on' : 'Sound off'}</span>
        </button>
      </header>
      <section className="stones" aria-label="Stones">
        {stones.map((letter, i) => {
          const on = found.includes(i);
          return (
            <button key={`${n}-${i}`} className={on ? 'stone found' : 'stone'} onClick={() => tap(i)} aria-label={letter} aria-pressed={on}>
              <Stone key={slip?.i === i ? slip.n : 0} letter={letter} forms={child.forms} className={slip?.i === i ? 'shake' : ''} spiral={on} />
            </button>
          );
        })}
      </section>
      <footer className="actions">
        {all && !last && (
          <button className="go" onClick={() => go(n + 1)}>
            Next hunt
          </button>
        )}
        {all && last && (
          <>
            <button className="second" onClick={() => go(0, planHunt(child))}>
              <Again />
              Hunt again
            </button>
            <button className="go" onClick={onBack}>
              Back to my letters
            </button>
          </>
        )}
      </footer>
    </main>
  );
}
