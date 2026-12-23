import { useEffect, useMemo, useRef, useState } from 'react';
import { Bands, Crawl, SnailAt, Starts, Strokes } from '../Land.jsx';
import { Field } from '../Field.jsx';
import { viewFor } from '../view.js';
import { Again, Back, Eye, Skip, Undo } from '../Icons.jsx';
import Hear from '../Hear.jsx';
import { ThingArt } from '../Thing.jsx';
import Snail from '../Snail.jsx';
import { useFreshFocus, useSize } from '../useSize.js';
import { usePaths } from '../usePaths.js';
import { usePen } from '../usePen.js';
import { NAMES, box, cueFor, layout, nameOf, saysOf, setOf } from '../letters.js';
import { extent } from '../recogniser.js';
import { judge, tipFor } from '../judge.js';
import { clueFor, daysRemembered, stepsFor } from '../plan.js';
import { SHELLS, getState, record, useStore } from '../store.js';
import { canSay, chime, grow, hush, say } from '../sound.js';

const STEP_NAMES = { watch: 'Watch', trace: 'Trace', copy: 'Copy', memory: 'Remember', listen: 'Listen' };
const APART = 75; // space between the letter to copy and the place to write

function Trace({ strokes, shell, onDone, onLost, onLocked, ...field }) {
  const paths = usePaths(strokes);
  const [at, setAt] = useState({ s: 0, i: 0 });
  const [hop, setHop] = useState(0);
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
    let { i } = spot.current;
    const { s } = spot.current;
    const path = paths[s].points;
    const away = (k, p) => Math.hypot(path[k][0] - p[0], path[k][1] - p[1]);
    // A quick swipe reports points far apart, so fill in the line between them.
    const line = points.flatMap((p) => {
      const from = finger.current;
      finger.current = p;
      const n = Math.max(1, Math.ceil(Math.hypot(p[0] - from[0], p[1] - from[1]) / 4));
      return Array.from({ length: n }, (_, k) => [from[0] + ((p[0] - from[0]) * (k + 1)) / n, from[1] + ((p[1] - from[1]) * (k + 1)) / n]);
    });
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
      if (s + 1 === paths.length) onDone();
    } else if (i !== spot.current.i) go({ s, i });
  };
  const pen = usePen({
    onStart(p) {
      const { s, i } = spot.current;
      if (s >= paths.length) return onLocked();
      const [x, y] = paths[s].points[i];
      held.current = Math.hypot(p[0] - x, p[1] - y) < 34;
      finger.current = p;
      if (held.current) return follow([p]);
      setHop((n) => n + 1);
      onLost();
    },
    onMove: follow,
    onEnd: () => (held.current = false),
  });
  const here = paths[Math.min(at.s, paths.length - 1)];
  const spotNow = done ? here.points.length - 1 : at.i;
  return (
    <Field {...field} pen={pen}>
      <Strokes strokes={strokes} stroke="#fff" strokeOpacity=".75" strokeWidth="17" />
      {!done && <Strokes strokes={[here.points.slice(at.i)]} stroke="var(--ink)" strokeOpacity=".6" strokeWidth="2.6" strokeDasharray="0.1 7" />}
      <Strokes strokes={[...paths.slice(0, at.s).map((p) => p.points), ...(done || at.i === 0 ? [] : [here.points.slice(0, at.i + 1)])]} stroke={shell} strokeWidth="11" />
      {!done && at.i === 0 && <circle className="pulse" cx={here.points[0][0]} cy={here.points[0][1]} r="17" fill="none" stroke="var(--ink)" strokeWidth="2.5" />}
      <SnailAt at={here.points[spotNow]} lean={here.lean[spotNow]} shell={shell} size={0.56} hop={hop} happy={done} />
    </Field>
  );
}

// After these tips the snail shows what it means.
const SHOWN = ['start', 'direction', 'round', 'stick', 'many'];
/** The place to write. `padRef` always holds the newest ink, so nothing is lost when the child stops. */
function Write({ padRef, first, strokes, modelAt, guide, part, result, shell, width, onReady, onLocked, onInk, gift, letter, ...field }) {
  const [ink, setInk] = useState(first);
  const show = (next) => {
    padRef.current = next;
    setInk(next);
    onInk(next.length > 0);
  };
  const locked = Boolean(result);
  const pen = usePen({
    onStart(p) {
      if (locked) return onLocked();
      if (guide === 'show') onReady(); // Starting to write is as good as saying "I'm ready".
      show([...padRef.current, [p]]);
    },
    onMove(points) {
      if (!locked && padRef.current.length) show([...padRef.current.slice(0, -1), [...padRef.current.at(-1), ...points]]);
    },
    onCancel: () => !locked && show(padRef.current.slice(0, -1)),
    onPen: () => !locked && show(padRef.current.filter((s) => extent(s) > 45)),
  });
  const b = ink.length ? box(ink) : { x0: 0, x1: width, y0: 0, y1: 100 };
  const { view } = field;
  // The new thing stands beside the letter, never on it.
  const room = b.x0 - view.x - 14;
  const size = Math.max(0.34, Math.min(0.85, room / 112));
  const wrong = result && !result.ok && result.issue !== 'compare';
  const showing = wrong || (!gift && SHOWN.includes(result?.issue));
  return (
    <Field {...field} pen={pen}>
      {(guide === 'show' || guide === 'beside') && (
        <g transform={`translate(${guide === 'beside' ? modelAt : 0} 0)`}>
          <Strokes strokes={strokes} stroke="#fff" strokeOpacity=".75" strokeWidth="17" />
          <Strokes strokes={strokes} stroke="var(--ink)" strokeWidth="5" />
          {letter && <Starts strokes={strokes} />}
        </g>
      )}
      {guide === 'under' && (
        <>
          <Strokes strokes={strokes} stroke="#fff" strokeOpacity=".75" strokeWidth="17" />
          <Strokes strokes={strokes} stroke="var(--ink)" strokeOpacity=".6" strokeWidth="3.4" strokeDasharray="0.1 8" />
          {letter && <Starts strokes={strokes} />}
        </>
      )}
      <Strokes strokes={ink} stroke={result?.ok ? shell : 'var(--ink)'} strokeOpacity={wrong ? 0.55 : showing ? 0.35 : 1} strokeWidth="8" />
      {part && <Crawl strokes={[part]} shell={shell} speed={70} />}
      {showing && (
        <g transform={`translate(${letter ? (b.x0 + b.x1 - width) / 2 : b.x0} 0)`}>
          <Crawl strokes={strokes} shell={shell} speed={letter ? 100 : 170} />
        </g>
      )}
      {gift && (
        <g transform={`translate(${b.x0 - 6 - 106 * size} ${100 - 100 * size}) scale(${size})`}>
          <g className="grow">
            <ThingArt letter={gift.letter} days={gift.days} grounded />
          </g>
        </g>
      )}
      {result?.ok && !showing && <SnailAt at={[Math.min(b.x1 + 34, view.x + view.w - 24), 101]} shell={shell} happy />}
    </Field>
  );
}

/** Four dots on a line: how far along this letter is. */
function Trail({ steps, step, shell }) {
  const at = steps.indexOf(step);
  return (
    <ol className="trail" style={{ '--shell': shell }} aria-label="Steps for this one">
      {steps.map((s, i) => (
        <li key={s} className={i < at ? 'past' : ''} aria-current={i === at ? 'step' : undefined}>
          {i === at && (
            <svg viewBox="-34 -56 68 58" aria-hidden="true">
              <Snail shell={shell} />
            </svg>
          )}
          <span>{STEP_NAMES[s]}</span>
        </li>
      ))}
    </ol>
  );
}
/** A stone for each part of the walk. Only the ones already passed show their letter, or the answer would stand in the corner. */
function Stones({ items, item, shell }) {
  const at = items.indexOf(item);
  return (
    <ol className="path-stones" style={{ '--shell': shell }} aria-label={`${at + 1} of ${items.length} in this walk`}>
      {items.map((i, k) => (
        <li key={i} className={k < at ? 'past' : ''} aria-current={k === at ? 'true' : undefined}>
          {k < at && setOf(i) !== 'shape' && i}
        </li>
      ))}
    </ol>
  );
}

const begin = (step, silent) => ({ looking: step === 'memory' || silent, silent, from: [], wrote: false, result: null, tip: null, part: null, misses: 0, asked: 0, helped: false, peeked: false, traced: false, lost: 0, gift: null });
const listening = { small: 'Listen, and write the letter.', capital: 'Listen, and write the big letter.', number: 'Listen, and write the number.', shape: 'Listen, and draw it.', word: 'Listen, and write the word.' };

export default function Practice({ child, items, mode, onItem, onFinish, onLeave }) {
  const { sound } = useStore();
  const [ref, size] = useSize();
  const [topRef, top] = useSize({ w: 0, h: 96 });
  const { lang, forms } = child;
  const canHear = sound && canSay('en') && canSay(lang);
  const [plan] = useState(() => items.flatMap((item) => (mode === 'listen' ? ['listen'] : stepsFor(child, item)).map((step) => ({ item, step }))));
  const [n, setN] = useState(0);
  const { item, step } = plan[n];
  // With no sound and no picture there is nothing to go on, so show it first and then hide it.
  const silentAt = (i) => plan[i].step === 'listen' && !canHear && !clueFor(child, plan[i].item);
  const [now, setNow] = useState(() => begin(step, silentAt(0)));
  const patch = (p) => setNow((s) => ({ ...s, ...p }));
  const pad = useRef([]);
  const today = useRef(new Map());
  const [run, setRun] = useState(0);
  const heading = useFreshFocus(`${n} ${now.looking} ${!now.result}`);

  const shell = SHELLS[child.shell];
  const set = setOf(item);
  const word = set === 'word';
  const letter = !word;
  const name = nameOf(item);
  const clue = clueFor(child, item);
  const { strokes, width } = useMemo(() => layout(item, forms), [item, forms]);
  const writing = ['copy', 'memory', 'listen'].includes(step);
  const { result, gift, looking, misses } = now;

  // --- What the snail says ---
  const intro = { small: lang === 'en' ? `${saysOf(item)}.` : `This is ${item}.`, capital: `This is a big ${item}.`, number: `This is ${item}.`, shape: `This is ${name}.`, word: `This word is ${item}.` }[set];
  const make = set === 'shape' ? 'draw' : 'write';
  const kind = { small: 'letter', capital: 'letter', number: 'number', shape: 'line', word: 'word' }[set];
  const arrivals = lang === 'en' ? [`${saysOf(item)}. It’s in your garden now.`, `That’s ${item}. A flower grew next to your ${NAMES[item]}.`, `That’s ${item}. A butterfly came to your ${NAMES[item]}.`] : ['Something', 'A flower', 'A butterfly'].map((what) => `That’s ${item}. ${what} is in your garden now.`);
  const message = gift
    ? arrivals[gift - 1]
    : now.helped && result
      ? result.ok
        ? `That’s ${name}. We did it together.`
        : `Good try. We’ll meet ${name} again another day.`
      : result?.ok && result.issue === 'compare'
        ? 'Thanks for checking.'
      : result
        ? tipFor(item, result, { forms, turn: n })
        : now.tip
          ? tipFor(item, now.tip, { forms })
          : now.traced
            ? 'You got the snail home.'
            : step === 'watch'
              ? `${intro} ${cueFor(item, forms)}`
              : step === 'trace'
                ? now.lost
                  ? 'Put your finger on the snail.'
                  : `Take the snail for a walk along the ${kind}.`
                : now.helped
                  ? 'Let’s do this one together. Write over the dots.'
                  : looking
                    ? `Look at ${name}. When you’re ready, hide it and write it.`
                    : step === 'copy'
                      ? `Now you ${make} ${name}.`
                      : step === 'listen' && !now.silent
                        ? canHear
                          ? listening[set]
                          : word
                            ? 'Write the word for this.'
                            : `Write the letter ${item === 'x' ? 'at the end of this' : 'this starts with'}.`
                        : `Now you ${make} it.`;
  // From memory, only the voice names the letter. Printed in the message, it could be copied from there.
  const unseen = writing && step !== 'copy' && !result && !now.tip && !now.helped && !looking;
  const dictating = unseen && step === 'listen' && !now.silent;
  const speak = () => {
    const text = !unseen ? message : !dictating ? `Now you ${make} ${name}.` : set === 'shape' ? `Draw ${name}.` : word ? `Write this word: ${item}.` : `Write ${name}.${clue ? ` ${saysOf(clue)}.` : ''}`;
    if (lang === 'en') return say(text);
    // Letters and words in the child's language get that language's voice, the rest is English.
    const at = text.split(' ').findIndex((w) => w.replace(/[.,:?]+$/, '') === item);
    if (at < 0) return say(text);
    const words = text.split(' ');
    if (at) say(words.slice(0, at).join(' '));
    say(item, lang, at > 0);
    const rest = words.slice(at + 1).join(' ');
    if (rest) say(rest, 'en', true);
  };
  // Tells a screen reader which words are not English.
  const inTheirLanguage = (text) => (word && lang !== 'en' ? text.split(item).flatMap((t, i) => (i ? [<span key={i} lang={lang}>{item}</span>, t] : [t])) : text);
  const watched = step === 'watch' ? run : 0; // watching again says it again
  const latest = useRef(speak);
  useEffect(() => {
    latest.current = speak;
  });
  useEffect(() => {
    latest.current();
    return hush;
  }, [message, dictating, n, now.lost, now.asked, watched]);

  // --- Moving on. A second tap by accident must not skip what the snail just said. ---
  const changed = useRef(0);
  useEffect(() => {
    changed.current = performance.now() + (gift ? 600 : 0);
  }, [n, result, looking, gift, now.helped, now.traced]);
  const guard = (e) => {
    if (e.target.closest?.('.actions, .skip') && performance.now() - changed.current < 600) e.stopPropagation();
  };
  // Someone who writes where nothing can be written sees the button to tap give a little hop.
  const [nudge, setNudge] = useState(0);
  const point = () => setNudge(nudge + 1);

  const go = (to, skipped = false) => {
    // What was skipped stays in the walk for later today.
    if (plan[to]?.item !== item && !skipped) onItem?.(item);
    if (!plan[to]) return today.current.size ? onFinish([...today.current.values()]) : onLeave();
    pad.current = [];
    setN(to);
    setNow(begin(plan[to].step, silentAt(to)));
  };
  const nextItem = (skipped) => {
    let to = n + 1;
    while (plan[to]?.item === item) to++;
    go(to, skipped);
  };
  // If copying didn't work out, writing it from memory would only be harder.
  const next = () => (writing && (!result?.ok || now.helped) ? nextItem() : go(n + 1));

  const settle = (r) => {
    const ink = pad.current;
    const as = now.helped ? 'trace' : step === 'listen' ? (now.peeked ? 'copy' : now.silent ? 'memory' : 'listen') : step;
    const before = child.items[item];
    record(child.id, item, as, r, now.helped ? null : ink);
    if (r.ok || !today.current.get(item)?.ok) today.current.set(item, { item, ink, ok: r.ok });
    if (!r.ok) return patch({ result: r, tip: null, part: null, misses: misses + 1 });
    const after = getState().children.find((c) => c.id === child.id)?.items[item];
    let present = null;
    if (set === 'small' && after?.level === 3) {
      const days = Math.min(3, daysRemembered(after));
      present = before?.level !== 3 ? 1 : days > daysRemembered(before) ? days : null;
      if (present) today.current.get(item).gift = present;
    }
    patch({ result: r, tip: null, part: null, gift: present });
    if (present) grow();
    else chime();
  };
  const check = () => {
    // With the dots underneath anything fair is fine, but a d is still not called a b.
    if (now.helped) return settle({ ok: judge(item, pad.current, { forms, care: 'gentle', misses: 2 }).ok, issue: null });
    const r = judge(item, pad.current, { forms, care: child.care, lefty: child.lefty, misses });
    // Nearly there: say what is missing and leave the ink, so the child can finish it. After three times, try another way.
    if ((r.issue === 'part' || r.issue === 'tiny') && now.asked < 3) return patch({ tip: r, part: r.part ?? null, asked: now.asked + 1 });
    if (r.issue === 'compare') return patch({ result: r, tip: null, part: null, misses: misses + 1 });
    settle(r);
  };
  const again = (helped = false) => {
    // Lexi couldn't read it and the child saw that it doesn't match: that was a try too.
    if (result?.issue === 'compare' && !result.ok) record(child.id, item, step, result, pad.current);
    pad.current = [];
    setRun(run + 1);
    patch({ from: [], result: null, tip: null, part: null, wrote: false, helped, gift: null, looking: !helped && (step === 'memory' || now.silent) });
  };
  const undo = () => {
    pad.current = pad.current.slice(0, -1);
    setRun(run + 1); // draws the page again from what is left
    patch({ from: pad.current, wrote: pad.current.length > 0, part: null, ...(!pad.current.length && { tip: null }) });
  };
  const leave = () => {
    // Good writing is kept even when the child stops before saying "I wrote it". Half a letter is not held against them.
    let done = result?.ok;
    if (writing && !result && !now.helped && pad.current.length) {
      const r = judge(item, pad.current, { forms, care: child.care, lefty: child.lefty });
      if (r.ok) settle(r);
      done = r.ok;
    }
    if (done && (now.helped || plan[n + 1]?.item !== item)) onItem?.(item);
    onLeave();
  };

  // --- Where things go ---
  const portrait = size.w < 900 && size.h > size.w;
  const beside = step === 'copy' && letter && !now.helped;
  const room = Math.max(width, 80);
  const edges = [top.h + 26, portrait ? 176 : size.h < 520 ? 84 : 118];
  const view = viewFor(size, edges, 0, beside ? room * 2 + APART : width, child.lines);
  const field = { view, plain: child.plain, strokes, shell };
  const model = (word && step === 'copy' && !result) || result?.issue === 'compare';
  const steps = plan.filter((p) => p.item === item).map((p) => p.step);

  return (
    <main className="screen practice" ref={ref} onClickCapture={guard}>
      <h1 className="hidden" ref={heading} tabIndex={-1}>
        {dictating ? 'Listen and write' : inTheirLanguage(`${STEP_NAMES[step]}: ${name}`)}
      </h1>
      <header className="practice-top" ref={topRef}>
        <button className="quiet leave" onClick={leave}>
          <Back />
          Stop
        </button>
        <button className="quiet skip" onClick={() => nextItem(true)}>
          Skip
          <Skip />
        </button>
        <div className="bubble" role="status">
          {model ? (
            <svg className="model" viewBox={`-16 -12 ${width + 32} 166`} role="img" aria-label={item}>
              <Bands x={-600} y={-300} w={width + 1200} h={800} line={1.6} />
              <Strokes strokes={strokes} stroke="var(--ink)" strokeWidth="7" />
            </svg>
          ) : dictating && clue ? (
            <svg className="clue" viewBox="-4 -4 108 108" role="img" aria-label="Picture clue">
              <ThingArt letter={clue} />
            </svg>
          ) : (
            <svg className="speaker" viewBox="-34 -56 68 60" aria-hidden="true">
              <Snail shell={shell} happy={result?.ok || now.traced} hiding={writing && step !== 'copy' && !looking && !result && !now.wrote && !dictating} />
            </svg>
          )}
          <p>{inTheirLanguage(message)}</p>
          <Hear onHear={speak} />
        </div>
      </header>

      {step === 'watch' && (
        <Field key={`watch ${n}`} {...field} label={`The snail writes ${name}`} pen={{ onPointerDown: point }}>
          <Strokes strokes={strokes} stroke="#fff" strokeOpacity=".75" strokeWidth="17" />
          {letter && <Starts strokes={strokes} />}
          {/* It waits at the start while Lexi says the name, then moves while Lexi says how. */}
          <Crawl key={run} strokes={strokes} shell={shell} speed={word ? 130 : 62} wait={1.3} />
        </Field>
      )}
      {step === 'trace' && (
        <Trace
          key={`trace ${n}`}
          {...field}
          label={`Trace ${name} by moving the snail`}
          onLost={() => patch({ lost: now.lost + 1 })}
          onLocked={point}
          onDone={() => {
            record(child.id, item, 'trace', { ok: true });
            chime();
            patch({ traced: true });
          }}
        />
      )}
      {writing && (
        <Write
          key={`write ${n} ${run}`}
          {...field}
          padRef={pad}
          first={now.from}
          width={width}
          letter={letter}
          label={dictating ? 'Write what you hear' : `Write ${name}`}
          modelAt={child.lefty ? room + APART : 0}
          guide={now.helped ? 'under' : looking ? 'show' : beside ? 'beside' : null}
          part={now.part}
          result={result}
          gift={gift && { letter: item, days: gift }}
          onReady={() => patch({ looking: false })}
          onLocked={point}
          onInk={(wrote) => (wrote !== now.wrote || now.part) && patch({ wrote, part: null })}
        />
      )}

      <Trail steps={steps} step={step} shell={shell} />
      {items.length > 1 && <Stones items={items} item={item} shell={shell} />}
      <footer key={`buttons ${nudge}`} className={nudge ? 'actions nudge' : 'actions'}>
        {step === 'watch' && (
          <>
            <button className="second" onClick={() => setRun(run + 1)}>
              <Again />
              Watch again
            </button>
            <button className="go" onClick={next}>
              My turn
            </button>
          </>
        )}
        {step === 'trace' && now.traced && (
          <button className="go" onClick={next}>
            Next
          </button>
        )}
        {writing && looking && (
          <button className="go" onClick={() => patch({ looking: false })}>
            Hide it, I’m ready
          </button>
        )}
        {writing && !looking && !result && (
          <>
            {/* Every button keeps its own place, so tapping Undo twice never lands on something else. */}
            {step !== 'copy' && !now.helped && (
              <button className="second" disabled={now.wrote} onClick={() => patch({ looking: true, peeked: step === 'listen' })}>
                <Eye />
                {step === 'listen' ? 'Show me' : 'Look again'}
              </button>
            )}
            <button className="second" onClick={undo} disabled={!now.wrote} aria-label="Undo">
              <Undo />
              {(step === 'copy' || now.helped) && 'Undo'}
            </button>
            <button className="go" onClick={check} disabled={!now.wrote}>
              I wrote it
            </button>
          </>
        )}
        {result?.issue === 'compare' && !result.ok && (
          <>
            <button className="second" onClick={() => again(misses > 1)}>
              {misses > 1 ? 'Do it together' : 'Try again'}
            </button>
            <button className="go" onClick={() => settle({ ok: true, issue: 'compare' })}>
              They match
            </button>
          </>
        )}
        {result && !result.ok && now.helped && (
          <button className="go" onClick={next}>
            Next
          </button>
        )}
        {result && result.issue !== 'compare' && !result.ok && !now.helped && (
          <>
            <button className="second" onClick={next}>
              Keep walking
            </button>
            {misses < 2 ? (
              <button className="go" onClick={() => again()}>
                Try again
              </button>
            ) : (
              <button className="go" onClick={() => again(true)}>
                Do it together
              </button>
            )}
          </>
        )}
        {result?.ok && (
          <>
            {result.issue && result.issue !== 'compare' && !gift && (
              <button className="second" onClick={() => again()}>
                <Again />
                Try again
              </button>
            )}
            <button className="go" onClick={next}>
              Next
            </button>
          </>
        )}
      </footer>
    </main>
  );
}
