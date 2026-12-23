import { useState } from 'react';
import { Bands, Crawl, Strokes } from '../Land.jsx';
import { useSize } from '../useSize.js';
import Snail from '../Snail.jsx';
import { canWrite, layout } from '../letters.js';
import { SHELLS, addChild, addExample } from '../store.js';

export default function Welcome({ onDone, onCancel }) {
  const [ref, { w, h }] = useSize();
  const [name, setName] = useState('');
  const [shell, setShell] = useState('raspberry');
  const text = canWrite(name) ? name : 'Lexi';
  const { strokes, width } = layout(text);
  // Only the newest letter is written; the ones before it are already there.
  const before = text.length > 1 && name ? layout(text.slice(0, -1)).strokes.length : 0;

  const aspect = w / h;
  const H = Math.max(aspect > 1 ? 330 : 440, (width + 120) / aspect);
  const W = H * aspect;
  const view = { x: width / 2 - W / 2, y: 52 - H * (aspect > 1 ? 0.5 : 0.42), w: W, h: H };

  const start = (e) => {
    e.preventDefault();
    if (!name.trim()) return;
    addChild(name, shell);
    onDone();
  };

  return (
    <main className="screen" ref={ref}>
      <svg className="field" viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} aria-hidden="true">
        <Bands {...view} line={H / 330} scenic />
        <Strokes strokes={strokes.slice(0, before)} stroke={SHELLS[shell]} strokeWidth="9" />
        <Crawl key={text} strokes={strokes.slice(before)} shell={SHELLS[shell]} speed={170} happy />
      </svg>
      <header className="welcome-top">
        <h1>Handwriting practice at a snail’s pace</h1>
        <p>Lexi shows how each letter is made, notices how your child writes it, and gives one small tip at a time.</p>
      </header>
      <form className="welcome-form" onSubmit={start}>
        <label className="name-field">
          <span>Who is writing?</span>
          <input value={name} onChange={(e) => setName(e.target.value)} maxLength={14} autoComplete="off" autoCapitalize="words" spellCheck="false" placeholder="First name" />
        </label>
        <fieldset className="shells">
          <legend>Pick a shell</legend>
          {Object.entries(SHELLS).map(([id, colour]) => (
            <label key={id}>
              <input type="radio" name="shell" value={id} checked={shell === id} onChange={() => setShell(id)} />
              <svg viewBox="-34 -54 68 58" role="img" aria-label={id}>
                <Snail shell={colour} hiding={shell !== id} happy />
              </svg>
            </label>
          ))}
        </fieldset>
        <button className="go" disabled={!name.trim()}>
          Start writing
        </button>
        {onCancel && (
          <button type="button" className="quiet on-earth" onClick={onCancel}>
            Back
          </button>
        )}
        <p className="small-print">
          No sign-up. Names and writing stay on this tablet.
          {!onCancel && (
            <button
              type="button"
              className="link"
              onClick={() => {
                addExample();
                onDone();
              }}
            >
              Look around with an example child
            </button>
          )}
        </p>
      </form>
    </main>
  );
}
