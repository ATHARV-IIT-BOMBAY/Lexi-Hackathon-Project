import { useEffect, useMemo, useRef, useState } from 'react';
import { Strokes } from '../Land.jsx';
import { Field } from '../Field.jsx';
import { Back } from '../Icons.jsx';
import Hear from '../Hear.jsx';
import Snail from '../Snail.jsx';
import { SHELLS } from '../store.js';
import { judge, tipFor } from '../judge.js';
import { hush, say } from '../sound.js';
import { usePen } from '../usePen.js';
import { useFreshFocus, useSize, wantsStill } from '../useSize.js';
import { askOctober, greyLetter, onTheLines, timed } from '../october/ask.js';

const MIXED_UP = { b: 'd', d: 'b', p: 'q', q: 'p' };
const COMMIT = 'https://github.com/ATHARV-IIT-BOMBAY/Lexi-Hackathon-Project/commit/e79cea563941ad526e24ea74913692157842c1e1';

// As many points as the old page noted from a hand at normal speed. This d for a b scored 96 there too.
const byHand = (strokes) => timed(strokes.map((s) => s.filter((_, i) => i % 4 === 0 || i === s.length - 1)));
/** The first `n` points of some strokes. */
const upTo = (strokes, n) => strokes.map((s, i) => s.slice(0, Math.max(0, n - strokes.slice(0, i).flat().length))).filter((s) => s.length);

/** One piece of writing, two answers. For visitors who want to see what the rebuild changed. */
export default function OldAndNew({ onBack }) {
  const [asked, setAsked] = useState('b');
  const [shows, setShows] = useState(1); // how often the page has written a wrong letter itself. 0 when the visitor writes.
  const [ink, setInk] = useState([]);
  const [answers, setAnswers] = useState(null);
  const [ref, size] = useSize({ w: 640, h: 420 });
  const heading = useFreshFocus('old and new');
  const lines = useMemo(() => onTheLines(asked), [asked]);
  const grey = lines.now(greyLetter(asked));
  const said = useRef(null);
  const mine = useRef(null); // the visitor's strokes with their times, or null when the next touch starts afresh
  const turn = useRef(0); // October answers late, so an answer to older writing must not turn up
  const wrong = MIXED_UP[asked];

  const ask = async (letter, strokes, october) => {
    const now = (turn.current += 1);
    mine.current = null;
    const result = judge(letter, strokes);
    setAnswers({ now: tipFor(letter, result), ok: result.ok });
    const then = await askOctober(letter, october);
    if (now === turn.current) setAnswers((a) => ({ ...a, then }));
  };
  const clear = () => {
    turn.current += 1;
    mine.current = null;
    setAnswers(null);
    setInk([]);
  };

  // The page writes the wrong letter once, so there is something to see before anyone has touched it.
  useEffect(() => {
    if (!shows) return;
    const theirs = greyLetter(MIXED_UP[asked]);
    const strokes = lines.now(theirs);
    const all = strokes.flat().length;
    let raf;
    let began;
    const tick = (t) => {
      began ??= t;
      const n = wantsStill() ? all : ((t - began) / 1300) * all;
      setInk(upTo(strokes, n));
      if (n < all) raf = requestAnimationFrame(tick);
      else ask(asked, strokes, byHand(theirs));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [shows, asked, lines]);
  useEffect(() => hush, []);

  const show = () => {
    clear();
    setShows(shows + 1);
  };
  const draw = (strokes) => {
    mine.current = strokes;
    setInk(strokes.map((s) => s.flatMap((e) => e.points)));
  };
  const pen = usePen({
    onStart(p) {
      if (!mine.current) clear();
      setShows(0);
      draw([...(mine.current ?? []), [{ points: [p], time: performance.now() }]]);
    },
    onMove: (points) => mine.current && draw([...mine.current.slice(0, -1), [...mine.current.at(-1), { points, time: performance.now() }]]),
    onCancel: () => mine.current && draw(mine.current.slice(0, -1)),
  });
  // The old page noted one point each time the finger moved.
  const askBoth = () => {
    ask(asked, ink, mine.current.map((s) => s.map((e) => ({ ...lines.then(e.points.at(-1)), time: e.time }))));
    said.current.scrollIntoView({ block: 'nearest', behavior: wantsStill() ? 'auto' : 'smooth' }); // on a phone they are further down
  };

  const k = Math.min(size.h / 190, size.w / (lines.width + 80));
  const view = { x: (lines.width - size.w / k) / 2, y: -28, w: size.w / k, h: size.h / k };
  return (
    <main className="paper old-and-new">
      <header className="paper-top">
        <h1 ref={heading} tabIndex={-1}>
          One letter, two Lexis
        </h1>
        <button className="quiet leave" onClick={onBack}>
          <Back />
          To the app
        </button>
      </header>
      {/* These words never change while someone writes, or the page would move under the pen. */}
      <p>
        Write over the grey {asked}, right or wrong, and tap <strong>Ask both</strong>. The old Lexi and the new one look at the same writing.
      </p>
      <div className="two">
        <div>
          <div className="pad" ref={ref}>
            <Field view={view} pen={pen} label={`Write over the grey ${asked}`}>
              <Strokes strokes={grey} stroke="#fff" strokeOpacity=".8" strokeWidth="15" />
              <Strokes strokes={grey} stroke="var(--ink)" strokeOpacity=".2" strokeWidth="9" />
              <Strokes strokes={ink} stroke="var(--ink)" strokeWidth="6" />
            </Field>
            <p>{shows > 0 ? `We wrote this ${wrong}. Now you: just write here.` : answers ? 'Write again: a right one, or a wrong one.' : ''}</p>
          </div>
          <div className="row">
            <button className="go" onClick={askBoth} disabled={shows > 0 || !ink.length || Boolean(answers)}>
              Ask both
            </button>
            <button className="second" onClick={clear} disabled={!ink.length}>
              Clear
            </button>
            <button className="second" onClick={show}>
              Write a {wrong} for me
            </button>
            <fieldset className="pick">
              <legend>Lexi asks for</legend>
              {Object.keys(MIXED_UP).map((l) => (
                <button
                  key={l}
                  className="second"
                  aria-pressed={l === asked}
                  onClick={() => {
                    clear();
                    setAsked(l);
                  }}
                >
                  {l}
                </button>
              ))}
            </fieldset>
          </div>
        </div>
        <div className="answers" role="status" ref={said}>
          <section className="october">
            <h2>Lexi on 12 October</h2>
            {!answers ? (
              <p>Waiting for a letter.</p>
            ) : !answers.then ? (
              <p className="score">Thinking…</p>
            ) : (
              <>
                <p className="score">Score: {answers.then.score}/100</p>
                <p>“{answers.then.words}”</p>
                <p>
                  <strong>{answers.then.coins ? `+${answers.then.coins} coins` : 'No coins this time'}</strong>
                </p>
              </>
            )}
          </section>
          <section className="today">
            <h2>Lexi now</h2>
            {answers ? (
              <div className="says">
                <svg viewBox="-34 -56 68 60" aria-hidden="true">
                  <Snail shell={SHELLS.ocean} happy={answers.ok} />
                </svg>
                <p>{answers.now}</p>
                <Hear small onHear={() => say(answers.now)} />
              </div>
            ) : (
              <p>Waiting for a letter.</p>
            )}
          </section>
        </div>
      </div>
      <section>
        <h2>Why the answers differ</h2>
        <p>October’s Lexi measured how well the grey letter was covered. It never looked at which letter it was. Today’s Lexi reads the letter itself, with a small neural network trained on real handwriting.</p>
        <p>
          The October answer is not an imitation. It comes from October’s own scoring code, copied unchanged from{' '}
          <a href={COMMIT} target="_blank" rel="noreferrer">
            the last commit before the rebuild
          </a>
          , with its pause that was made to look like thinking.
        </p>
        <table>
          <thead>
            <tr>
              <td />
              <th scope="col">12 October</th>
              <th scope="col">Now</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="row">1,040 right letters, by 20 people</th>
              <td>31% got coins</td>
              <td>94% accepted</td>
            </tr>
            <tr>
              <th scope="row">The same letters where another was asked for</th>
              <td>6% got coins</td>
              <td>0.4% accepted</td>
            </tr>
            <tr>
              <th scope="row">650 neat mix-ups</th>
              <td>122 got coins</td>
              <td>None accepted</td>
            </tr>
          </tbody>
        </table>
        <p>These 20 people were kept back from training for this test. The version you use here has learned from them since. Nobody has tested Lexi with children yet.</p>
      </section>
    </main>
  );
}
