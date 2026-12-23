// How fair and how strict is a recogniser on real people? node training/check.mjs [weights file]
// Asks about every letter and number written by the 20 people kept back from training, exactly as the app would.
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { SETS } from '../src/letters.js';
import { look, use } from '../src/recogniser.js';
import { fits } from '../src/judge.js';
import { readUji } from './uji.mjs';

if (process.argv[2]) use((await import(pathToFileURL(path.resolve(process.argv[2])))).default);
const samples = (await readUji()).filter((s) => s.writer.startsWith('tst'));
for (const set of ['small', 'capital', 'number']) {
  let [right, passed, others, slipped] = [0, 0, 0, 0];
  for (const s of samples.filter((x) => SETS[set].includes(x.letter))) {
    const score = look(s.strokes);
    for (const item of SETS[set]) {
      const ok = fits(score, item);
      if (item === s.letter) (right++, (passed += ok));
      else (others++, (slipped += ok));
    }
  }
  console.log(`${set.padEnd(8)} right ones accepted ${((100 * passed) / right).toFixed(1)}% of ${right}, wrong ones accepted ${((100 * slipped) / others).toFixed(2)}% of ${others}`);
}
