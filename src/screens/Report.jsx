import Ink from './Ink.jsx';
import { SETS, nameOf, setOf } from '../letters.js';
import { dayOf, planWalk, standing, summary, trickyOf, waitsFor } from '../plan.js';
import { SHELLS, walkOf } from '../store.js';
import { ago, fullDate, lastDays, shortDate } from '../dates.js';
import { print } from '../print.js';

const STANDING = { steady: 'Steady', known: 'Known', learning: 'Practising', tricky: 'Tricky', new: 'Not started' };
const MEANS = { steady: 'written from memory on 3 days or more', known: 'written from memory on 1 or 2 days', learning: 'traced or copied', tricky: 'half or more of the last tries went wrong', new: 'not practised yet' };
const and = (items) => {
  const list = items.map(nameOf);
  return list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : (list[0] ?? '');
};

function Days({ days }) {
  const last = lastDays(28);
  const on = last.filter((d) => days.includes(dayOf(d))).length;
  return (
    <section className="days">
      <h2>{on === 0 ? 'No practice yet in the last 4 weeks' : `Practised on ${on} of the last 28 days`}</h2>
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

/** Every letter at a glance, with a word for its state so colour is never the only sign. */
function Alphabet({ child }) {
  return (
    <section className="alphabet">
      <h2>Every letter and number</h2>
      {Object.entries({ small: 'Small letters', capital: 'Capitals', number: 'Numbers' }).map(([set, name]) => (
        <ul key={set} aria-label={name}>
          {SETS[set].map((item) => {
            const s = standing(child.items[item]);
            return (
              <li key={item} className={s}>
                <span aria-hidden="true">{item}</span>
                <span className="hidden">
                  {nameOf(item)}: {STANDING[s]}
                </span>
              </li>
            );
          })}
        </ul>
      ))}
      <p className="key">
        {Object.entries(STANDING).map(([s, label]) => (
          <span key={s}>
            <i className={s} aria-hidden="true" /> {label}: {MEANS[s]}
          </span>
        ))}
      </p>
    </section>
  );
}

function Checks({ child, onCheck }) {
  const { checks } = child;
  const shown = checks.length > 1 ? [checks[0], checks.at(-1)] : checks;
  return (
    <section className="checks">
      <h2>{checks.length > 1 ? 'The alphabet from memory, then and now' : 'What does ' + child.name + ' already know?'}</h2>
      <p className={checks.length ? 'no-print' : undefined}>
        {checks.length ? 'Do it again every few weeks. Lexi keeps the first and the latest side by side.' : 'Lexi asks for each letter with nothing to copy and no comments. It takes about five minutes, can be stopped at any time, and tells Lexi where to begin.'}
      </p>
      {checks.length > 0 && <p>Green frame: right. Yellow frame: not yet. Only a letter: left out.</p>}
      <div className="then-now">
        {shown.map((c) => (
          <figure key={c.at}>
            <figcaption>
              <strong>{fullDate(c.at)}</strong>: {c.right.length} right, {Object.keys(c.ink).length - c.right.length} not yet, {26 - Object.keys(c.ink).length} left out
            </figcaption>
            <ul>
              {SETS.small.map((l) => (
                <li key={l} className={c.right.includes(l) ? 'right' : c.ink[l] ? 'not-yet' : 'blank'}>
                  {c.ink[l] ? <Ink ink={c.ink[l]} label={`${l} on ${shortDate(c.at)}, ${c.right.includes(l) ? 'right' : 'not yet right'}`} shell={SHELLS[child.shell]} /> : <span aria-label={`${l} left out`}>{l}</span>}
                </li>
              ))}
            </ul>
          </figure>
        ))}
      </div>
      <button className="second no-print" onClick={onCheck}>
        {checks.length ? 'Do the check again' : 'Start the check'}
      </button>
    </section>
  );
}

export default function Report({ child, onCheck }) {
  const shell = SHELLS[child.shell];
  const rows = Object.entries(child.items)
    .filter(([item]) => setOf(item) !== 'shape')
    .map(([item, entry]) => ({ item, entry, ...summary(entry) }));
  const order = ['tricky', 'learning', 'known', 'steady', 'new'];
  rows.sort((a, b) => order.indexOf(a.standing) - order.indexOf(b.standing) || (b.entry.tries.at(-1)?.at ?? 0) - (a.entry.tries.at(-1)?.at ?? 0));
  const tricky = trickyOf(child);
  const walk = walkOf(child);
  const coming = walk.left.length ? walk.left : planWalk(child);
  const there = tricky.filter((i) => coming.includes(i));
  const waiting = tricky.filter((i) => waitsFor(child, i));
  const elsewhere = tricky.filter((i) => !there.includes(i) && !waiting.includes(i));
  const now = tricky.filter((i) => !waiting.includes(i));
  const first = child.days.toSorted ? child.days.toSorted()[0] : [...child.days].sort()[0];

  return (
    <>
      <p className="print-only">
        {child.name}. Printed {fullDate()}. {first && `Practised since ${fullDate(new Date(`${first}T12:00`))}, on ${child.days.length} ${child.days.length === 1 ? 'day' : 'days'}.`} {child.lefty && 'Writes with the left hand. '}This is a practice record from a tablet, not an assessment.
      </p>
      <section className="lead">
        <h2>{!rows.length ? 'Nothing written yet' : now.length ? `Work on ${and(now.slice(0, 3))} next` : 'No letter stands out'}</h2>
        {!rows.length && <p>Do one walk with {child.name}. It takes about five minutes, and what Lexi notices will show up here.</p>}
        {rows.length > 0 && !tricky.length && <p>Three or four short walks a week are enough. Lexi brings older letters back so they stay fresh.</p>}
        {there.length > 0 && <p>Lexi has put {and(there)} in the next walk. A few on paper help too.</p>}
        {waiting.map((i) => (
          <p key={i}>
            {nameOf(i)} waits until {waitsFor(child, i)} goes well. Practising both at once makes them harder to tell apart.
          </p>
        ))}
        {elsewhere.length > 0 && <p>To practise {and(elsewhere)} sooner, choose {elsewhere.length > 1 ? 'them' : 'it'} under Next walk.</p>}
        {tricky.length > 0 && (
          <div className="pairs">
            {tricky.slice(0, 3).map((item) => {
              const e = child.items[item];
              const s = summary(e);
              const latest = [e.miss, e.good].filter(Boolean).sort((a, b) => b.at - a.at)[0];
              return (
                <figure key={item}>
                  <figcaption>
                    <strong lang={setOf(item) === 'word' ? child.lang : undefined}>{nameOf(item)}</strong>
                    <span>
                      {s.note}, {s.noteTimes} tries
                    </span>
                  </figcaption>
                  <div>
                    {e.first && (
                      <span>
                        <Ink ink={e.first.ink} label={`First try at ${item}`} shell={shell} />
                        First try, {shortDate(e.first.at)}
                      </span>
                    )}
                    {latest && (
                      <span>
                        <Ink ink={latest.ink} label={`Latest try at ${item}`} shell={shell} />
                        Latest, {ago(latest.at)}
                      </span>
                    )}
                  </div>
                </figure>
              );
            })}
          </div>
        )}
        {rows.length > 0 && (
          <div className="row no-print">
            <button className="go" onClick={() => print('summary')}>
              Print one page
            </button>
            <button className="second" onClick={() => print('report')}>
              Print every letter
            </button>
          </div>
        )}
      </section>

      <Days days={child.days} />
      <Checks child={child} onCheck={onCheck} />
      {rows.length > 0 && <Alphabet child={child} />}
      {rows.length > 0 && (
        <section className="every">
          <h2>One by one</h2>
          <p className="no-print">Tap any writing to watch how it was made.</p>
          <table>
            <thead>
              <tr>
                <th scope="col">Letter</th>
                <th scope="col">First try</th>
                <th scope="col">Latest good one</th>
                <th scope="col">Right, without tracing</th>
                <th scope="col">What Lexi noticed</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ item, entry, standing: s, first: then, last, note, noteTimes }) => (
                <tr key={item} className={setOf(item)}>
                  <th scope="row">
                    <span aria-hidden="true">{item}</span>
                    <span className="hidden" lang={setOf(item) === 'word' ? child.lang : undefined}>
                      {nameOf(item)}
                    </span>
                    <small className={s}>{STANDING[s]}</small>
                  </th>
                  <td>
                    {entry.first ? (
                      <>
                        <Ink ink={entry.first.ink} label={`First try at ${item}`} shell={shell} />
                        <small>{shortDate(entry.first.at)}</small>
                      </>
                    ) : (
                      'None yet'
                    )}
                  </td>
                  <td>
                    {entry.good ? (
                      <>
                        <Ink ink={entry.good.ink} label={`Latest good ${item}`} shell={shell} />
                        <small>{shortDate(entry.good.at)}</small>
                      </>
                    ) : (
                      'None yet'
                    )}
                  </td>
                  <td>
                    {!last.of ? (
                      'Only traced so far'
                    ) : (
                      <>
                        {then && (
                          <>
                            {then.right} of {then.of} at first
                            <br />
                          </>
                        )}
                        {last.right} of the last {last.of}
                      </>
                    )}
                  </td>
                  <td>{note ? `${note[0].toUpperCase()}${note.slice(1)}, ${noteTimes}` : last.of ? 'Nothing to mention' : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
      <section className="notes print-only">
        <h2>Notes</h2>
      </section>
    </>
  );
}
