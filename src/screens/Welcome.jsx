import { useState } from 'react';
import { Bands, Crawl, Strokes } from '../Land.jsx';
import Snail from '../Snail.jsx';
import OpenCopy from './OpenCopy.jsx';
import { canWrite, layout } from '../letters.js';
import { MAX_WORD, SHELLS } from '../store.js';
import { useFreshFocus, useSize, wantsStill } from '../useSize.js';
import { inSafariTab } from '../install.js';

const Hand = ({ left }) => (
  <svg viewBox="0 0 64 64" aria-hidden="true">
    <g transform={left ? undefined : 'translate(64 0) scale(-1 1)'} strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 58 V44 C12 38 8 30 11 28 C14 26 18 31 21 34 V14 a3.6 3.6 0 0 1 7 0 V28 V10 a3.6 3.6 0 0 1 7 0 V28 V13 a3.6 3.6 0 0 1 7 0 V30 V19 a3.4 3.4 0 0 1 6.6 0 V40 C49 48 46 50 45 58 Z" fill="#fff" stroke="var(--ink)" strokeWidth="2.8" transform="translate(60 0) scale(-1 1)" />
    </g>
  </svg>
);

export default function Welcome({ onDone, onCancel, onVisit, onExample }) {
  const [ref, { w, h }] = useSize();
  const [topRef, top] = useSize({ w: 0, h: 150 });
  const [formRef, form] = useSize({ w: 0, h: 210 });
  const heading = useFreshFocus('welcome');
  const [name, setName] = useState('');
  const [shell, setShell] = useState('raspberry');
  const [lefty, setLefty] = useState(null);
  const text = canWrite(name) ? name.trim() : 'Lexi';
  const { strokes, width } = layout(text);
  // Only the newest letter is written; the ones before it are already there.
  const before = text.length > 1 && canWrite(name) ? layout(text.slice(0, -1)).strokes.length : 0;

  // The name stands in the space between the heading and the form, however tall those are.
  const free = Math.max(h - top.h - form.h - 60, 60);
  const scale = Math.min(h / 330, free / 186, w / (width + 120));
  const view = { x: width / 2 - w / scale / 2, y: -40 - (top.h + 44 + (free - 186 * scale) / 2) / scale, w: w / scale, h: h / scale };

  const start = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    onDone({ name, shell, lefty: lefty === true });
  };

  return (
    <main className="screen welcome" ref={ref}>
      <svg className="field" viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} aria-hidden="true">
        <Bands {...view} line={view.h / 330} scenic clouds={[[0.7, 0.31], [0.93, 0.27]]} />
        <Strokes strokes={strokes.slice(0, before)} stroke={SHELLS[shell]} strokeWidth="9" />
        <Crawl key={text} strokes={strokes.slice(before)} shell={SHELLS[shell]} speed={170} size={0.62} happy finished={wantsStill()} />
      </svg>
      <header className="welcome-top" ref={topRef}>
        <h1 ref={heading} tabIndex={-1}>
          {onCancel ? 'A new snail' : 'Handwriting practice at a snail’s pace'}
        </h1>
        {!onCancel && <p>Lexi shows how each letter is made, looks at how your child writes it, and gives one small tip at a time.</p>}
        {!onCancel && inSafariTab() && (
          <details className="tip">
            <summary>Using an iPad? Add Lexi to the Home Screen first.</summary>
            Tap Share, then Add to Home Screen, and open Lexi from there. In a Safari tab, the iPad can erase your child’s writing after a week without a visit.
          </details>
        )}
      </header>
      <form className="welcome-form" onSubmit={start} ref={formRef}>
        <label className="name-field">
          <span>Type a name</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={MAX_WORD} autoComplete="off" autoCapitalize="words" autoCorrect="off" spellCheck="false" placeholder="First name" />
        </label>
        <fieldset className="shells">
          <legend>Pick a shell</legend>
          {Object.entries(SHELLS).map(([id, colour]) => (
            <label key={id}>
              <input type="radio" name="shell" value={id} checked={shell === id} onChange={() => setShell(id)} aria-label={id} />
              <svg viewBox="-34 -56 68 60" aria-hidden="true">
                <Snail shell={colour} hiding={shell !== id} happy />
              </svg>
            </label>
          ))}
        </fieldset>
        <fieldset className="shells hands">
          <legend>Which hand?</legend>
          {[true, false].map((left) => (
            <label key={String(left)}>
              <input type="radio" name="hand" checked={lefty === left} onChange={() => setLefty(left)} aria-label={left ? 'left hand' : 'right hand'} />
              <Hand left={left} />
            </label>
          ))}
        </fieldset>
        <button className="go" disabled={!name.trim()}>
          Start writing
        </button>
        <div className="small-print">
          {onCancel ? (
            <button type="button" className="link leave" onClick={onCancel}>
              Go back
            </button>
          ) : (
            <>
              <span role="status">{name.trim() && !canWrite(name) ? 'Lexi can’t draw this name yet, so it won’t be one of the words.' : 'No sign-up. Everything stays on this tablet.'}</span>
              <button
                type="button"
                className="link"
                onClick={onExample}
              >
                Look around with an example child
              </button>
              <OpenCopy className="link" onDone={onVisit} />
            </>
          )}
        </div>
      </form>
    </main>
  );
}
