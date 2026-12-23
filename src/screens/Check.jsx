import { useEffect, useRef, useState } from 'react';
import { Strokes } from '../Land.jsx';
import { Field } from '../Field.jsx';
import { viewFor } from '../view.js';
import { Back, Skip, Undo } from '../Icons.jsx';
import Hear from '../Hear.jsx';
import { ThingArt } from '../Thing.jsx';
import { SETS, saysOf } from '../letters.js';
import { extent } from '../recogniser.js';
import { judge } from '../judge.js';
import { levelOf } from '../plan.js';
import { saveCheck, useStore } from '../store.js';
import { canSay, hush, say } from '../sound.js';
import { usePen } from '../usePen.js';
import { useFreshFocus, useSize } from '../useSize.js';

/** The alphabet with nothing to copy and no comments. Shows a grown-up what a child already knows, now and again weeks later. */
export default function Check({ child, onDone }) {
  const [ref, size] = useSize();
  const [topRef, top] = useSize({ w: 0, h: 96 });
  const [n, setN] = useState(0);
  const [ink, setInk] = useState([]);
  const [before] = useState(child); // what had grown before this check
  const live = useRef([]);
  const today = useRef([]);
  const letter = SETS.small[n];
  const heading = useFreshFocus(n);
  const english = child.lang === 'en';
  const heard = useStore().sound && canSay(child.lang);
  const show = (next) => {
    live.current = next;
    setInk(next);
  };
  const pen = usePen({
    onStart: (p) => show([...live.current, [p]]),
    onMove: (points) => live.current.length && show([...live.current.slice(0, -1), [...live.current.at(-1), ...points]]),
    onCancel: () => show(live.current.slice(0, -1)),
    onPen: () => show(live.current.filter((s) => extent(s) > 45)),
  });
  const speak = () => {
    say(english ? `Write ${letter}. ${saysOf(letter)}.` : 'Write this letter.');
    if (!english) say(letter, child.lang, true);
  };
  const latest = useRef(speak);
  useEffect(() => {
    latest.current = speak;
  });
  // A second tap by accident must not leave out the next letter too.
  const changed = useRef(0);
  useEffect(() => {
    changed.current = performance.now();
    latest.current();
    return hush;
  }, [n]);
  const guard = (e) => {
    if (e.target.closest?.('.actions') && performance.now() - changed.current < 600) e.stopPropagation();
  };

  // Every letter is saved as soon as it is done, so nothing is lost if the tablet falls asleep halfway.
  const keep = (stopping) => {
    if (!live.current.length) return;
    const result = judge(letter, live.current, { forms: child.forms, lefty: child.lefty });
    if (stopping && !result.ok) return; // Half a letter is not held against anyone.
    saveCheck(child.id, letter, result, live.current);
    today.current.push({ item: letter, ink: live.current, ok: true, ...(result.ok && levelOf(before, letter) < 3 && { gift: 1 }) });
  };
  const next = () => {
    keep();
    show([]);
    if (n + 1 < 26) setN(n + 1);
    else onDone(today.current);
  };
  const portrait = size.w < 900 && size.h > size.w;
  const view = viewFor(size, [top.h + 26, portrait ? 176 : size.h < 520 ? 84 : 118], 0, 80, child.lines);

  return (
    <main className="screen practice" ref={ref} onClickCapture={guard}>
      <h1 className="hidden" ref={heading} tabIndex={-1}>
        Letter {n + 1} of 26
      </h1>
      <header className="practice-top" ref={topRef}>
        <button
          className="quiet leave"
          onClick={() => {
            keep(true);
            onDone(today.current);
          }}
        >
          <Back />
          Stop
        </button>
        <div className="bubble" role="status">
          {english && (
            <svg className="clue" viewBox="-4 -4 108 108" role="img" aria-label="Picture clue">
              <ThingArt letter={letter} />
            </svg>
          )}
          <p>{!english ? (heard ? 'Listen, and write the small letter.' : `Write the small letter for ${letter.toUpperCase()}.`) : letter === 'x' ? 'Write the small letter at the end of this.' : 'Write the small letter this starts with.'}</p>
          <Hear onHear={speak} />
        </div>
      </header>
      <Field view={view} pen={pen} label="Write the letter" plain={child.plain}>
        <Strokes strokes={ink} stroke="var(--ink)" strokeWidth="8" />
      </Field>
      <p className="count">{n + 1} of 26</p>
      <footer className="actions">
        {/* Every button keeps its own place, so tapping Undo twice never skips a letter. */}
        <button className="second" disabled={ink.length > 0} onClick={next}>
          I don’t know it
          <Skip />
        </button>
        <button className="second" onClick={() => show(live.current.slice(0, -1))} disabled={!ink.length} aria-label="Undo">
          <Undo />
        </button>
        <button className="go" onClick={next} disabled={!ink.length}>
          Next
        </button>
      </footer>
    </main>
  );
}
