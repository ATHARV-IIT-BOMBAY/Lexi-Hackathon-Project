import { useState } from 'react';
import Paper from './Paper.jsx';
import Report from './Report.jsx';
import { About, KeepSafe, NextWalk, Settings } from './Settings.jsx';
import Snail from '../Snail.jsx';
import { Back } from '../Icons.jsx';
import { SETS, setOf } from '../letters.js';
import { dayOf, planWalk, standing, trickyOf } from '../plan.js';
import { SHELLS, chooseChild, useStore, walkOf } from '../store.js';
import { ago, lastDays } from '../dates.js';
import { useFreshFocus } from '../useSize.js';

function Gate({ onPass, onBack }) {
  const [[a, b]] = useState(() => [13 + Math.floor(Math.random() * 6), 6 + Math.floor(Math.random() * 4)]);
  const [answer, setAnswer] = useState('');
  const [wrong, setWrong] = useState(false);
  return (
    <main className="paper gate">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (Number(answer) === a + b) onPass();
          else setWrong(true);
        }}
      >
        <h1>For grown-ups</h1>
        <label>
          What is {a} plus {b}?
          <input
            inputMode="numeric"
            value={answer}
            aria-invalid={wrong}
            aria-describedby="gate-wrong"
            onChange={(e) => {
              setAnswer(e.target.value);
              setWrong(false);
            }}
            autoFocus
          />
        </label>
        <p id="gate-wrong" role="alert">
          {wrong && `That isn’t ${a} plus ${b}. Check it and try again.`}
        </p>
        <div className="row">
          <button className="go">Open</button>
          <button type="button" className="quiet leave" onClick={onBack}>
            <Back />
            Back
          </button>
        </div>
      </form>
    </main>
  );
}

/** Everyone on this tablet in one table, for a teacher or therapist. Closed at first: a parent who looks at one child shouldn't see the others. */
function Everyone({ child, children }) {
  const month = lastDays(28).map(dayOf);
  return (
    <details key={child.id} className="everyone no-print">
      <summary>Everyone on this tablet</summary>
      <table>
        <thead>
          <tr>
            <th scope="col">Name</th>
            <th scope="col">Last practised</th>
            <th scope="col">Days in the last 28</th>
            <th scope="col">Steady letters</th>
            <th scope="col">Work on</th>
          </tr>
        </thead>
        <tbody>
          {children.map((c) => {
            const last = [...c.days].sort().at(-1);
            return (
              <tr key={c.id} className={c.id === child.id ? 'on' : undefined}>
                <th scope="row">
                  <button aria-pressed={c.id === child.id} onClick={() => chooseChild(c.id)}>
                    <svg viewBox="-34 -56 68 60" aria-hidden="true">
                      <Snail shell={SHELLS[c.shell]} />
                    </svg>
                    {c.name}
                  </button>
                </th>
                <td>{last ? ago(`${last}T12:00`) : 'Not yet'}</td>
                <td>{c.days.filter((d) => month.includes(d)).length}</td>
                <td>{SETS.small.filter((l) => standing(c.items[l]) === 'steady').length} of 26</td>
                <td>{trickyOf(c).slice(0, 4).join(', ') || 'Nothing stands out'}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </details>
  );
}

const TABS = { report: 'Progress', walk: 'Next walk', settings: 'Settings', safe: 'Keep it safe', about: 'About' };

export default function Grownups({ child, open, onOpen, onBack, onCheck }) {
  const { children, unsaved } = useStore();
  const [tab, setTab] = useState('report');
  const heading = useFreshFocus(`${open} ${tab} ${child.focus} ${child.words}`);
  if (!open) return <Gate onPass={onOpen} onBack={onBack} />;

  const walk = walkOf(child);
  const coming = (walk.left.length ? walk.left : planWalk(child)).filter((i) => setOf(i) !== 'shape').slice(0, 5); // what fits on one page
  // A gentle nudge once there is something to lose.
  const since = child.copiedAt ? child.days.filter((d) => d > dayOf(child.copiedAt)).length : child.days.length;

  return (
    <>
      <main className="paper">
        <header className="paper-top">
          <h1 ref={heading} tabIndex={-1}>
            {child.name}’s writing
          </h1>
          <button className="quiet no-print leave" onClick={onBack}>
            <Back />
            Back to the letters
          </button>
        </header>
        {child.example && <p className="note">Sam is a made-up child. The writing and dates are invented, to show what a few weeks of practice looks like.</p>}
        {(unsaved || (!child.example && since > 5)) && tab !== 'safe' && (
          <p className="note no-print">
            {unsaved ? 'Lexi can’t save on this tablet right now.' : `${since} days of practice are only on this tablet.`}{' '}
            <button className="link" onClick={() => setTab('safe')}>
              Save a copy
            </button>
          </p>
        )}
        {children.length > 1 && <Everyone child={child} children={children} />}
        <nav className="grown-tabs no-print" aria-label="Pages">
          {Object.entries(TABS).map(([id, label]) => (
            <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </nav>
        {tab === 'report' && <Report child={child} onCheck={onCheck} />}
        {tab === 'walk' && <NextWalk child={child} />}
        {tab === 'settings' && <Settings child={child} />}
        {tab === 'safe' && <KeepSafe child={child} onGone={onBack} />}
        {tab === 'about' && <About />}
      </main>
      <Paper child={child} items={coming} />
    </>
  );
}
