import { useState } from 'react';
import { isHere, readBackup, restore } from '../store.js';

/** Opens a file made with "Save a copy". Asks before it replaces anyone. */
export default function OpenCopy({ className, onDone }) {
  const [found, setFound] = useState(null);
  const [said, setSaid] = useState('');
  const here = found?.filter(isHere) ?? [];
  const finish = (children, replace) => {
    restore(children, replace);
    setFound(null);
    setSaid(`Opened ${children.map((c) => c.name).join(', ')}.`);
    onDone?.();
  };
  return (
    <>
      <label className={`${className} file`}>
        Open a saved copy
        <input
          type="file"
          accept="application/json,.json"
          onChange={async (e) => {
            const [file] = e.target.files;
            e.target.value = '';
            if (!file) return;
            const children = readBackup(await file.text());
            if (!children) return setSaid('That file isn’t a Lexi copy. Choose the .json file that “Save a copy” made.');
            setSaid('');
            if (children.some(isHere)) setFound(children);
            else finish(children, true);
          }}
        />
      </label>
      {found && (
        <span className="ask" role="alertdialog" aria-label="Already on this tablet">
          {here.map((c) => c.name).join(', ')} {here.length > 1 ? 'are' : 'is'} already on this tablet.
          <button type="button" className="second" onClick={() => finish(found, true)}>
            Replace with the copy
          </button>
          <button type="button" className="second" onClick={() => finish(found, false)}>
            Keep both
          </button>
          <button type="button" className="quiet" onClick={() => setFound(null)}>
            Cancel
          </button>
        </span>
      )}
      <span role="status">{said}</span>
    </>
  );
}
