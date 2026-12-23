import { useState } from 'react';
import { planListen, setSound, useStore } from './store.js';
import Welcome from './screens/Welcome.jsx';
import Home from './screens/Home.jsx';
import Practice from './screens/Practice.jsx';
import Done from './screens/Done.jsx';
import Draw from './screens/Draw.jsx';
import Garden from './screens/Garden.jsx';
import Hunt from './screens/Hunt.jsx';
import Grownups from './screens/Grownups.jsx';

export default function App() {
  const { children, activeId } = useStore();
  const [screen, setScreen] = useState('home');
  const [items, setItems] = useState([]);
  const [listening, setListening] = useState(false);
  const child = children.find((c) => c.id === activeId) ?? children[0];
  const home = () => setScreen('home');
  const practise = (list, listen = false) => {
    setItems(list);
    setListening(listen);
    setScreen('practice');
  };

  if (!child || screen === 'add') return <Welcome onDone={home} onCancel={child ? home : undefined} />;
  if (screen === 'practice') return <Practice child={child} items={items} listen={listening} onLeave={home} onFinish={() => setScreen('done')} />;
  if (screen === 'done') return <Done child={child} items={items} onHome={home} />;
  if (screen === 'garden') return <Garden child={child} onBack={home} onDraw={() => setScreen('draw')} onPractise={(l) => practise([l])} />;
  if (screen === 'draw') return <Draw child={child} onDone={() => setScreen('garden')} />;
  if (screen === 'hunt') return <Hunt child={child} onBack={home} />;
  if (screen === 'grownups') return <Grownups child={child} onBack={home} />;
  return <Home child={child} onWalk={practise} onPick={(item) => practise([item])}
      onListen={() => {
        setSound(true); // this one can't be done in silence
        practise(planListen(child), true);
      }}
      onHunt={() => setScreen('hunt')}
      onGarden={() => setScreen('garden')} onGrownups={() => setScreen('grownups')} onAdd={() => setScreen('add')} />;
}
