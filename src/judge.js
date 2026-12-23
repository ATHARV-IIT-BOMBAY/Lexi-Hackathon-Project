// Looks at how a child wrote something and says the one most useful thing about it.
import { SHAPES, SETS, setOf, layout, resample, box } from './letters.js';

const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length;

// Centre the writing and scale it to 100 units, so size and position don't affect the shape check.
function normalise(strokes, stretch) {
  const b = box(strokes);
  const w = b.x1 - b.x0;
  const h = b.y1 - b.y0;
  const k = 100 / Math.max(w, h, 1);
  const kx = stretch ? 100 / Math.max(w, 1) : k;
  const ky = stretch ? 100 / Math.max(h, 1) : k;
  return strokes.map((s) => s.map(([x, y]) => [(x - (b.x0 + b.x1) / 2) * kx, (y - (b.y0 + b.y1) / 2) * ky]));
}
const cloud = (strokes) => strokes.flatMap((s) => resample(s, 4));
const oneWay = (a, b) => mean(a.map((p) => Math.min(...b.map((q) => dist(p, q)))));
const shapeGap = (a, b) => (oneWay(a, b) + oneWay(b, a)) / 2;

// A scribble covers every part of a letter, so it looks close. It also uses far more ink.
const inkUsed = (strokes) => strokes.reduce((sum, s) => sum + s.slice(1).reduce((t, p, i) => t + dist(p, s[i]), 0), 0);
const scribbled = (mine, want) => inkUsed(mine.map((s) => resample(s, 6))) > inkUsed(want) * 2;

// n points evenly spread along a stroke.
function spread(stroke, n = 20) {
  const pts = resample(stroke, 1);
  return Array.from({ length: n }, (_, i) => pts[Math.round((i * (pts.length - 1)) / (n - 1))]);
}
const pathGap = (a, b) => {
  const pb = spread(b);
  return mean(spread(a).map((p, i) => dist(p, pb[i])));
};

const permutations = (n) =>
  n === 1 ? [[0]] : permutations(n - 1).flatMap((p) => Array.from({ length: n }, (_, i) => [...p.slice(0, i), n - 1, ...p.slice(i)]));

const cache = {};
const template = (item) => (cache[item] ??= normalise(layout(item).strokes));

/**
 * @returns {{ok: boolean, issue: string|null, saw?: string}}
 * issue: wrong | shape | start | direction | order (not there yet), or size | line (fine, but worth a tip)
 */
export function judge(item, rawInk, { lefty = false } = {}) {
  const ink = rawInk.filter((s) => s.length);
  if (!ink.length || ink.flat().length < 2) return { ok: false, issue: 'shape' };

  if (setOf(item) === 'word') {
    const mine = normalise(ink, true);
    const want = normalise(layout(item).strokes, true);
    return scribbled(mine, want) || shapeGap(cloud(mine), cloud(want)) > 7.5 ? { ok: false, issue: 'shape' } : { ok: true, issue: place(item, ink) };
  }

  const mine = normalise(ink);
  const want = template(item);
  if (scribbled(mine, want)) return { ok: false, issue: 'shape' };
  const mineCloud = cloud(mine);
  const gap = shapeGap(mineCloud, cloud(want));

  let rival = { gap: Infinity };
  for (const other of SETS[setOf(item)]) {
    if (other === item) continue;
    const g = shapeGap(mineCloud, cloud(template(other)));
    if (g < rival.gap) rival = { gap: g, saw: other };
  }
  if ((gap > 4 && rival.gap < gap * 0.7 && rival.gap < 9) || (gap > 1.5 && rival.gap < gap * 0.35)) return { ok: false, issue: 'wrong', saw: rival.saw };
  const flipped = shapeGap(mineCloud, cloud(want.map((s) => s.map(([x, y]) => [-x, y]))));
  if (gap > 6 && flipped < gap * 0.6) return { ok: false, issue: 'wrong', saw: 'flipped' };
  if (gap > 10) return { ok: false, issue: 'shape' };

  // How it was made. Extra or joined strokes are allowed, but the first one must begin in the right place.
  if (mine.length === want.length && want.length <= 4) {
    const fit = (i, j) => Math.min(pathGap(mine[i], want[j]), pathGap([...mine[i]].reverse(), want[j]));
    const best = permutations(want.length)
      .map((p) => ({ p, cost: p.reduce((sum, j, i) => sum + fit(i, j), 0) }))
      .sort((a, b) => a.cost - b.cost || a.p.findIndex((v, i) => v !== i) - b.p.findIndex((v, i) => v !== i))[0];
    for (let i = 0; i < mine.length; i++) {
      const w = want[best.p[i]];
      const b = box([w]);
      const flat = b.y1 - b.y0 < 5;
      const dot = b.y1 - b.y0 < 8 && b.x1 - b.x0 < 8;
      if (dot || (flat && lefty)) continue; // left-handers often pull cross-lines the other way
      const closed = dist(w[0], w[w.length - 1]) < 12;
      const back = pathGap([...mine[i]].reverse(), w);
      if (back < pathGap(mine[i], w) * 0.7) return { ok: false, issue: closed ? 'direction' : 'start' };
    }
    if (best.p.some((v, i) => v !== i)) return { ok: false, issue: 'order' };
  }
  if (!(lefty && box([want[0]]).y1 - box([want[0]]).y0 < 5) && dist(mine[0][0], want[0][0]) > 34) return { ok: false, issue: 'start' };

  return { ok: true, issue: place(item, ink) };
}

// Is it the right size and standing on the ground? Raw units, so this only makes sense on the lines.
function place(item, ink) {
  const a = box(ink);
  const b = box(layout(item).strokes);
  const h = (a.y1 - a.y0) / Math.max(b.y1 - b.y0, 1);
  if (b.y1 - b.y0 > 20 && (h < 0.6 || h > 1.5)) return h < 1 ? 'small' : 'big';
  return Math.abs(a.y1 - b.y1) > 22 ? 'line' : null;
}

export function tipFor(item, { issue, saw }) {
  const named = setOf(item) === 'shape' ? 'it' : item;
  switch (issue) {
    case 'wrong':
      return saw === 'flipped' ? `That one is facing the other way. Watch how ${named} goes.` : `That looks like ${SHAPES[saw] && setOf(saw) !== 'shape' ? saw : 'a different shape'}. Watch how ${named} goes.`;
    case 'shape':
      return `Nearly. Watch how ${named} goes, then try again.`;
    case 'start':
      return 'Good shape. This time, start where the snail starts.';
    case 'direction':
      return 'Good shape. This time, go around the same way as the snail.';
    case 'order':
      return 'You made all the parts. Watch which one goes first.';
    case 'small':
      return `You wrote ${named}. Next time, make it bigger.`;
    case 'big':
      return `You wrote ${named}. Next time, make it a bit smaller.`;
    case 'line':
      return `You wrote ${named}. Next time, sit it on the ground line.`;
    default:
      return `You wrote ${named}.`;
  }
}
