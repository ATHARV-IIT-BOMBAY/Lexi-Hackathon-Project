// October's Lexi, for the page that shows the old one and the new one side by side (src/screens/OldAndNew.jsx).
// lexiService.js and VectorEngine.js are unchanged copies from the last commit before the rebuild, e79cea5.
// This file does what App.jsx did around them: measure the writing, ask for a score, pay the coins.
import { box, layout } from '../letters.js';
import { generateTracingStrokes } from './VectorEngine.js';
import { analyzeTelemetry } from './lexiService.js';

/** The path a child had to follow, in the units of the old page, which was 3000 wide and 3000 high. */
export const greyLetter = (letter) => generateTracingStrokes(letter, 1500, 1500, 700).map((s) => s.points);

/** October's letters, moved onto today's lines, so that one piece of writing suits both. */
export function onTheLines(letter) {
  const [old, now] = [box(greyLetter(letter)), box(layout(letter).strokes)];
  const k = (now.y1 - now.y0) / (old.y1 - old.y0);
  return {
    now: (strokes) => strokes.map((s) => s.map(([x, y]) => [(x - old.x0) * k, now.y0 + (y - old.y0) * k])),
    then: ([x, y]) => ({ x: x / k + old.x0, y: (y - now.y0) / k + old.y0 }),
    width: (old.x1 - old.x0) * k,
  };
}

/** Writing made by a computer, with the times a quick hand needs. */
export function timed(strokes) {
  let time = 0;
  return strokes.map((s) => {
    const step = Math.max(1, Math.floor(s.length / 45));
    time += 150;
    return s.filter((_, i) => i % step === 0 || i === s.length - 1).map(([x, y]) => ({ x, y, time: (time += 8) }));
  });
}

/** What stopDrawing measured. Each stroke is a list of { x, y, time }. */
function measure(letter, strokes) {
  const grey = greyLetter(letter);
  const all = grey.flat();
  const points = strokes.flat();
  const covered = new Set();
  let onTrack = 0;
  for (const p of points) {
    const far = all.map(([x, y]) => Math.hypot(p.x - x, p.y - y));
    far.forEach((d, i) => d < 50 && covered.add(i));
    if (Math.min(...far) <= 120) onTrack++;
  }
  const xs = all.map((p) => p[0]);
  const ys = all.map((p) => p[1]);
  const long = (s) => s.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - s[i][0], p[1] - s[i][1]), 0);
  return {
    strokes,
    accuracyRatio: onTrack / points.length,
    coverageRatio: covered.size / all.length,
    expectedStrokeCount: grey.length,
    expectedStartPoint: grey[0][0],
    expectedStrokes: grey.map((s) => ({ points: s })),
    targetDistance: grey.reduce((n, s) => n + long(s), 0),
    targetBoundingBox: { minX: Math.min(...xs), maxX: Math.max(...xs), minY: Math.min(...ys), maxY: Math.max(...ys) },
  };
}

/** What it said about the writing, and the coins it paid. */
export async function askOctober(letter, strokes) {
  const { score, kidFeedback } = await analyzeTelemetry(measure(letter, strokes), 'letters', letter);
  return { score, words: kidFeedback, coins: score >= 91 ? 15 : score >= 86 ? 10 : score >= 80 ? 5 : 0 };
}
