import { useEffect, useMemo, useState } from 'react';
import { Bands, SnailAt, Strokes } from '../Land.jsx';
import { ThingArt } from '../Thing.jsx';
import { box, setOf } from '../letters.js';
import { SHELLS } from '../store.js';
import { daysRemembered } from '../plan.js';
import Hear from '../Hear.jsx';
import { hush, pop, say } from '../sound.js';
import { useFreshFocus, useSize, wantsStill } from '../useSize.js';

const PACE = 110; // units a second

/** Puts pieces of writing next to each other, with a little more room around words. */
function lineUp(today) {
  let x = 0;
  const list = [];
  for (const t of today) {
    const b = box(t.ink);
    list.push({ ...t, b, dx: x - b.x0, mid: x + (b.x1 - b.x0) / 2 });
    x += b.x1 - b.x0 + (setOf(t.item) === 'word' ? 60 : 36);
  }
  return { list, width: x };
}

/** The end of a walk: everything written today, standing together, and what grew from it. The snail walks past it all once. */
export default function Done({ child, today, checked, onHome, onGarden, onNextChild }) {
  const [ref, { w, h }] = useSize();
  const heading = useFreshFocus('done');
  const [best, setBest] = useState(null);
  // Only what came out right stands here, so nobody is asked to copy a backwards letter onto paper.
  const { list, width } = useMemo(() => lineUp(today.filter((t) => t.ok)), [today]);

  const portrait = h > w;
  const H = Math.max(portrait ? 350 : 356, ((width + 130) * h) / w);
  const W = (H * w) / h;
  const view = { x: width / 2 - W / 2 + 20, y: 50 - H * (portrait ? 0.46 : 0.54), w: W, h: H };
  const shell = SHELLS[child.shell];
  const grown = list.filter((t) => t.gift === 1).length;
  // The hill behind the letters, where new things stand.
  const hill = { cx: view.x + W / 2, cy: 150, rx: W * 0.75, ry: 168 };
  const crest = (x) => hill.cy - hill.ry * Math.sqrt(1 - ((x - hill.cx) / hill.rx) ** 2);
  const [walking, setWalking] = useState(!wantsStill());
  const stop = width + 14;
  const from = view.x + 10;

  const line =
    grown === 1
      ? 'Something new is growing in your garden.'
      : grown
        ? `${['', '', 'Two', 'Three', 'Four', 'Five', 'Six'][grown] ?? grown} new things are growing in your garden.`
        : checked
          ? 'Now Lexi knows which letters to practise with you.'
          : list.length > 1
            ? 'Which one do you like best? Tap it.'
            : 'Rest your hand.';
  const title = checked ? `Thank you, ${child.name}` : list.length ? `You wrote this, ${child.name}` : `Good walk, ${child.name}`;
  const greeting = title.split(',')[0]; // a recording can't know the name
  const paper = best !== null && !checked ? 'Good choice. Now write that one on paper.' : line;
  useEffect(() => {
    say(`${greeting}. ${paper}`);
    return hush;
  }, [greeting, paper]);

  return (
    <main className="screen" ref={ref}>
      <svg className="field" viewBox={`${view.x} ${view.y} ${W} ${H}`} role="img" aria-label="The writing you did today">
        <Bands {...view} line={H / 262} scenic={!child.plain} clouds={[[0.62, 0.24], [0.92, 0.19]]}>
          <ellipse {...hill} fill="var(--hill)" />
          {list
            .filter((t) => t.gift)
            .map((t) => (
              <g key={t.item} transform={`translate(${t.mid - 28} ${crest(t.mid) + 3 - 56}) scale(.56)`}>
                <g className="grow" style={{ animationDelay: `${Math.max(0, (t.mid - from) / PACE)}s` }}>
                  <ThingArt letter={t.item} grounded days={daysRemembered(child.items[t.item])} />
                </g>
              </g>
            ))}
        </Bands>
        {list.map((t, i) => (
          <g key={t.item} transform={`translate(${t.dx} 0)`} className={best === i ? 'best' : undefined}>
            {best === i && <ellipse cx={(t.b.x0 + t.b.x1) / 2} cy="112" rx={(t.b.x1 - t.b.x0) / 2 + 16} ry="9" fill="var(--sun)" />}
            <Strokes strokes={t.ink} stroke={shell} strokeWidth="9" />
          </g>
        ))}
        <g className={walking ? 'stroll' : undefined} style={{ '--from': `${from - stop}px`, '--for': `${(stop - from) / PACE}s` }} onAnimationEnd={(e) => e.animationName === 'stroll' && setWalking(false)}>
          <SnailAt at={[best === null ? stop : list[best].mid, 101]} shell={shell} size={0.72} happy />
        </g>
      </svg>
      <header className="welcome-top">
        <h1 ref={heading} tabIndex={-1}>
          {title}
        </h1>
        <p role="status">
          {paper}{' '}
          <Hear small onHear={() => say(`${greeting}. ${paper}`)} />
        </p>
      </header>
      {!checked &&
        list.length > 1 &&
        list.map((t, i) => (
          <button
            key={t.item}
            className="pick-best"
            aria-pressed={best === i}
            aria-label={`I like my ${t.item} best`}
            style={{ left: `${((t.b.x0 + t.dx - 14 - view.x) / W) * 100}%`, width: `${((t.b.x1 - t.b.x0 + 28) / W) * 100}%`, top: `${((-6 - view.y) / H) * 100}%`, height: `${(152 / H) * 100}%` }}
            onClick={() => {
              setBest(i);
              setWalking(false);
              pop();
            }}
          />
        ))}
      <footer className="actions">
        <button className={grown ? 'second leave' : 'go leave'} onClick={onHome}>
          Back to my letters
        </button>
        {onNextChild && (
          <button className="second" onClick={onNextChild}>
            Next child
          </button>
        )}
        {grown > 0 && (
          <button className="go" onClick={onGarden}>
            See my garden
          </button>
        )}
      </footer>
    </main>
  );
}
