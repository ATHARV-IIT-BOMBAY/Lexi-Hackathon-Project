import Snail from '../Snail.jsx';
import { Clouds, Hills } from '../Land.jsx';
import { SHELLS, chooseChild, useStore } from '../store.js';
import { say } from '../sound.js';
import { useFreshFocus } from '../useSize.js';

/** Who is writing? Every child taps their own snail, so nobody writes in someone else's garden. */
export default function Who({ onDone, onAdd }) {
  const { children } = useStore();
  const heading = useFreshFocus('who');
  return (
    <main className="who-page">
      <Hills />
      <Clouds />
      <h1 ref={heading} tabIndex={-1}>
        Who is writing?
      </h1>
      <ul>
        {children.map((c) => (
          <li key={c.id}>
            <button
              onClick={() => {
                chooseChild(c.id);
                say(`Hello, ${c.name}.`);
                onDone();
              }}
            >
              <svg viewBox="-38 -58 76 62" aria-hidden="true">
                <Snail shell={SHELLS[c.shell]} happy />
              </svg>
              {c.name}
              {c.example && <small>made-up child</small>}
            </button>
          </li>
        ))}
        <li>
          <button className="add" onClick={onAdd}>
            <svg viewBox="-38 -58 76 62" aria-hidden="true">
              <circle cx="0" cy="-26" r="25" fill="none" stroke="var(--ink)" strokeWidth="3" strokeDasharray="5 6" />
              <path d="M0 -37 V-15 M-11 -26 H11" stroke="var(--ink)" strokeWidth="4" strokeLinecap="round" />
            </svg>
            Add a child
          </button>
        </li>
      </ul>
    </main>
  );
}
