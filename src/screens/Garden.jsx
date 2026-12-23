import { useEffect, useState } from 'react';
import { Bands, Cloud, Hills, Strokes } from '../Land.jsx';
import Thing from '../Thing.jsx';
import { Back, Pencil } from '../Icons.jsx';
import Hear from '../Hear.jsx';
import { NAMES, SETS, box, layout, saysOf } from '../letters.js';
import { daysRemembered, levelOf } from '../plan.js';
import { MAX_DRAWINGS, SHELLS, updateChild } from '../store.js';
import { grow, hush, pop, say } from '../sound.js';
import { useFreshFocus } from '../useSize.js';

const SKY = ['s', 'k', 'r', 'b'];
const GROUND = SETS.small.filter((l) => !SKY.includes(l));

/** One piece of writing on its own bit of land. */
const Card = ({ ink, colour }) => {
  const b = box(ink);
  return (
    <svg viewBox={`${b.x0 - 14} -16 ${b.x1 - b.x0 + 28} 168`} aria-hidden="true">
      <Bands x={b.x0 - 300} y={-100} w={900} h={400} line={1.6} />
      <Strokes strokes={ink} stroke={colour} strokeWidth="10" />
    </svg>
  );
};

/** Everything the child has grown, one living thing for each letter written from memory. `fresh` ones grow while you watch. */
export default function Garden({ child, fresh = [], onBack, onDraw, onPractise }) {
  const [picked, setPicked] = useState(null); // {id, n}: n restarts the hop on every tap
  const [taken, setTaken] = useState(null); // a drawing just taken away, in case that was a mistake
  const heading = useFreshFocus('garden');
  const english = child.lang === 'en';
  const shell = SHELLS[child.shell];
  const grown = SETS.small.filter((l) => levelOf(child, l) === 3).length;
  const drawing = child.drawings.find((d) => d.id === picked?.id);
  const own = child.items[child.name]?.good?.ink; // the child's name in their own writing
  const line =
    grown === 26 ? 'Everything has grown. Tap to say hello.' : grown === 0 ? 'Tap a letter to learn it. When you can write it on your own, something grows.' : 'Tap what has grown, or tap a letter to grow the next one.';
  const first = fresh.length ? `Look, ${fresh.length > 1 ? 'new things are' : 'something new is'} growing.` : line;
  useEffect(() => {
    if (fresh.length) grow();
    say(first);
    return hush;
    // Only when the garden opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const tap = (id, words) => {
    setPicked((p) => ({ id, words, n: (p?.n ?? 0) + 1 }));
    pop();
    if (words) say(words, english || words.length > 1 ? 'en' : child.lang);
  };

  const plot = (l) => {
    const entry = child.items[l];
    if (levelOf(child, l) < 3) {
      const sky = SKY.includes(l);
      return (
        <button key={l} className="plot seed" onClick={() => onPractise(l)} aria-label={`${l} has not grown yet. Practise it.`}>
          <svg viewBox="0 0 100 100" aria-hidden="true">
            {sky ? (
              <g fill="#fff">
                <Cloud x={50} y={62} s={1.15} />
              </g>
            ) : (
              <ellipse cx="50" cy="98" rx="34" ry="9" fill="var(--earth)" />
            )}
            {!sky && levelOf(child, l) > 0 && <path d="M50 92 V74 M50 80 q-14 0 -15 -13 q14 0 15 13 M50 78 q12 -1 13 -12 q-13 0 -13 12" fill="var(--leaf)" stroke="var(--leaf)" strokeWidth="3" />}
            <g transform={sky ? 'translate(34 30) scale(.36)' : 'translate(32 14) scale(.36)'}>
              <Strokes strokes={layout(l, child.forms).strokes} stroke="var(--ink)" strokeOpacity=".75" strokeWidth="10" strokeDasharray="0.1 15" />
            </g>
          </svg>
        </button>
      );
    }
    const on = picked?.id === l;
    const days = daysRemembered(entry);
    const then = entry.first?.ink;
    const now = entry.good?.ink ?? layout(l).strokes;
    const order = fresh.indexOf(l);
    return (
      <button key={l} className={on ? 'plot on' : 'plot'} onClick={() => tap(l, english ? `${saysOf(l)}.` : l)}>
        <span className="hidden">{english ? saysOf(l) : l}</span>
        <span key={on ? picked.n : 0} className={order >= 0 && !on ? 'hop grow' : 'hop'} style={order >= 0 ? { animationDelay: `${0.5 + order * 0.45}s` } : undefined}>
          <Thing letter={l} grounded days={days} />
        </span>
        {on && (
          <span className="tag">
            {then && entry.good.at !== entry.first.at && (
              <span>
                <Card ink={then} colour="var(--ink)" />
                <small>first</small>
              </span>
            )}
            <span>
              <Card ink={now} colour={shell} />
              <small>{then && entry.good.at !== entry.first.at ? 'now' : (english && NAMES[l]) || 'yours'}</small>
            </span>
          </span>
        )}
      </button>
    );
  };

  // What was just said, unless it was only the name of a letter.
  const caption = picked?.words?.length > 1 ? picked.words : first;
  const hour = new Date().getHours();
  return (
    <main className={hour >= 18 || hour < 6 ? 'garden evening' : 'garden'}>
      <Hills />
      <header className="garden-top">
        <button className="quiet leave" onClick={onBack}>
          <Back />
          Back
        </button>
        <h1 ref={heading} tabIndex={-1} className={own ? 'sign' : undefined}>
          {own ? (
            <>
              <span className="hidden">{child.name}’s garden</span>
              <svg viewBox={`${box(own).x0 - 16} -14 ${box(own).x1 - box(own).x0 + 32} 168`} aria-hidden="true">
                <Strokes strokes={own} stroke="#fff" strokeWidth="11" />
              </svg>
            </>
          ) : (
            `${child.name}’s garden`
          )}
        </h1>
        <button className="second" onClick={() => (child.drawings.length < MAX_DRAWINGS ? onDraw() : tap('full', 'Your garden is full of drawings. Take one away first.'))}>
          <Pencil />
          Draw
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
            <button key={d.id} className={`plot drawn${on ? ' on' : ''}${d.note ? ' note-card' : ''}`} onClick={() => tap(d.id)} aria-label={d.note ? 'Your note' : 'Your drawing'}>
              <span key={on ? picked.n : 0} className="hop">
                <svg viewBox={`${b.x0 - 8} ${b.y0 - 8} ${b.x1 - b.x0 + 16} ${b.y1 - b.y0 + 16}`} preserveAspectRatio={d.note ? 'xMidYMid meet' : 'xMidYMax meet'} aria-hidden="true">
                  {d.lines.map((l, i) => (
                    <Strokes key={i} strokes={[l.ink]} stroke={l.colour} strokeWidth={d.note ? 8 : 7} />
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
            <p>{drawing.note ? 'You wrote this.' : 'You drew this.'}</p>
            <button
              className="quiet"
              onClick={() => {
                setTaken({ drawing, at: child.drawings.indexOf(drawing) });
                updateChild(child.id, { drawings: child.drawings.filter((d) => d !== drawing) });
              }}
            >
              Take it away
            </button>
          </>
        ) : taken ? (
          <>
            <p>It’s gone.</p>
            <button
              className="quiet"
              onClick={() => {
                updateChild(child.id, { drawings: child.drawings.toSpliced ? child.drawings.toSpliced(taken.at, 0, taken.drawing) : [...child.drawings, taken.drawing] });
                setTaken(null);
              }}
            >
              Put it back
            </button>
          </>
        ) : (
          <p role="status">
            {caption}
            <Hear small onHear={() => say(caption)} />
          </p>
        )}
      </footer>
    </main>
  );
}
