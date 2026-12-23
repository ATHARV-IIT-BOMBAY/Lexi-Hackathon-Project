import { useRef, useState } from 'react';
import { Bands, Cloud, Strokes } from '../Land.jsx';
import { Back, Undo } from '../Icons.jsx';
import { SHELLS, addDrawing } from '../store.js';
import { chime } from '../sound.js';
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
  });
  // Going back keeps the drawing too. It can be taken away in the garden.
  const keep = () => {
    if (live.current.length) {
      addDrawing(child.id, live.current, note);
      chime();
    }
    onDone();
  };
  const H = note ? 420 : 262;
  const W = (H * w) / h;
  return (
    <main className="screen" ref={ref}>
      <h1 className="hidden" ref={heading} tabIndex={-1}>
        Draw or write anything
      </h1>
      <header className="practice-top">
        <button className="quiet" onClick={keep}>
          <Back />
          Back
        </button>
        <button className="quiet" aria-pressed={note} onClick={() => setNote(!note)}>
          {note ? 'No lines' : 'Writing lines'}
        </button>
        <fieldset className="paints">
          <legend className="hidden">Colour</legend>
          {Object.entries(COLOURS).map(([name, c]) => (
            <label key={name}>
              <input type="radio" name="paint" checked={c === colour} onChange={() => setColour(c)} aria-label={name} />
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
            <ellipse cx={W * 0.16} cy="96" rx={W * 0.34} ry="44" fill="var(--hill)" />
            <ellipse cx={W * 0.88} cy="98" rx={W * 0.36} ry="58" fill="var(--hill)" />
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
