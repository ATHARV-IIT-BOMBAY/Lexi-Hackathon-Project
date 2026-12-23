import { Starts, Strokes } from '../Land.jsx';
import { layout, setOf } from '../letters.js';

/** A page to write on, only seen when printed: trace the dotted ones, then fill the line alone. */
export default function Paper({ child, items }) {
  return (
    <section className="worksheet" aria-hidden="true">
      <h1>{child.name}’s writing page</h1>
      {items.map((item) => {
        const { strokes, width } = layout(item, child.forms);
        const word = setOf(item) === 'word';
        const step = width + 50;
        const copies = Math.max(1, Math.min(word ? 2 : 4, Math.floor((900 - 200) / step)));
        // For left-handers the model stands at the right end as well, where the hand doesn't cover it.
        const model = (x) => (
          <g transform={`translate(${x} 0)`}>
            <Strokes strokes={strokes} stroke="#000" strokeWidth="6" />
            {!word && <Starts strokes={strokes} fill="#000" />}
          </g>
        );
        return (
          <svg key={item} viewBox="0 -22 900 186">
            {[0, 40, 100, 140].map((y) => (
              <line key={y} x1="0" x2="900" y1={y} y2={y} stroke={y === 140 ? '#aaa' : '#444'} strokeWidth={y === 100 ? 2.4 : 1} strokeDasharray={y === 40 ? '8 7' : y === 140 ? '2 7' : undefined} />
            ))}
            {model(24)}
            {Array.from({ length: copies - 1 }, (_, k) => (
              <g key={k} transform={`translate(${24 + (k + 1) * step} 0)`}>
                <Strokes strokes={strokes} stroke="#888" strokeWidth="4" strokeDasharray="0.1 9" />
              </g>
            ))}
            {child.lefty && 24 + (copies + 1) * step < 900 && model(876 - width)}
          </svg>
        );
      })}
      <p>Trace the dotted ones, starting at 1. Then fill the line on your own. Put a star under your best one.</p>
    </section>
  );
}
