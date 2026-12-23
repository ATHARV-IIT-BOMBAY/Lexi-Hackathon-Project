// How many wrong letters did the old Lexi pay coins for, and how many does the new one accept?
// Writes every small letter neatly in place of every other one: 650 swaps.
// The old scoring comes from the last commit before the rebuild, so this needs the project's git history.
//
//   node training/old-and-new.mjs
import { execFileSync } from 'node:child_process';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SETS, layout } from '../src/letters.js';
import { judge } from '../src/judge.js';

const BEFORE = 'e79cea563941ad526e24ea74913692157842c1e1';
const dir = mkdtempSync(join(tmpdir(), 'lexi-old-'));
writeFileSync(join(dir, 'package.json'), '{"type":"module"}');
const old = (path) => {
  const file = join(dir, path.split('/').pop());
  writeFileSync(file, execFileSync('git', ['show', `${BEFORE}:${path}`]));
  return import(file);
};
const { generateTracingStrokes } = await old('src/utils/VectorEngine.js');
const { analyzeTelemetry } = await old('src/services/lexiService.js');

const shape = (letter) => generateTracingStrokes(letter, 1500, 1500, 700).map((s) => s.points);
/** What the old writing screen measured (stopDrawing in the old App.jsx), for ink drawn right over the grey letter. */
function measure(asked, ink) {
  const wanted = shape(asked);
  const all = wanted.flat();
  let time = 0;
  const strokes = ink.map((s) => {
    const step = Math.max(1, Math.floor(s.length / 45));
    time += 150;
    return s.filter((_, i) => i % step === 0 || i === s.length - 1).map(([x, y]) => ({ x, y, time: (time += 8) }));
  });
  let on = 0;
  let points = 0;
  const covered = new Set();
  for (const p of strokes.flat()) {
    const far = all.map(([x, y]) => Math.hypot(p.x - x, p.y - y));
    far.forEach((d, i) => d < 50 && covered.add(i));
    if (Math.min(...far) <= 120) on++;
    points++;
  }
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const long = (s) => s.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - s[i][0], p[1] - s[i][1]), 0);
  return {
    strokes,
    accuracyRatio: on / points,
    coverageRatio: covered.size / all.length,
    expectedStrokeCount: wanted.length,
    expectedStartPoint: wanted[0][0],
    expectedStrokes: wanted.map((s) => ({ points: s })),
    targetDistance: wanted.reduce((n, s) => n + long(s), 0),
    targetBoundingBox: { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) },
  };
}

const swaps = SETS.small.flatMap((asked) => SETS.small.filter((wrote) => wrote !== asked).map((wrote) => [asked, wrote]));
// The old scoring waits a second and a half before it answers, so ask everything at once.
const scores = await Promise.all(swaps.map(async ([asked, wrote]) => (await analyzeTelemetry(measure(asked, shape(wrote)), 'letters', asked)).score));
const of = (asked, wrote) => scores[swaps.findIndex(([a, w]) => a === asked && w === wrote)];
const accepted = swaps.filter(([asked, wrote]) => judge(asked, layout(wrote).strokes).ok);
const named = swaps.filter(([asked, wrote]) => judge(asked, layout(wrote).strokes).saw === wrote);

console.log(`${swaps.length} wrong letters, each written neatly in that version's own style.`);
console.log(`Old Lexi: ${scores.filter((s) => s >= 80).length} scored 80 or more, which paid coins. A d for b scored ${of('b', 'd')}, a p for b ${of('b', 'p')}.`);
console.log(`New Lexi: ${accepted.length} accepted${accepted.length ? ` (${accepted.map((s) => s.reverse().join(' for ')).join(', ')})` : ''}, ${named.length} named rightly.`);
