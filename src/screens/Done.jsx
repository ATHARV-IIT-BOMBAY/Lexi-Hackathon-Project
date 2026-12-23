import { Bands, SnailAt, Strokes } from '../Land.jsx';
import { useSize } from '../useSize.js';
import { box } from '../letters.js';
import { SHELLS } from '../store.js';

/** The end of a walk: the child's own letters, standing on the ground together. */
export default function Done({ child, items, onHome }) {
  const [ref, { w, h }] = useSize();
  const inks = items.map((i) => child.items[i]?.ink).filter(Boolean);
  const placed = inks.reduce(
    ({ x, list }, ink) => {
      const b = box(ink);
      return { x: x + b.x1 - b.x0 + 34, list: [...list, { ink, dx: x - b.x0 }] };
    },
    { x: 0, list: [] },
  );
  const width = placed.x + 50;
  const aspect = w / h;
  const H = Math.max(300, (width + 80) / aspect);
  const view = { x: width / 2 - (H * aspect) / 2, y: 52 - H / 2, w: H * aspect, h: H };
  const shell = SHELLS[child.shell];
  return (
    <main className="screen" ref={ref}>
      <svg className="field" viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} role="img" aria-label="The writing you did today">
        <Bands {...view} line={H / 262} scenic />
        {placed.list.map(({ ink, dx }, i) => (
          <g key={i} transform={`translate(${dx} 0)`}>
            <Strokes strokes={ink} stroke={shell} strokeWidth="9" />
          </g>
        ))}
        <SnailAt at={[placed.x + 24, 101]} shell={shell} size={0.8} happy />
      </svg>
      <header className="welcome-top">
        <h1>{inks.length ? `You wrote this, ${child.name}` : `Good walk, ${child.name}`}</h1>
        <p>{inks.length ? 'Show someone, then rest your hand.' : 'Rest your hand. The snail will be here tomorrow.'}</p>
      </header>
      <footer className="actions">
        <button className="go" onClick={onHome}>
          Back to my letters
        </button>
      </footer>
    </main>
  );
}
