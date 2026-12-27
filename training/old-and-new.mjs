// How many wrong letters did the old Lexi pay coins for, and how many does the new one accept?
// Writes every small letter neatly in place of every other one: 650 swaps. src/october/ holds the old scoring, unchanged.
//
//   node training/old-and-new.mjs            the 650 swaps
//   node training/old-and-new.mjs people     October's scoring on real letters by 20 people. training/check.mjs asks the new one.
import { SETS, box, layout } from '../src/letters.js';
import { judge } from '../src/judge.js';
import { askOctober, greyLetter, timed } from '../src/october/ask.js';
import { readUji } from './uji.mjs';

const percent = (n, of) => `${((100 * n) / of).toFixed(1)}%`;
// The old scoring waits a second and a half before it answers, so ask everything at once.
const askAll = (tries) => Promise.all(tries.map(async ({ asked, wrote, strokes }) => ({ asked, wrote, ...(await askOctober(asked, timed(strokes))) })));

if (process.argv[2] === 'people') {
  /** A real letter, as high as the old page's own one and right over the grey letter. */
  const placed = (strokes, letter) => {
    const mine = box(strokes);
    const grey = box(greyLetter(letter));
    const k = (grey.y1 - grey.y0) / Math.max(mine.y1 - mine.y0, 1);
    return strokes.map((s) => s.map(([x, y]) => [1500 + (x - (mine.x0 + mine.x1) / 2) * k, grey.y0 + (y - mine.y0) * k]));
  };
  const letters = (await readUji()).filter((s) => s.writer.startsWith('tst') && SETS.small.includes(s.letter));
  const all = await askAll(letters.flatMap((s) => SETS.small.map((asked) => ({ asked, wrote: s.letter, strokes: placed(s.strokes, s.letter) }))));
  const right = all.filter((t) => t.asked === t.wrote);
  const wrong = all.filter((t) => t.asked !== t.wrote);
  const paid = (list) => list.filter((t) => t.coins).length;
  console.log(`Old Lexi, ${letters.length} small letters by 20 people: coins for ${percent(paid(right), right.length)} of the right ones and ${percent(paid(wrong), wrong.length)} of the wrong ones.`);
  for (const [asked, wrote] of ['bd', 'db', 'pq', 'qp', 'bb', 'dd', 'pp', 'qq']) {
    const these = all.filter((t) => t.asked === asked && t.wrote === wrote);
    console.log(`  asked for ${asked}, got ${wrote}: coins for ${paid(these)} of ${these.length}`);
  }
} else {
  const swaps = SETS.small.flatMap((asked) => SETS.small.filter((wrote) => wrote !== asked).map((wrote) => ({ asked, wrote, strokes: greyLetter(wrote) })));
  const old = await askAll(swaps);
  const of = (asked, wrote) => old.find((t) => t.asked === asked && t.wrote === wrote).score;
  const now = swaps.map(({ asked, wrote }) => ({ asked, wrote, ...judge(asked, layout(wrote).strokes) }));
  const accepted = now.filter((t) => t.ok);

  console.log(`${swaps.length} wrong letters, each written neatly in that version's own style.`);
  console.log(`Old Lexi: ${old.filter((t) => t.coins).length} scored 80 or more, which paid coins. A d for b scored ${of('b', 'd')}, a p for b ${of('b', 'p')}.`);
  console.log(`New Lexi: ${accepted.length} accepted${accepted.length ? ` (${accepted.map((t) => `${t.wrote} for ${t.asked}`).join(', ')})` : ''}, ${now.filter((t) => t.saw === t.wrote).length} named rightly.`);
}
