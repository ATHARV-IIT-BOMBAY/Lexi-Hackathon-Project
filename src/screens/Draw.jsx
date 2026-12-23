import { useRef, useState } from 'react';
import { Bands, Strokes } from '../Land.jsx';
import { resample } from '../letters.js';
import { SHELLS, addDrawing } from '../store.js';
import { chime } from '../sound.js';
import { usePen } from '../usePen.js';
import { useSize } from '../useSize.js';

const COLOURS = { ...SHELLS, sunshine: '#F7B928', black: '#35213F', white: '#FFFFFF' };

/** Free drawing with nothing to get right. It ends up standing in the garden. */
export default function Draw({ child, onDone }) {
  const [ref, { w, h }] = useSize();
  const [colour, setColour] = useState(SHELLS[child.shell]);
  const [lines, setLines] = useState([]);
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
  });
  const H = 262;
  const W = (H * w) / h;
  return (
    <main className="screen" ref={ref}>
      <svg className="field writing" viewBox={`0 -73 ${W} ${H}`} role="img" aria-label="Draw anything you like" {...pen}>
        <Bands x={0} y={-73} w={W} h={H} />
        {lines.map((l, i) => (
          <Strokes key={i} strokes={[l.ink]} stroke={l.colour} strokeWidth="6" />
        ))}
      </svg>
      <header className="practice-top">
        <button className="quiet" onClick={onDone}>
          Back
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
      <footer className="actions">
        <button className="second" onClick={() => show(live.current.slice(0, -1))} disabled={!lines.length}>
          Undo
        </button>
        <button
          className="go"
          disabled={!lines.length}
          onClick={() => {
            addDrawing(child, live.current.map((l) => ({ ...l, ink: resample(l.ink, 3) })));
            chime();
            onDone();
          }}
        >
          Put it in my garden
        </button>
      </footer>
    </main>
  );
}
