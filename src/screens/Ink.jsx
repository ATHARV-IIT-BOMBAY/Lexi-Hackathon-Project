import { useState } from 'react';
import { Bands, Crawl, Strokes } from '../Land.jsx';
import { box } from '../letters.js';

/** A piece of a child's writing on its lines. Tap it to watch the strokes again in the order they were made. */
export default function Ink({ ink, label, shell }) {
  const [run, setRun] = useState(0);
  const b = box(ink);
  // Everything at the same scale, so a small letter looks small next to a big one.
  const w = Math.max(130, b.x1 - b.x0 + 44);
  return (
    <button className="replay" onClick={() => setRun(run + 1)} aria-label={`${label}. Play it again.`}>
      <svg viewBox={`${(b.x0 + b.x1 - w) / 2} -34 ${w} 188`} aria-hidden="true">
        <Bands x={b.x0 - 600} y={-300} w={b.x1 - b.x0 + 1200} h={900} line={1.4} />
        {run ? <Crawl key={run} strokes={ink} shell={shell} width={7} speed={110} onEnd={() => setRun(0)} /> : <Strokes strokes={ink} stroke="var(--ink)" strokeWidth="7" />}
      </svg>
    </button>
  );
}
