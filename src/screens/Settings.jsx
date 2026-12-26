import { useEffect, useRef, useState } from 'react';
import { Strokes } from '../Land.jsx';
import OpenCopy from './OpenCopy.jsx';
import { SETS, STYLES, box, canWrite, cueFor, setOf, strokesOf } from '../letters.js';
import { WORDS, dayOf, planWalk, trickyOf } from '../plan.js';
import { MAX_WORD, backupOf, removeChild, setFocus, setSound, updateChild, useStore, walkOf } from '../store.js';
import { canSay } from '../sound.js';
import { ago } from '../dates.js';
import { inSafariTab } from '../install.js';
import { print } from '../print.js';
import { useFreshFocus } from '../useSize.js';

const LANGS = { en: 'English', es: 'Spanish', fr: 'French', de: 'German', it: 'Italian' };

/** What comes next: Lexi's choice, or a grown-up's. */
export function NextWalk({ child }) {
  const [tab, setTab] = useState('small');
  const [word, setWord] = useState('');
  const field = useRef(null);
  const { focus } = child;
  const toggle = (l) => setFocus(child.id, focus.includes(l) ? focus.filter((x) => x !== l) : [...focus, l]);
  const walk = walkOf(child);
  const coming = walk.left.length ? walk.left : planWalk(child);
  // Also what was chosen before or keeps going wrong, so it can be put on the walk or taken off again.
  const words = [...new Set([child.name, ...child.words, ...focus, ...trickyOf(child)])].filter((w) => setOf(w) === 'word' && canWrite(w));
  const list = tab === 'word' ? words : SETS[tab];
  const clean = word.trim();
  const problem = clean && (clean.length > MAX_WORD ? `Up to ${MAX_WORD} letters.` : !canWrite(clean) ? 'Lexi can’t draw one of these letters yet.' : '');
  return (
    <>
      <section className="settings">
        <h2>The next walk</h2>
        <p className="coming">
          {coming.map((i) => (
            <span key={i} lang={setOf(i) === 'word' ? child.lang : undefined}>
              {i}
            </span>
          ))}
        </p>
        <p>
          {focus.length ? `Every walk begins with ${focus.join(', ')} until you change it.` : 'Lexi chooses: one the child knows, what keeps going wrong, the next new letters, then words made of letters already copied.'} To match what school or a therapist is teaching, pick up to 5.
        </p>
        <div className="subtabs" role="group" aria-label="What to choose from">
          {Object.entries({ small: 'abc', capital: 'ABC', number: '123', word: 'Name and words' }).map(([id, label]) => (
            <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
              {label}
            </button>
          ))}
        </div>
        <div className={`pick ${tab}`} role="group" aria-label="For the next walk">
          {list.map((l) => (
            <button key={l} aria-pressed={focus.includes(l)} lang={tab === 'word' ? child.lang : undefined} onClick={() => toggle(l)}>
              {l}
            </button>
          ))}
        </div>
        <div className="row">
          {focus.length > 0 && (
            <button className="second" onClick={() => setFocus(child.id, [])}>
              Let Lexi choose
            </button>
          )}
          <button className="second" onClick={() => print('sheet')}>
            Print a writing page
          </button>
        </div>
      </section>
      <section className="settings">
        <h2>Spelling words</h2>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!clean || problem) return;
            updateChild(child.id, { words: [...new Set([clean, ...child.words])] });
            setWord('');
            field.current.focus();
          }}
        >
          <label>
            Add a word, such as this week’s spelling
            <input ref={field} value={word} onChange={(e) => setWord(e.target.value)} autoCapitalize="none" autoComplete="off" autoCorrect="off" lang={child.lang} aria-describedby="word-problem" />
          </label>
          <button className="second" disabled={!clean || Boolean(problem)}>
            Add word
          </button>
        </form>
        <p id="word-problem" role="status">
          {problem}
        </p>
        {child.words.length > 0 && (
          <ul className="words">
            {child.words.map((w) => (
              <li key={w}>
                <span lang={child.lang}>{w}</span>
                <button className="quiet" aria-label={`Remove ${w}`} onClick={() => updateChild(child.id, { words: child.words.filter((x) => x !== w), focus: focus.filter((x) => x !== w) })}>
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
        <label>
          Lexi’s own word list
          <select value={child.lang} onChange={(e) => updateChild(child.id, { lang: e.target.value })}>
            {Object.keys(WORDS).map((l) => (
              <option key={l} value={l}>
                {LANGS[l]}
              </option>
            ))}
          </select>
        </label>
        {!canSay(child.lang) && <p>This tablet has no {LANGS[child.lang]} voice that works without the internet, so Lexi shows the word first and then hides it.</p>}
      </section>
    </>
  );
}

const Shape = ({ item, form, on, label, onPick }) => {
  const strokes = strokesOf(item, form);
  const b = box(strokes);
  return (
    <button aria-pressed={on} aria-label={label} onClick={onPick}>
      <svg viewBox={`${(b.x0 + b.x1) / 2 - 62} -14 124 168`} aria-hidden="true">
        <path d="M-60 100 H200" stroke="var(--leaf)" strokeWidth="3" />
        <Strokes strokes={strokes} stroke="currentColor" strokeWidth="8" />
      </svg>
    </button>
  );
};
const CARE = {
  gentle: ['Gentle', 'Any letter you can read counts. No tips about size or where to start. Good for a very shaky hand, or a child who is easily upset.'],
  usual: ['Usual', 'Any letter you can read counts. Lexi gives a tip about where to start, size and the lines.'],
  careful: ['Careful', 'The letter must also start in the right place, go the right way, and sit on the lines.'],
};

export function Settings({ child }) {
  const { sound } = useStore();
  const set = (patch) => updateChild(child.id, patch);
  const choose = (l, n) => set({ forms: { ...child.forms, [l]: n || undefined } });
  return (
    <>
      <section className="settings">
        <h2>How {child.name} writes</h2>
        <fieldset className="choice">
          <legend>Hand</legend>
          {[true, false].map((left) => (
            <label key={String(left)}>
              <input type="radio" name="lefty" checked={child.lefty === left} onChange={() => set({ lefty: left })} />
              {left ? 'Left' : 'Right'}
            </label>
          ))}
          <small>For the left hand, the letter to copy stands on the right, so the hand doesn’t cover it.</small>
        </fieldset>
        <fieldset className="choice tall">
          <legend>How careful should Lexi be?</legend>
          {Object.entries(CARE).map(([id, [label, more]]) => (
            <label key={id}>
              <input type="radio" name="care" checked={child.care === id} onChange={() => set({ care: id })} />
              <span>
                {label}
                <small>{more}</small>
              </span>
            </label>
          ))}
        </fieldset>
        <fieldset className="choice">
          <legend>Writing lines</legend>
          {['big', 'medium', 'small'].map((l) => (
            <label key={l}>
              <input type="radio" name="lines" checked={child.lines === l} onChange={() => set({ lines: l })} />
              {l[0].toUpperCase() + l.slice(1)}
            </label>
          ))}
          <small>Make them smaller as writing gets steadier. That is closer to paper.</small>
        </fieldset>
        <label className="check">
          <input type="checkbox" checked={child.plain} onChange={(e) => set({ plain: e.target.checked })} />
          <span>
            Plain background
            <small>No hills, clouds or stones behind the writing.</small>
          </span>
        </label>
        <label className="check">
          <input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} />
          <span>Read everything aloud</span>
        </label>
      </section>
      <section className="settings">
        <h2>Letters like at school</h2>
        <p>Schools teach some letters differently. Tap the ones that match. The snail will show those, and Lexi accepts the others too. A line up from the ground before a letter is also fine.</p>
        <div className="styles">
          {Object.keys(STYLES)
            .sort((a, b) => SETS.small.includes(b) - SETS.small.includes(a))
            .map((l) => (
              <div key={l} role="group" aria-label={`How ${l} looks`}>
                {[0, ...STYLES[l].map((_, i) => i + 1)].map((n) => (
                  <Shape key={n} item={l} form={{ [l]: n }} on={(child.forms[l] ?? 0) === n} label={`${l}: ${cueFor(l, { [l]: n })}`} onPick={() => choose(l, n)} />
                ))}
              </div>
            ))}
          <div role="group" aria-label="How letters end">
            {[false, true].map((flick) => (
              <Shape key={String(flick)} item="n" form={{ flick }} on={Boolean(child.forms.flick) === flick} label={flick ? 'letters end with a flick' : 'letters end straight'} onPick={() => set({ forms: { ...child.forms, flick: flick || undefined } })} />
            ))}
          </div>
        </div>
        <p>Lexi has unjoined letters only, no joined writing.</p>
      </section>
    </>
  );
}

async function saveCopy(children) {
  const name = children.length > 1 ? 'everyone' : children[0].name;
  const file = new File([backupOf(children)], `lexi-${name}-${dayOf()}.json`, { type: 'application/json' });
  // An app on the iPad's Home Screen can't download files, but it can hand them to Files or AirDrop.
  if (navigator.standalone && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
    } catch {
      return; // Changed their mind.
    }
  } else {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  }
  const copiedAt = Date.now();
  children.forEach((c) => updateChild(c.id, { copiedAt }));
  return file.name;
}

export function KeepSafe({ child, onGone }) {
  const { children, unsaved } = useStore();
  const [sure, setSure] = useState(false);
  const [made, setMade] = useState('');
  const erase = useFreshFocus(sure);
  // A double tap must never erase a child, so the red button comes second and wakes up after a second.
  const [awake, setAwake] = useState(false);
  useEffect(() => {
    if (!sure) return;
    const t = setTimeout(() => setAwake(true), 1000);
    return () => {
      clearTimeout(t);
      setAwake(false);
    };
  }, [sure]);
  const save = async (list) => {
    const name = await saveCopy(list);
    if (name) setMade(`Saved ${name}. Look in Downloads or Files.`);
  };
  return (
    <>
      <section className="settings">
        <h2>Keep the writing safe</h2>
        {unsaved && <p className="note">Lexi can’t save on this tablet right now. It may be full, or saving may be turned off. Save a copy before you close Lexi. To make room, erase a child whose copy you have, or take drawings out of the gardens.</p>}
        <p>
          Names and writing are kept in this browser on this tablet, and nowhere else. {child.copiedAt ? `Last copy saved: ${ago(child.copiedAt)}.` : 'No copy has been saved yet.'}
        </p>
        {inSafariTab() && (
          <p className="note">
            On an iPad, add Lexi to the Home Screen. In a Safari tab, the iPad can erase everything after a week without a visit. Save a copy first, tap Share, then Add to Home Screen, and open the copy there. The new icon starts empty.
          </p>
        )}
        <div className="row">
          <button className="second" onClick={() => save([child])}>
            Save a copy of {child.name}
          </button>
          {children.length > 1 && (
            <button className="second" onClick={() => save(children)}>
              Save a copy of everyone
            </button>
          )}
          <OpenCopy className="second" />
        </div>
        <p role="status">{made}</p>
        <p>On a shared or guest Chromebook, writing is erased when you sign out. Save a copy to Google Drive first.</p>
      </section>
      <section className="settings">
        <h2 ref={erase} tabIndex={-1}>
          Erase
        </h2>
        {sure ? (
          <div className="row" role="alertdialog" aria-label={`Erase ${child.name}’s writing for good?`}>
            <button className="quiet" autoFocus onClick={() => setSure(false)}>
              Keep it
            </button>
            <button
              className="danger"
              disabled={!awake}
              onClick={() => {
                onGone();
                removeChild(child.id);
              }}
            >
              Erase {child.name}’s writing for good
            </button>
          </div>
        ) : (
          <button className="quiet" onClick={() => setSure(true)}>
            Erase {child.name}
          </button>
        )}
      </section>
    </>
  );
}

export function About() {
  return (
    <div className="about">
      <section>
        <h2>How practice works</h2>
        <p>Lexi is for practice. Nobody has tested whether it improves a child’s handwriting.</p>
        <p>
          Watch a letter with numbered starts, trace it, copy it, then cover it and write it from memory. In a{' '}
          <a href="https://www.washington.edu/news/1998/01/30/in-spite-of-computers-handwriting-instruction-is-important-because-of-carry-over-to-composition/">study of 144 struggling first-graders</a>, numbered arrows plus writing from memory worked best, but those children had trained tutors, not Lexi. Letters that begin with the same movement come together. b comes well after d, and waits while d keeps going wrong.
        </p>
        <p>A letter counts as steady after it is written from memory on three different days. There are no scores, coins, streaks or timers, on purpose.</p>
      </section>
      <section>
        <h2>Before you start</h2>
        <ul>
          <li>Feet on the floor, tablet flat or slightly raised, turned to suit the hand.</li>
          <li>A short stylus is closer to a pencil. A finger is fine too.</li>
          <li>Five to ten minutes, three or four times a week. Stop if the hand hurts.</li>
          <li>End with the same letters on paper. That is what it’s for.</li>
          <li>On an iPad, Guided Access keeps swipes from leaving Lexi. If quick strokes go missing with an Apple Pencil, turn off Scribble in Settings.</li>
        </ul>
      </section>
      <section>
        <h2>What Lexi can’t do</h2>
        <p>Lexi is for practice between lessons. It can’t diagnose dyslexia or dysgraphia, and it doesn’t replace a teacher or an occupational therapist. If writing hurts, or if b and d are still a daily struggle after about age 7, talk to one.</p>
        <p>The letter checker learned from 7,440 letters and numbers written by 60 people. No child has tried it yet, so it will sometimes be wrong. If it is too strict for your child, set it to Gentle.</p>
      </section>
      <section>
        <h2>For schools</h2>
        <p>No accounts, no ads, no analytics. Names, writing and settings are stored in the browser’s local storage on the device and are never sent anywhere. The voice is recorded beforehand; names and your own words are spoken by a voice on the device. Whoever hosts the page can see that a device asked for it, as with any website. To erase a child, use Keep it safe. On shared tablets, use initials instead of names.</p>
      </section>
      <section>
        <h2>Thanks</h2>
        <p>
          Handwriting data: UJI Pen Characters (Version 2) by Prat, Castro, Llorens, Marzal and Vilar, <a href="https://doi.org/10.24432/C5FG8S">CC BY 4.0</a>. Typefaces: Andika by SIL and Grandstander by Tyler Finck, both under the SIL Open Font License.
        </p>
      </section>
    </div>
  );
}
