import { useEffect, useRef, useState } from 'react';
import { Strokes } from '../Land.jsx';
import { Field } from '../Field.jsx';
import { viewFor } from '../view.js';
import { Back, Skip, Speaker, Undo } from '../Icons.jsx';
import { ThingArt } from '../Thing.jsx';
import { SETS, saysOf } from '../letters.js';
import { judge } from '../judge.js';
import { hush, say } from '../sound.js';
import { usePen } from '../usePen.js';
import { useFreshFocus, useSize } from '../useSize.js';

/** The alphabet with nothing to copy and no comments. Shows a grown-up what a child already knows, now and again weeks later. */
export default function Check({ child, onDone }) {
  const [ref, size] = useSize();
  const [topRef, top] = useSize({ w: 0, h: 96 });
  const [n, setN] = useState(0);
  const [ink, setInk] = useState([]);
  const live = useRef([]);
  const answers = useRef({});
  const letter = SETS.small[n];
  const heading = useFreshFocus(n);
  const english = child.lang === 'en';
  const show = (next) => {
    live.current = next;
    setInk(next);
  };
  const pen = usePen({
    onStart: (p) => show([...live.current, [p]]),
    onMove: (points) => live.current.length && show([...live.current.slice(0, -1), [...live.current.at(-1), ...points]]),
    onCancel: () => show(live.current.slice(0, -1)),
    onPen: () => show([]),
  });
  const speak = () => {
    say(english ? `Write ${letter}. ${saysOf(letter)}.` : 'Write this letter.');
    if (!english) say(letter, child.lang, true);
  };
  const latest = useRef(speak);
  useEffect(() => {
    latest.current = speak;
  });
  useEffect(() => {
    latest.current();
    return hush;
  }, [n]);

  const keep = () => {
    if (live.current.length) answers.current[letter] = { ink: live.current, result: judge(letter, live.current, { forms: child.forms, lefty: child.lefty, care: 'usual' }) };
  };
  const next = () => {
    keep();
    show([]);
    if (n + 1 < 26) setN(n + 1);
    else onDone(answers.current);
  };
  const portrait = size.w < 900 && size.h > size.w;
  const view = viewFor(size, [top.h + 26, portrait ? 176 : size.h < 520 ? 84 : 118], 0, 80, child.lines);

  return (
    <main className="screen practice" ref={ref}>
      <h1 className="hidden" ref={heading} tabIndex={-1}>
        Letter {n + 1} of 26
      </h1>
      <header className="practice-top" ref={topRef}>
        <button
          className="quiet"
          onClick={() => {
            keep();
            onDone(answers.current);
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
          <p>{!english ? 'Listen, and write the small letter.' : letter === 'x' ? 'Write the small letter at the end of this.' : 'Write the small letter this starts with.'}</p>
          <button className="quiet" onClick={speak} aria-label="Hear it">
            <Speaker />
            <span className="wide">Hear it</span>
          </button>
        </div>
      </header>
      <Field view={view} pen={pen} label="Write the letter" plain={child.plain}>
        <Strokes strokes={ink} stroke="var(--ink)" strokeWidth="8" />
      </Field>
      <p className="count">{n + 1} of 26</p>
      <footer className="actions">
        {ink.length ? (
          <button className="second" onClick={() => show(live.current.slice(0, -1))}>
            <Undo />
            Undo
          </button>
        ) : (
          <button className="second" onClick={next}>
            I don’t know it
            <Skip />
          </button>
        )}
        <button className="go" onClick={next} disabled={!ink.length}>
          Next
        </button>
      </footer>
    </main>
  );
}
