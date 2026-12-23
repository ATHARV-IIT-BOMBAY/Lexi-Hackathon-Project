import { useState } from 'react';
import { Bands, Crawl, Strokes } from '../Land.jsx';
import { SETS, TEACHING_ORDER, box, canWrite, layout } from '../letters.js';
import { SHELLS, WORDS, backupOf, dayOf, isTricky, removeChild, restore, setSound, summary, updateChild, useStore } from '../store.js';

const LANGS = { en: 'English', es: 'Spanish', fr: 'French', de: 'German', it: 'Italian' };
const LEVELS = ['Not started', 'Traced', 'Copied', 'From memory'];

/** Tap to watch the strokes again in the order they were written. */
function Ink({ ink, label, shell }) {
  const [run, setRun] = useState(0);
  const b = box(ink);
  return (
    <button className="replay" onClick={() => setRun(run + 1)} aria-label={`${label}. Play it again.`}>
    <svg className="ink" viewBox={`${b.x0 - 22} -40 ${b.x1 - b.x0 + 44} 194`} aria-hidden="true">
      <Bands x={b.x0 - 300} y={-60} w={b.x1 - b.x0 + 600} h={260} line={1.4} />
      {run ? <Crawl key={run} strokes={ink} shell={shell} width={7} speed={110} onEnd={() => setRun(0)} /> : <Strokes strokes={ink} stroke="var(--ink)" strokeWidth="7" />}
    </svg>
    </button>
  );
}

function Days({ days }) {
  const last = Array.from({ length: 28 }, (_, i) => {
    const d = new Date();
    d.setHours(12);
    d.setDate(d.getDate() - 27 + i);
    return d;
  });
  const on = last.filter((d) => days.includes(dayOf(d))).length;
  return (
    <section className="days">
      <h2>
        {on === 0 ? 'No practice yet in the last 4 weeks' : `Practised on ${on} of the last 28 days`}
      </h2>
      <ol aria-hidden="true">
        {last.map((d) => (
          <li key={+d} className={days.includes(dayOf(d)) ? 'on' : ''}>
            {d.getDate()}
          </li>
        ))}
      </ol>
    </section>
  );
}

const printOut = (what) => {
  document.body.dataset.print = what;
  window.print();
};
function saveBackup(child) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([backupOf(child)], { type: 'application/json' }));
  a.download = `lexi-${child.name}-${dayOf()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function Gate({ onPass, onBack }) {
  const [[a, b]] = useState(() => [6 + Math.floor(Math.random() * 4), 6 + Math.floor(Math.random() * 4)]);
  const [answer, setAnswer] = useState('');
  const [wrong, setWrong] = useState(false);
  return (
    <main className="paper gate">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (Number(answer) === a * b) onPass();
          else setWrong(true);
        }}
      >
        <h1>For grown-ups</h1>
        <label>
          What is {a} times {b}?
          <input inputMode="numeric" value={answer} onChange={(e) => setAnswer(e.target.value)} autoFocus />
        </label>
        {wrong && <p role="alert">That isn’t {a} times {b}. Check it and try again.</p>}
        <div className="row">
          <button className="go">Open</button>
          <button type="button" className="quiet" onClick={onBack}>
            Back
          </button>
        </div>
      </form>
    </main>
  );
}

/** Printed only: trace, copy, then a clear line to write on alone. */
function Worksheet({ child, items }) {
  return (
    <section className="worksheet" aria-hidden="true">
      <h1>{child.name}’s writing page</h1>
      {items.map((item) => {
        const { strokes, width } = layout(item);
        return (
          <svg key={item} viewBox="0 -12 900 162">
            {[0, 40, 100].map((y) => (
              <line key={y} x1="0" x2="900" y1={y} y2={y} stroke="#444" strokeWidth={y === 100 ? 2.4 : 1} strokeDasharray={y === 40 ? '8 7' : undefined} />
            ))}
            {[0, 1, 2, 3].map((k) => (
              <g key={k} transform={`translate(${20 + k * (width + 50)} 0)`}>
                <Strokes strokes={strokes} stroke={k ? '#999' : '#000'} strokeWidth={k ? 4 : 6} strokeDasharray={k ? '0.1 9' : undefined} />
                {strokes.map((s, i) => (
                  <circle key={i} cx={s[0][0]} cy={s[0][1]} r="6" fill="#000" />
                ))}
              </g>
            ))}
          </svg>
        );
      })}
      <p>Trace the dotted ones from the black dot. Then fill the line on your own.</p>
    </section>
  );
}

export default function Grownups({ child, onBack }) {
  const { sound } = useStore();
  const [open, setOpen] = useState(false);
  const [word, setWord] = useState('');
  const [sure, setSure] = useState(false);
  const [restored, setRestored] = useState('');
  const shell = SHELLS[child.shell];
  const pickFocus = (l) => updateChild(child.id, { focus: child.focus.includes(l) ? child.focus.filter((x) => x !== l) : [...child.focus, l].slice(-5) });
  if (!open) return <Gate onPass={() => setOpen(true)} onBack={onBack} />;

  const rows = Object.entries(child.items)
    .map(([item, entry]) => ({ item, entry, tricky: isTricky(entry), ...summary(entry) }))
    .sort((a, b) => b.tricky - a.tricky || a.good / (a.total || 1) - b.good / (b.total || 1));
  const tricky = rows.filter((r) => r.tricky);
  const sheet = [...new Set([...child.focus, ...rows.filter((r) => SETS.small.includes(r.item) || SETS.capital.includes(r.item)).map((r) => r.item), ...TEACHING_ORDER])].slice(0, 5);
  const addWord = (e) => {
    e.preventDefault();
    const w = word.trim();
    if (canWrite(w)) updateChild(child.id, { words: [...new Set([w, ...child.words])] });
    setWord('');
  };

  return (
    <>
      <main className="paper">
        <header className="paper-top">
          <h1>{child.name}’s writing</h1>
          <button className="quiet no-print" onClick={onBack}>
            Back to the letters
          </button>
        </header>

        {child.example && <p className="note">This is an example child. The writing and dates are made up to show what a few weeks of practice looks like.</p>}

        <section className="lead">
          <h2>{rows.length === 0 ? 'Nothing written yet' : tricky.length ? `Work on ${tricky.slice(0, 3).map((r) => r.item).join(', ')} next` : 'Nothing is causing trouble right now'}</h2>
          <p>
            {rows.length === 0
              ? `Do one walk with ${child.name}. It takes about five minutes, and what Lexi notices will show up here.`
              : tricky.length
                ? 'Lexi has already put these in the next walk. A few on paper help too.'
                : 'Keep to one short walk a day. Lexi brings back older letters so they stay fresh.'}
          </p>
          <div className="row no-print">
            <button className="go" onClick={() => printOut('sheet')}>
              Print a writing page
            </button>
            {rows.length > 0 && (
              <button className="second" onClick={() => printOut('report')}>
                Print this report
              </button>
            )}
          </div>
        </section>

        <Days days={child.days} />

        <section className="settings no-print">
          <h2>Letters for the next walk</h2>
          <p>{child.focus.length ? `Every walk starts with ${child.focus.join(', ')} until you change it.` : 'Lexi chooses. To match what school or a therapist is teaching, pick up to 5.'}</p>
          <div className="pick" role="group" aria-label="Letters for the next walk">
            {SETS.small.map((l) => (
              <button key={l} aria-pressed={child.focus.includes(l)} onClick={() => pickFocus(l)}>
                {l}
              </button>
            ))}
          </div>
          {child.focus.length > 0 && (
            <button className="quiet" onClick={() => updateChild(child.id, { focus: [] })}>
              Let Lexi choose
            </button>
          )}
        </section>

        {rows.length > 0 && (
          <>
          <h2>Letter by letter</h2>
          <p className="no-print">Tap any writing to watch how it was made.</p>
          <table>
            <thead>
              <tr>
                <th scope="col">Letter</th>
                <th scope="col">First try</th>
                <th scope="col">Latest good one</th>
                <th scope="col">Furthest step</th>
                <th scope="col">Right without tracing</th>
                <th scope="col">What Lexi noticed</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ item, entry, total, good, note }) => (
                <tr key={item}>
                  <th scope="row">{item}</th>
                  <td>{entry.first ? <Ink ink={entry.first} label={`First try at ${item}`} shell={shell} /> : 'None yet'}</td>
                  <td>{entry.ink ? <Ink ink={entry.ink} label={`Latest good ${item}`} shell={shell} /> : 'None yet'}</td>
                  <td>{LEVELS[entry.level]}</td>
                  <td>{total ? `${good} of ${total}` : 'Not tried'}</td>
                  <td>{note || (total ? 'No trouble' : '')}</td>
                </tr>
              ))}
            </tbody>
          </table>
          </>
        )}

        <section className="settings no-print">
          <h2>Settings for {child.name}</h2>
          <label className="check">
            <input type="checkbox" checked={child.lefty} onChange={(e) => updateChild(child.id, { lefty: e.target.checked })} />
            <span>
              Writes with the left hand
              <small>Puts the letter to copy on the right, so the hand doesn’t cover it.</small>
            </span>
          </label>
          <label className="check">
            <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} />
            <span>Read instructions aloud</span>
          </label>
          <label>
            Word list
            <select value={child.lang} onChange={(e) => updateChild(child.id, { lang: e.target.value })}>
              {Object.keys(WORDS).map((l) => (
                <option key={l} value={l}>
                  {LANGS[l]}
                </option>
              ))}
            </select>
          </label>
          <form onSubmit={addWord}>
            <label>
              Add a word, such as this week’s spelling
              <input value={word} onChange={(e) => setWord(e.target.value)} maxLength={10} autoCapitalize="none" autoComplete="off" />
            </label>
            <button className="second" disabled={!canWrite(word)}>
              Add word
            </button>
          </form>
          {child.words.length > 0 && (
            <ul className="words">
              {child.words.map((w) => (
                <li key={w}>
                  {w}
                  <button className="quiet" aria-label={`Remove ${w}`} onClick={() => updateChild(child.id, { words: child.words.filter((x) => x !== w) })}>
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="settings no-print">
          <h2>Privacy</h2>
          <p>Names and writing are kept in this browser on this device. Nothing is uploaded, and clearing the browser’s data erases it, so save a copy now and then. Lexi is for practice. It can’t diagnose dyslexia or dysgraphia.</p>
          <div className="row">
            <button className="quiet" onClick={() => saveBackup(child)}>
              Save a copy
            </button>
            <label className="quiet file">
              Open a saved copy
              <input
                type="file"
                accept="application/json,.json"
                onChange={async (e) => {
                  const [file] = e.target.files;
                  e.target.value = '';
                  if (!file) return;
                  setRestored(restore(await file.text()) ? 'Opened. You’re now looking at the saved copy.' : 'That file isn’t a Lexi copy. Choose the .json file that “Save a copy” made.');
                }}
              />
            </label>
          </div>
          {restored && <p role="status">{restored}</p>}
          {sure ? (
            <div className="row">
              <button
                className="danger"
                onClick={() => {
                  onBack();
                  removeChild(child.id);
                }}
              >
                Delete {child.name}’s writing for good
              </button>
              <button className="quiet" onClick={() => setSure(false)}>
                Keep it
              </button>
            </div>
          ) : (
            <button className="quiet" onClick={() => setSure(true)}>
              Delete {child.name}’s profile
            </button>
          )}
        </section>
      </main>
      <Worksheet child={child} items={sheet} />
    </>
  );
}
