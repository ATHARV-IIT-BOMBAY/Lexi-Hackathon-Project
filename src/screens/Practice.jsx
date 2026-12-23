import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Bands, Crawl, SnailAt, Starts, Strokes } from '../Land.jsx';
import { useSize } from '../useSize.js';
import { usePen } from '../usePen.js';
import { ThingArt } from '../Thing.jsx';
import Snail from '../Snail.jsx';
import { NAMES, box, cueFor, layout, resample, saysOf, setOf } from '../letters.js';
import { judge, tipFor } from '../judge.js';
import { SHELLS, levelOf, record, setSound, stepsFor, useStore } from '../store.js';
import { chime, grow, hush, say } from '../sound.js';

const STEP_NAMES = { watch: 'Watch', trace: 'Trace', copy: 'Copy', memory: 'Remember', listen: 'Listen' };
const APART = 75; // space between the letter to copy and the place to write

function viewFor({ w, h }, x0, x1) {
  const aspect = w / h;
  const H = Math.max(262, (x1 - x0 + 70) / aspect);
  return { x: (x0 + x1) / 2 - (H * aspect) / 2, y: 58 - H / 2, w: H * aspect, h: H };
}
const Field = ({ view, pen, label, children }) => (
  <svg className="field writing" viewBox={`${view.x} ${view.y} ${view.w} ${view.h}`} role="img" aria-label={label} {...pen}>
    <Bands {...view} line={view.h / 262} scenic />
    {children}
  </svg>
);

function Watch({ item, size, shell, onDone }) {
  const { strokes, width } = layout(item);
  const [run, setRun] = useState(0);
  const [ended, setEnded] = useState(false);
  return (
    <>
      <Field view={viewFor(size, 0, width)} label={`The snail writes ${item}`}>
        <Strokes strokes={strokes} stroke="#fff" strokeOpacity=".75" strokeWidth="17" />
        <Crawl key={run} strokes={strokes} shell={shell} onEnd={() => setEnded(true)} happy={ended} />
        <Starts strokes={strokes} />
      </Field>
      <footer className="actions">
        <button
          className="second"
          onClick={() => {
            setEnded(false);
            setRun(run + 1);
          }}
        >
          Watch again
        </button>
        <button className="go" onClick={onDone}>
          My turn
        </button>
      </footer>
    </>
  );
}

function Trace({ item, size, shell, onDone }) {
  const { strokes, width } = layout(item);
  const paths = useMemo(() => layout(item).strokes.map((s) => resample(s, 2)), [item]);
  const [at, setAt] = useState({ s: 0, i: 0 });
  const spot = useRef(at);
  const held = useRef(false);
  const finger = useRef(null);
  const done = at.s >= paths.length;

  const go = (next) => {
    spot.current = next;
    setAt(next);
  };
  const follow = (points) => {
    if (!held.current) return;
    let { s, i } = spot.current;
    const path = paths[s];
    const away = (k, p) => Math.hypot(path[k][0] - p[0], path[k][1] - p[1]);
    // A quick swipe reports points far apart, so fill in the line between them.
    const line = resample([finger.current, ...points], 4);
    finger.current = points.at(-1);
    for (const p of line) {
      // The snail only ever moves forwards, and waits if the finger wanders off.
      for (;;) {
        let to = i;
        for (let k = i + 1; k <= Math.min(i + 8, path.length - 1); k++) if (away(k, p) < away(to, p)) to = k;
        if (to === i || away(to, p) > 24) break;
        i = to;
      }
    }
    if (i >= path.length - 4) {
      held.current = false;
      go({ s: s + 1, i: 0 });
      if (s + 1 === paths.length) {
        chime();
        onDone();
      }
    } else if (i !== spot.current.i) go({ s, i });
  };
  const pen = usePen({
    onStart(p) {
      if (spot.current.s >= paths.length) return;
      const { s, i } = spot.current;
      const [x, y] = paths[s][i];
      held.current = Math.hypot(p[0] - x, p[1] - y) < 34;
      finger.current = p;
      follow([p]);
    },
    onMove: follow,
    onEnd: () => (held.current = false),
  });
  const head = done ? paths.at(-1).at(-1) : paths[at.s][at.i];
  const ahead = done ? head : paths[at.s][Math.min(at.i + 6, paths[at.s].length - 1)];
  return (
    <Field view={viewFor(size, 0, width)} pen={pen} label={`Trace ${item} by moving the snail`}>
      <Strokes strokes={strokes} stroke="#fff" strokeOpacity=".75" strokeWidth="17" />
      {!done && <Strokes strokes={[paths[at.s].slice(at.i)]} stroke="var(--ink)" strokeOpacity=".6" strokeWidth="2.6" strokeDasharray="0.1 7" />}
      <Strokes strokes={[...paths.slice(0, at.s), ...(done || at.i === 0 ? [] : [paths[at.s].slice(0, at.i + 1)])]} stroke={shell} strokeWidth="11" />
      {!done && at.i === 0 && <circle className="pulse" cx={head[0]} cy={head[1]} r="15" fill="none" stroke="var(--ink)" strokeWidth="2.5" />}
      <SnailAt at={head} shell={shell} faceLeft={ahead[0] < head[0] - 1} happy={done} />
    </Field>
  );
}

function Write({ item, size, shell, lefty, memory, listen, grew, onResult, result, onAgain, onNext, missed }) {
  const { strokes, width } = layout(item);
  const word = setOf(item) === 'word';
  const [looking, setLooking] = useState(memory && !listen);
  const [ink, setInk] = useState([]);
  const live = useRef([]);

  const model = !memory && !word;
  const room = Math.max(width, 80);
  const modelX = lefty ? room + APART : 0;
  const view = viewFor(size, 0, model ? room * 2 + APART : width);
  const pen = usePen({
    onStart(p) {
      if (looking || result) return;
      live.current = [...live.current, [p]];
      setInk(live.current);
    },
    onMove(points) {
      if (looking || result || !live.current.length) return;
      live.current = [...live.current.slice(0, -1), [...live.current.at(-1), ...points]];
      setInk(live.current);
    },
  });
  const undo = () => {
    live.current = live.current.slice(0, -1);
    setInk(live.current);
  };
  const again = () => {
    live.current = [];
    setInk([]);
    setLooking(memory && !listen);
    onAgain();
  };
  const shift = ink.length ? (box(ink).x0 + box(ink).x1 - width) / 2 : 0;
  const ghost = result && !result.ok;

  return (
    <>
      <Field view={view} pen={pen} label={listen ? 'Write what you hear' : memory ? `Write ${item} from memory` : `Copy ${item}`}>
        {(model || looking) && (
          <g transform={`translate(${looking ? 0 : modelX} 0)`}>
            <Strokes strokes={strokes} stroke="#fff" strokeOpacity=".75" strokeWidth="17" />
            <Strokes strokes={strokes} stroke="var(--ink)" strokeWidth="5" />
            {!word && <Starts strokes={strokes} />}
          </g>
        )}
        <Strokes strokes={ink} stroke={result?.ok ? shell : 'var(--ink)'} strokeOpacity={ghost ? 0.35 : 1} strokeWidth="8" />
        {ghost && (
          <g transform={`translate(${shift} 0)`}>
            <Crawl key={missed} strokes={strokes} shell={shell} speed={110} />
          </g>
        )}
        {grew && (
          <g className="grow" transform={`translate(${Math.max(view.x + 14, (model && !lefty ? 0 : box(ink).x0) - 112)} 20) scale(.8)`}>
            <g>
              <ThingArt letter={item} />
            </g>
          </g>
        )}
        {result?.ok && <SnailAt at={[ink.length ? Math.min(box(ink).x1 + 34, view.x + view.w - 24) : 0, 101]} shell={shell} happy />}
      </Field>
      <footer className="actions">
        {looking ? (
          <button className="go" onClick={() => setLooking(false)}>
            Hide it, I’m ready
          </button>
        ) : result ? (
          <>
            {!result.ok && (
              <button className="second" onClick={onNext}>
                Keep walking
              </button>
            )}
            <button className="go" onClick={result.ok ? onNext : again}>
              {result.ok ? 'Next' : 'Try again'}
            </button>
          </>
        ) : (
          <>
            <button className="second" onClick={undo} disabled={!ink.length}>
              Undo
            </button>
            <button className="go" onClick={() => onResult(judge(item, live.current, { lefty }), live.current)} disabled={!ink.length}>
              I wrote it
            </button>
          </>
        )}
      </footer>
    </>
  );
}

const PROMPTS = {
  watch: (item) => cueFor(item),
  trace: () => 'Take the snail for a walk along the letter.',
  copy: (item) => (setOf(item) === 'word' ? 'Copy the word onto the lines.' : 'Now write it next to this one.'),
  memory: () => 'Look at it well. When it hides, write it on your own.',
  listen: (item, lang) => (setOf(item) === 'word' ? 'Listen to the word, then write it.' : lang !== 'en' ? 'Listen to the letter, then write it.' : `Listen, then write the ${item === 'x' ? 'last' : 'first'} letter of this.`),
};

export default function Practice({ child, items, listen, onFinish, onLeave }) {
  const { sound } = useStore();
  const [ref, size] = useSize();
  const [plan] = useState(() => items.flatMap((item) => (listen ? ['listen'] : stepsFor(levelOf(child, item))).map((step) => ({ item, step }))));
  const [n, setN] = useState(0);
  const [result, setResult] = useState(null);
  const [missed, setMissed] = useState(0);
  const [traced, setTraced] = useState(false);
  const [grew, setGrew] = useState(false);
  const { item, step } = plan[n];
  const steps = plan.filter((p) => p.item === item).map((p) => p.step);
  const shell = SHELLS[child.shell];
  const word = setOf(item) === 'word';

  const message = grew ? `${saysOf(item)}. It’s in your garden now.` : result ? tipFor(item, result) : traced ? 'You got the snail home.' : PROMPTS[step](item, child.lang);
  const dictating = step === 'listen' && !result;
  const speak = useCallback(() => {
    if (!dictating) say(message);
    else if (word) {
      say('Write this word.');
      say(item, child.lang, true);
    } else say(`Write the letter ${item}.${child.lang === 'en' ? ` ${NAMES[item]}.` : ''}`);
  }, [message, dictating, word, item, child.lang]);
  useEffect(() => {
    speak();
    return hush;
  }, [speak, n]);

  const next = () => {
    setResult(null);
    setMissed(0);
    setTraced(false);
    setGrew(false);
    if (n + 1 < plan.length) setN(n + 1);
    else onFinish();
  };

  return (
    <main className="screen practice" ref={ref}>
      {step === 'watch' && <Watch key={n} item={item} size={size} shell={shell} onDone={next} />}
      {step === 'trace' && (
        <>
          <Trace
            key={n}
            item={item}
            size={size}
            shell={shell}
            onDone={() => {
              record(child.id, item, 'trace', { ok: true, issue: null });
              setTraced(true);
            }}
          />
          <footer className="actions">
            {traced && (
              <button className="go" onClick={next}>
                Next
              </button>
            )}
          </footer>
        </>
      )}
      {['copy', 'memory', 'listen'].includes(step) && (
        <Write
          key={n}
          item={item}
          size={size}
          shell={shell}
          lefty={child.lefty}
          memory={step !== 'copy'}
          listen={step === 'listen'}
          grew={grew}
          result={result}
          missed={missed}
          onResult={(r, ink) => {
            const planted = r.ok && step !== 'copy' && setOf(item) === 'small' && levelOf(child, item) < 3;
            record(child.id, item, step, r, ink);
            setResult(r);
            setGrew(planted);
            if (planted) grow();
            else if (r.ok) chime();
            else setMissed(missed + 1);
          }}
          onAgain={() => setResult(null)}
          onNext={next}
        />
      )}
      <header className="practice-top">
        <button className="quiet" onClick={onLeave}>
          Stop
        </button>
        <div className="bubble" role="status">
          {dictating && !word && child.lang === 'en' ? (
            <svg className="clue" viewBox="0 0 100 100" role="img" aria-label="Picture clue">
              <ThingArt letter={item} />
            </svg>
          ) : (
            <svg viewBox="-34 -54 68 58" aria-hidden="true">
              <Snail shell={shell} happy={result?.ok || traced} />
            </svg>
          )}
          <p>
            {word && step === 'copy' && !result && <strong className="copy-word">{item}</strong>}
            {message}
          </p>
          <button className="quiet" onClick={speak} disabled={!sound}>
            Hear it
          </button>
        </div>
        <button className="quiet" aria-pressed={sound} onClick={() => setSound(!sound)}>
          {sound ? 'Sound on' : 'Sound off'}
        </button>
      </header>
      <ol className="steps" aria-label="Steps for this one">
        {steps.map((s) => (
          <li key={s} aria-current={s === step ? 'step' : undefined} className={steps.indexOf(s) < steps.indexOf(step) ? 'past' : ''}>
            {STEP_NAMES[s]}
          </li>
        ))}
      </ol>
    </main>
  );
}
