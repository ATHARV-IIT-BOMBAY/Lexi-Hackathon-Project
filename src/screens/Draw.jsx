import { useEffect, useRef, useState } from 'react';
import { Bands, Cloud, Strokes } from '../Land.jsx';
import { Back, Undo } from '../Icons.jsx';
import { SHELLS, newId, saveDrawing } from '../store.js';
import { box } from '../letters.js';
import { chime, say } from '../sound.js';
import { usePen } from '../usePen.js';
import { useFreshFocus, useSize } from '../useSize.js';

const COLOURS = { ...SHELLS, sunshine: '#F7B928', black: '#35213F', white: '#FFFFFF' };

/** Free drawing, or a note to someone on writing lines. Nothing here is checked. It ends up in the garden. */
export default function Draw({ child, onDone }) {
  const [ref, { w, h }] = useSize();
  const heading = useFreshFocus('draw');
  const [colour, setColour] = useState(SHELLS[child.shell]);
  const [lines, setLines] = useState([]);
  const [note, setNote] = useState(false);
  const [key] = useState(newId);
  const live = useRef([]);
  const show = (next) => {
    live.current = next;
    setLines(next);
  };
  const pen = usePen({
    onStart: (p) => show([...live.current, { colour, ink: [p] }]),
    onMove(points) {
      const last = live.current.at(-1);
      if (last) show([...live.current.slice(0, -1), { ...last, ink: [...last.ink, ...points] }]);
    },
    onCancel: () => show(live.current.slice(0, -1)),
    onBreak() {}, // A long line of colouring in stays, even when the tablet interrupts it.
  });
  // Going back keeps the drawing too. It can be taken away in the garden.
  const keep = () => {
    if (live.current.length) {
      saveDrawing(child.id, key, live.current, note);
      chime();
    }
    onDone();
  };
  // And so does closing Lexi, or a tablet that falls asleep.
  useEffect(() => {
    const save = () => document.visibilityState === 'hidden' && live.current.length && saveDrawing(child.id, key, live.current, note);
    document.addEventListener('visibilitychange', save);
    return () => document.removeEventListener('visibilitychange', save);
  }, [child.id, key, note]);
  // The page grows when the tablet is turned or the writing lines go, so nothing that was drawn is cut off.
  // Measured only then: while somebody draws, the page would run away from the finger.
  const tall = note ? 420 : 262;
  const [page, setPage] = useState({ w, h, tall, fit: 1 });
  if (page.w !== w || page.h !== h || page.tall !== tall) {
    const { x1, y1 } = lines.length ? box(lines.map((l) => l.ink)) : { x1: 0, y1: 0 };
    setPage({ w, h, tall, fit: Math.max(1, ((x1 + 12) * h) / (tall * w), (y1 + 73) / tall) });
  }
  const H = tall * page.fit;
  const W = (H * w) / h;
  return (
    <main className="screen" ref={ref}>
      <h1 className="hidden" ref={heading} tabIndex={-1}>
        Draw or write anything
      </h1>
      <header className="practice-top">
        <button className="quiet leave" onClick={keep}>
          <Back />
          Back
        </button>
        <button className="quiet" onClick={() => setNote(!note)}>
          {note ? 'No lines' : 'Writing lines'}
        </button>
        <fieldset className="paints">
          <legend>{Object.keys(COLOURS).find((name) => COLOURS[name] === colour)}</legend>
          {Object.entries(COLOURS).map(([name, c]) => (
            <label key={name}>
              <input type="radio" name="paint" checked={c === colour} onChange={() => {
                  setColour(c);
                  say(name);
                }} aria-label={name} />
              <span style={{ background: c }} />
            </label>
          ))}
        </fieldset>
      </header>
      <svg className="field writing" viewBox={`0 -73 ${W} ${H}`} role="img" aria-label="Draw anything you like" {...pen}>
        {note ? (
          <>
            <Bands x={0} y={-73} w={W} h={H} line={1.4} />
            <g transform="translate(0 152)">
              <Bands x={0} y={-24} w={W} h={H} line={1.4} />
            </g>
          </>
        ) : (
          <g>
            <rect x="0" y="-73" width={W} height={H} fill="var(--sky)" />
            <g fill="#fff" fillOpacity=".7">
              <Cloud x={W * 0.24} y={-14} s={0.8} />
              <Cloud x={W * 0.8} y={6} s={0.6} />
            </g>
            <ellipse cx={W * 0.16} cy={H * 0.37} rx={W * 0.34} ry={H * 0.17} fill="var(--hill)" />
            <ellipse cx={W * 0.88} cy={H * 0.375} rx={W * 0.36} ry={H * 0.22} fill="var(--hill)" />
            <ellipse cx={W * 0.5} cy={H * 0.72} rx={W} ry={H * 0.42} fill="var(--grass)" />
          </g>
        )}
        {lines.map((l, i) => (
          <Strokes key={i} strokes={[l.ink]} stroke={l.colour} strokeWidth={note ? 8 : 6} />
        ))}
      </svg>
      <footer className="actions">
        <button className="second" onClick={() => show(live.current.slice(0, -1))} disabled={!lines.length}>
          <Undo />
          Undo
        </button>
        <button className="go" disabled={!lines.length} onClick={keep}>
          Put it in my garden
        </button>
      </footer>
    </main>
  );
}
