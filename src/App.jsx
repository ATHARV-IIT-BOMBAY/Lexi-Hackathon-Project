import { Suspense, lazy, useEffect, useState } from 'react';
import { flushSync } from 'react-dom';
import { planListen } from './plan.js';
import { addChild, addExample, beginWalk, getState, useStore, walked } from './store.js';
import { canSay } from './sound.js';
import { wantsStill } from './useSize.js';
import Check from './screens/Check.jsx';
import Done from './screens/Done.jsx';
import Draw from './screens/Draw.jsx';
import Garden from './screens/Garden.jsx';
import Grownups from './screens/Grownups.jsx';
import Home from './screens/Home.jsx';
import Hunt from './screens/Hunt.jsx';
import Practice from './screens/Practice.jsx';
import Welcome from './screens/Welcome.jsx';
import Who from './screens/Who.jsx';

// Only visitors open this page, so a child's tablet doesn't fetch October's Lexi. A link that ends in #old-and-new opens it straight away.
const NotHere = ({ onBack }) => (
  <main className="paper">
    <h1>This page needs the internet</h1>
    <button className="go leave" onClick={onBack}>
      To the app
    </button>
  </main>
);
const OldAndNew = lazy(() => import('./screens/OldAndNew.jsx').catch(() => ({ default: NotHere })));

/** The land is the same on every screen, so one fades into the next instead of jumping. */
function gently(change) {
  if (!document.startViewTransition || wantsStill()) change();
  else document.startViewTransition(() => flushSync(change)).ready.catch(() => {}); // Skipped when the tab is hidden or the child is quicker.
}

/** Zoomed in on a page for grown-ups? The next page opens at its normal size, where the browser lets a page do that. */
function unzoom() {
  if ((window.visualViewport?.scale ?? 1) < 1.02) return;
  const meta = document.querySelector('meta[name=viewport]');
  const before = meta.content;
  meta.content = `${before}, maximum-scale=1`;
  setTimeout(() => (meta.content = before), 300);
}

export default function App() {
  const { children, activeId } = useStore();
  // When several children share the tablet, ask who is writing before anything else.
  const [at, setAt] = useState(() => ({ screen: location.hash === '#old-and-new' ? 'old and new' : children.length > 1 ? 'who' : 'home' }));
  const [tab, setTab] = useState('small');
  const [grownup, setGrownup] = useState(false);
  const child = children.find((c) => c.id === activeId);

  // `more` may be a function that changes something first. It runs in the same moment, so no other page flashes by.
  const go = (screen, more = {}) => {
    if (screen !== 'home' && !history.state?.lexi) history.pushState({ lexi: true }, '');
    gently(() => {
      setGrownup((open) => open && screen === 'grownups');
      setAt({ screen, ...(typeof more === 'function' ? more() : more) });
      window.scrollTo(0, 0);
      unzoom();
    });
  };
  // The tablet's own Back button does what Stop or Back on the page does. Only on the first page does it leave Lexi.
  useEffect(() => {
    const back = () => {
      const leave = document.querySelector('.leave');
      if (leave) leave.click();
      else history.back();
    };
    window.addEventListener('popstate', back);
    return () => window.removeEventListener('popstate', back);
  }, []);
  const home = () => go('home');
  const walk = (again) => go('practice', () => ({ items: beginWalk(getState().activeId, again), walk: true }));
  const welcome = (child) =>
    go('practice', () => {
      addChild(child);
      return { items: beginWalk(getState().activeId), walk: true };
    });

  if (at.screen === 'old and new') {
    const back = () => {
      history.replaceState(history.state, '', location.pathname); // so that a reload doesn't bring this page back
      go('home', () => void (children.length || addExample()));
    };
    return (
      <Suspense fallback={<main className="paper" />}>
        <OldAndNew onBack={back} />
      </Suspense>
    );
  }
  // A new child goes straight into the first letter.
  if (!child || at.screen === 'add') return <Welcome onDone={welcome} onExample={() => go('home', () => void addExample())} onVisit={home} onCancel={child ? home : undefined} />;
  switch (at.screen) {
    case 'who':
      return <Who onDone={home} onAdd={() => go('add')} />;
    case 'practice':
      return (
        <Practice
          key={child.id}
          child={child}
          items={at.items}
          mode={at.mode}
          onItem={at.walk ? (item) => walked(child.id, item) : undefined}
          onLeave={home}
          onFinish={(today) => go('done', { today })}
        />
      );
    case 'done':
      return <Done child={child} today={at.today} checked={at.checked} onHome={home} onNextChild={children.length > 1 ? () => go('who') : undefined} onGarden={() => go('garden', { fresh: at.today.filter((t) => t.gift === 1).map((t) => t.item) })} />;
    case 'garden':
      return <Garden child={child} fresh={at.fresh} onBack={home} onDraw={() => go('draw')} onPractise={(l) => go('practice', { items: [l] })} />;
    case 'draw':
      return <Draw child={child} onDone={() => go('garden')} />;
    case 'hunt':
      return <Hunt child={child} onBack={home} />;
    case 'check':
      return (
        <Check
          child={child}
          onDone={(today) => (today.length ? go('done', { checked: true, today }) : home())}
        />
      );
    case 'grownups':
      return <Grownups child={child} open={grownup} onOpen={() => setGrownup(true)} onBack={home} onCheck={() => go('check')} />;
    default:
      return (
        <Home
          child={child}
          tab={tab}
          onTab={setTab}
          onWalk={walk}
          onPick={(item) => go('practice', { items: [item] })}
          onListen={() => go('practice', { items: planListen(child, canSay(child.lang)), mode: 'listen' })}
          onHunt={() => go('hunt')}
          onGarden={() => go('garden')}
          onGrownups={() => go('grownups')}
          onWho={() => go(children.length > 1 ? 'who' : 'add')}
          onCompare={() => go('old and new')}
        />
      );
  }
}
