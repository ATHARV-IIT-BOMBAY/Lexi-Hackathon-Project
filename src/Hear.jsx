import { Muted, Speaker } from './Icons.jsx';
import { setSound, useStore } from './store.js';

/** Says it again. When the sound is off, the same button brings it back, so a child who can't read is never left without a voice. */
export default function Hear({ onHear, small }) {
  const { sound } = useStore();
  const name = sound ? 'Hear it' : 'Turn sound on';
  return (
    <button
      className={small ? 'quiet small' : 'quiet'}
      aria-label={name}
      onClick={() => {
        if (!sound) setSound(true);
        onHear();
      }}
    >
      {sound ? <Speaker /> : <Muted />}
      {!small && <span className="wide">{name}</span>}
    </button>
  );
}
