// Looks at how a child wrote something and says the one most useful thing about it.
import { SETS, SHAPES, box, layout, lettersOf, nameOf, resample, setOf, strokesOf } from './letters.js';
import { extent, likeness, look, splitDots, steady } from './recogniser.js';

// How sure the recogniser must be before a letter counts. A grown-up can make Lexi gentler or more careful.
const SURE = { gentle: -2.4, usual: -1, careful: 0 };
const NAMED = 1; // only say "that looks like d" when it really does

// Letters that look different big and small, so writing the other one is worth pointing out.
const TWO_LOOKS = 'abdefghnqrt';
const rivals = Object.fromEntries(
  Object.values(SETS).flatMap((set) =>
    set.map((item) => {
      const other = item === item.toLowerCase() ? item.toUpperCase() : item.toLowerCase();
      return [item, [...set.filter((o) => o !== item), ...(TWO_LOOKS.includes(item.toLowerCase()) && item.length === 1 && other !== item ? [other] : [])]];
    }),
  ),
);
/** The lines that cross the longest one, like the bar of a t, however short they are. */
function bars(strokes) {
  const main = box([strokes.reduce((a, s) => (extent(s) > extent(a) ? s : a))]);
  const tall = main.y1 - main.y0;
  return strokes.filter((s) => {
    const b = box([s]);
    const y = (b.y0 + b.y1) / 2;
    return b.x1 - b.x0 > Math.max(tall * 0.1, 1.6 * (b.y1 - b.y0)) && b.x0 < main.x1 && b.x1 > main.x0 && y > main.y0 + tall * 0.12 && y < main.y0 + tall * 0.8;
  });
}
/** The recogniser's view, except that something with a line across it is never an l. `top` is how high the ink reaches. */
function see(strokes) {
  const score = look(strokes);
  const sight = strokes.length > 1 && bars(strokes).length ? (item) => (item === 'l' ? -9 : score(item)) : (item) => score(item);
  sight.top = box(strokes).y0;
  return sight;
}
// Only the height of the stick tells these apart, and the lines on the page show how high that is.
const TALLER = { a: 'd', n: 'h' };
/** Is it a fair try at this item, and if not, what does it look like? */
function weigh(score, item, sure) {
  const tall = score.top > 22 && TALLER[item];
  const mine = tall ? Math.max(score(item), score(tall)) : score(item);
  let best = -Infinity;
  let saw = null;
  for (const o of rivals[item]) if (o !== tall && score(o) > best) [best, saw] = [score(o), o];
  const ok = mine >= sure && best - mine < 3;
  return { ok, mine, best, saw: !ok && best >= NAMED ? saw : null };
}

// Turned around, these are not letters, so the child should hear that and not the name of some other letter.
const ONE_WAY = new Set([...'acefghjkrsyz', ...'BCDEFGJKLNPQRSZ', ...'2345679']);
const mirror = (strokes) => strokes.map((s) => s.map(([x, y]) => [-x, y]));

/** Would this ink count as this letter? */
export const fits = (score, item) => weigh(score, item, SURE.usual).ok;

/** Leaves out palm marks and stray taps. A dot stays only when there is a line right underneath it, as on an i. */
function clean(strokes) {
  const biggest = Math.max(...strokes.map(extent));
  const lines = strokes.filter((s) => extent(s) >= biggest * 0.2);
  if (lines.length === strokes.length) return strokes;
  const boxes = lines.map((s) => box([s]));
  const across = bars(strokes);
  return strokes.filter((s) => {
    if (lines.includes(s) || across.includes(s)) return true;
    const [x, y] = s[0];
    const near = Math.max(12, biggest * 0.25);
    return boxes.some((b) => y < b.y0 + 6 && b.y0 - y < biggest * 0.9 && x > b.x0 - near && x < b.x1 + near);
  });
}

/** The one stroke that would finish this letter, laid over what the child has written. Null if that isn't the trouble. */
function missingPart(item, ink, forms, sure) {
  const want = strokesOf(item, forms);
  if (want.length <= ink.length) return null;
  const a = box(ink);
  for (let k = want.length - 1; k >= 0; k--) {
    const rest = want.filter((_, i) => i !== k);
    if (likeness(ink, rest) < 0.8) continue;
    const b = box(rest);
    const scale = Math.max(a.x1 - a.x0, a.y1 - a.y0) / Math.max(b.x1 - b.x0, b.y1 - b.y0, 1);
    const part = want[k].map(([x, y]) => [(a.x0 + a.x1) / 2 + (x - (b.x0 + b.x1) / 2) * scale, (a.y0 + a.y1) / 2 + (y - (b.y0 + b.y1) / 2) * scale]);
    if (weigh(see([...ink, part]), item, Math.max(sure, 0)).ok) return part;
  }
  return null;
}

// Letters that begin by going around to the left, like a c.
const ROUND = 'acdegoqCGOQ069';
const angle = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
/** How far a stroke turns in its first half, in degrees. To the left is below zero. */
function turning(stroke) {
  const p = resample(stroke, Math.max(extent(stroke) / 14, 0.5));
  let sum = 0;
  for (let i = 2; i <= p.length * 0.48; i++) {
    let d = angle(p[i - 1], p[i]) - angle(p[i - 2], p[i - 1]);
    if (d > Math.PI) d -= 2 * Math.PI;
    if (d < -Math.PI) d += 2 * Math.PI;
    sum += d;
  }
  return (sum * 180) / Math.PI;
}
const straight = (s) => Math.hypot(s.at(-1)[0] - s[0][0], s.at(-1)[1] - s[0][1]) / s.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - s[i][0], p[1] - s[i][1]), 0.01);

const inside = ([x, y], b) => [(x - b.x0) / Math.max(b.x1 - b.x0, 1), (y - b.y0) / Math.max(b.y1 - b.y0, 1)];
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Was a line that should go down written from the bottom up? */
function upwards(lines, want) {
  const b = box(lines);
  const w = box(want);
  // Written in other pieces than taught: all that can be said is where it began.
  if (lines.length !== want.length) return inside(lines[0][0], b)[1] - inside(want[0][0], w)[1] > 0.45;
  return lines.some((s) => {
    const [from, to] = [inside(s[0], b), inside(s.at(-1), b)];
    let near = { gap: Infinity };
    for (const t of want) {
      const [p, q] = [inside(t[0], w), inside(t.at(-1), w)];
      const same = apart(from, p) + apart(to, q);
      const turned = apart(from, q) + apart(to, p);
      if (Math.min(same, turned) < near.gap) near = { gap: Math.min(same, turned), up: turned < same - 0.3 && q[1] - p[1] > 0.45 };
    }
    return near.up;
  });
}

/** How it was made: from the top, the right way around, main part first. Null when that was fine. */
function making(item, ink, forms, lefty) {
  if (setOf(item) === 'shape') return null;
  const { lines } = splitDots(ink);
  const b = box(lines);
  const first = steady(lines[0], Math.max(b.x1 - b.x0, b.y1 - b.y0));
  const want = splitDots(strokesOf(item, forms)).lines;
  // Some schools begin A, M and N from the bottom.
  if (!'AMN'.includes(item) && upwards(lines, want)) return 'start';
  // These begin and end on the ground, so where they end says nothing.
  if ('bhkmnpr'.includes(item) && inside(first[0], b)[1] > 0.5) return 'start';
  if ('uvwyzUVWZ7'.includes(item) && lines.length === 1 && inside(first[0], b)[0] > 0.6) return 'start';
  if (ROUND.includes(item) && !(lefty && 'oO0Q'.includes(item)) && turning(first) > 100) return 'direction';
  if (setOf(item) !== 'small' || lines.length < 2) return null;
  const flat = Math.abs(first.at(-1)[1] - first[0][1]) < Math.abs(first.at(-1)[0] - first[0][0]) * 0.6;
  const upright = straight(first) > 0.93 && !flat;
  if ('adgq'.includes(item) && upright) return 'round';
  if (('bhkp'.includes(item) && !upright) || ('tf'.includes(item) && flat)) return 'stick';
  return null;
}

/** Size, and where it stands on the lines. Null when that was fine. */
function place(item, ink, forms, care) {
  if (setOf(item) === 'shape') return null;
  const { lines } = splitDots(ink);
  const a = box(lines);
  const word = setOf(item) === 'word';
  const b = box(splitDots(layout(item, forms).strokes).lines);
  const h = (a.y1 - a.y0) / (b.y1 - b.y0);
  const slack = care === 'careful' ? 15 : 24;
  if (h < (b.y1 - b.y0 > 80 ? 0.63 : 0.6)) return 'small';
  const tailed = 'fz'.includes(item) && a.y1 > 112; // some schools give these a tail
  if (h > (care === 'careful' ? 1.35 : 1.5) && !tailed) return 'big';
  if (tailed) return null;
  if (!word && b.y1 > 110) {
    const top = a.y0 - b.y0;
    return top > slack ? 'low' : top < -slack || a.y1 < 116 ? 'tail' : null;
  }
  const foot = a.y1 - b.y1;
  return Math.abs(foot) <= slack ? null : foot < 0 ? 'high' : 'low';
}

const NEVER_BLOCK = { gentle: [], usual: [], careful: ['start', 'direction', 'round', 'stick', 'small', 'big', 'high', 'low', 'tail'] };

/**
 * @returns {{ok: boolean, issue: string|null, saw?: string, nth?: number, part?: number[][]}}
 * Not there yet: tiny | wrong (saw) | flipped | part (part) | shape, and for words letter (nth, saw) | missing (nth) | extra | compare.
 * Right, but worth a tip: start | direction | round | stick | small | big | high | low | tail.
 */
export function judge(item, rawInk, options) {
  const result = judgeInk(item, rawInk, options);
  if (result.issue !== 'shape' && result.issue !== 'compare') return result;
  // Unclear, with a dot above it? The dot may be a stray tap.
  const ink = rawInk.filter((s) => s.length);
  const biggest = Math.max(...ink.map(extent));
  const across = bars(ink);
  const lines = ink.filter((s) => extent(s) >= biggest * 0.2 || across.includes(s));
  return lines.length < ink.length ? judgeInk(item, lines, options) : result;
}
function judgeInk(item, rawInk, { forms = {}, care = 'usual', lefty = false, misses = 0 } = {}) {
  const strokes = rawInk.filter((s) => s.length);
  if (!strokes.length || Math.max(...strokes.map(extent)) < 12) return { ok: false, issue: 'tiny' };
  const ink = clean(strokes);
  // The longer a child has been trying, the more benefit of the doubt.
  const sure = SURE[care] - Math.min(misses, 2) * 0.5;
  const fine = () => {
    const issue = (care !== 'gentle' && ((setOf(item) !== 'word' && making(item, ink, forms, lefty)) || place(item, ink, forms, care))) || null;
    return { ok: !NEVER_BLOCK[care].includes(issue), issue };
  };
  if (setOf(item) === 'word') return judgeWord(item, ink, sure) ?? fine();

  const score = see(ink);
  const seen = weigh(score, item, sure);
  // A wobbly i can look like a j. On the lines there is no doubt: a j goes under the ground.
  if (item === 'j' && seen.ok && score('i') > seen.mine - 4 && box(ink).y1 < 112) return { ok: false, issue: 'wrong', saw: 'i' };
  const dotless = 'ij'.includes(item) && !ink.some((s) => box([s]).y1 < box([ink.reduce((a, c) => (extent(c) > extent(a) ? c : a))]).y0 + 6);
  if (seen.ok && !dotless) return fine();
  const part = missingPart(item, ink, forms, sure);
  if (part) return { ok: false, issue: 'part', part };
  if (seen.ok) return fine();
  if (ONE_WAY.has(item)) {
    const turned = see(mirror(ink))(item);
    if (turned >= 0 && turned > seen.mine + 2 && turned > (seen.saw ? seen.best : -9)) return { ok: false, issue: 'flipped' };
  }
  return seen.saw ? { ok: false, issue: 'wrong', saw: seen.saw } : { ok: false, issue: 'shape' };
}

/**
 * Reads a word letter by letter: tries every way of sharing the strokes out from left to right and keeps the best.
 * Returns null when every letter is right.
 */
function judgeWord(word, ink, sure) {
  const want = lettersOf(word);
  const middle = (s) => (box([s]).x0 + box([s]).x1) / 2;
  const strokes = [...ink].sort((a, b) => middle(a) - middle(b));
  const looks = new Map(); // each run of neighbouring strokes is only looked at once
  const at = (i, n) => {
    const key = i * 16 + n;
    if (!looks.has(key)) looks.set(key, see(strokes.slice(i, i + n)));
    return looks.get(key);
  };
  const known = new Map(); // and each guess is worked out once, or a name like Jürgen takes seconds
  const fits = (l, i, n) => {
    if (!l.letter) return { ok: true, mine: l.any ? -1 : 0 }; // drawn, but nothing to compare it with
    const key = `${l.letter} ${l.marks} ${i} ${n}`;
    if (!known.has(key)) known.set(key, guess(l, i, n));
    return known.get(key);
  };
  const guess = (l, i, n) => {
    // Strokes with clear space between them belong to two letters.
    const parts = strokes.slice(i, i + n).filter((s) => extent(s) > 8).map((s) => box([s])).sort((p, q) => p.x0 - q.x0);
    const tall = Math.max(...parts.map((b) => b.y1)) - Math.min(...parts.map((b) => b.y0));
    let reach = -Infinity;
    for (const b of parts) {
      if (reach > -Infinity && b.x0 - reach > Math.max(9, tall * 0.16)) return { ok: false, mine: -6, best: -9, saw: null };
      reach = Math.max(reach, b.x1);
    }
    let best = weigh(at(i, n), l.letter, sure);
    // Accents may be there or not. The letter underneath is what counts, so look again with one or two strokes left out.
    // Two of them are always small, like the dots on ü, which saves trying every pair of lines in a scribble.
    let groups = [strokes.slice(i, i + n)];
    const small = Math.max(...groups[0].map(extent)) / 2;
    for (let k = 1; k <= l.marks && k < n && !best.ok; k++) {
      groups = groups.flatMap((g) => g.flatMap((s, drop) => (l.marks > 1 && extent(s) > small ? [] : [g.filter((_, m) => m !== drop)])));
      for (const g of groups) {
        const bare = weigh(see(g), l.letter, sure);
        if (bare.mine > best.mine) best = bare;
      }
    }
    return best;
  };
  const read = (letters) => {
    let rows = [{ sum: 0, got: [] }];
    for (const l of letters) {
      const next = [];
      rows.forEach((row, i) => {
        if (!row) return;
        for (let n = l.optional ? 0 : 1; n <= Math.min(5 + (l.marks ?? 0), strokes.length - i); n++) {
          const fit = n ? fits(l, i, n) : { ok: true, mine: -0.5 };
          const sum = row.sum + Math.max(-8, Math.min(3, fit.mine)) - (fit.ok ? 0 : 3);
          if (!next[i + n] || sum > next[i + n].sum) next[i + n] = { sum, got: [...row.got, fit] };
        }
      });
      rows = next;
    }
    return rows[strokes.length]?.got ?? null;
  };
  const right = (letters) => read(letters)?.every((g) => g.ok) ?? false;

  const got = read(want);
  if (got?.every((g) => g.ok)) return null;
  // Name a mistake only when the word reads cleanly with that mistake in it. Otherwise the child compares.
  if (got) {
    const wrong = got.flatMap((g, i) => (g.ok ? [] : [i]));
    const swapped = want.map((l, i) => (wrong.includes(i) && got[i].saw ? { letter: got[i].saw, strokes: SHAPES[got[i].saw], marks: 0 } : l));
    if (wrong.every((i) => got[i].saw) && right(swapped)) return { ok: false, issue: 'letter', nth: wrong[0], saw: got[wrong[0]].saw };
  }
  for (let i = 0; i < want.length; i++) if (want[i].letter && want.length > 1 && right(want.filter((_, j) => j !== i))) return { ok: false, issue: 'missing', nth: i };
  for (let i = 0; i <= want.length; i++) if (right([...want.slice(0, i), { any: true, marks: 0 }, ...want.slice(i)])) return { ok: false, issue: 'extra' };
  return { ok: false, issue: 'compare' };
}

const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth'];
const PRAISE = [(n) => `That’s ${n}.`, (n) => `Yes, that’s ${n}.`, (n) => `You wrote ${n}.`];

/** The one thing the snail says. `turn` only varies the wording. */
export function tipFor(item, { issue, saw, nth }, { forms = {}, turn = 0 } = {}) {
  const name = nameOf(item);
  const again = `Watch how ${name.replace(/^a /, 'the ')} goes`;
  const word = setOf(item) === 'word';
  const yes = word ? `That says ${item}.` : `That’s ${name}.`;
  switch (issue) {
    case 'tiny':
      return 'Write it a bit bigger, so I can see it.';
    case 'wrong':
      return `That looks like ${saw.toLowerCase() === item.toLowerCase() ? (setOf(saw) === 'capital' ? `a big ${saw}` : `a small ${saw}`) : nameOf(saw)}. ${again}.`;
    case 'flipped':
      return `That one is facing the other way. ${again}.`;
    case 'part':
      return 'ij'.includes(item) ? 'Nearly. Now give it a dot.' : 'Nearly. It needs one more line.';
    case 'shape':
      return `Let’s look again. ${again}, then try.`;
    case 'letter':
      return `The ${NTH[nth] ?? 'next'} letter looks like ${nameOf(saw)}. Watch how ${item} goes.`;
    case 'missing':
      return `A letter is missing: ${lettersOf(item, forms)[nth].letter}. Watch how ${item} goes.`;
    case 'extra':
      return `There is an extra letter. Watch how ${item} goes.`;
    case 'compare':
      return `Look at yours and look at ${item}. Do they match?`;
    case 'start':
      return `${yes} Next time, start where the snail starts.`;
    case 'direction':
      return `${yes} Next time, go around the same way as the snail.`;
    case 'round':
      return `${yes} Next time, make the round part first.`;
    case 'stick':
      return `${yes} Next time, make the ${item === 'p' ? 'long' : 'tall'} line first.`;
    case 'small':
      return `${yes} Next time, make it bigger.`;
    case 'big':
      return `${yes} Next time, make it a bit smaller.`;
    case 'high':
      return `${yes} Next time, bring it down to the ground line.`;
    case 'low':
      return `${yes} Next time, stand it on the ground line.`;
    case 'tail':
      return `${yes} Next time, let its tail go under the ground.`;
    default:
      return word ? yes : PRAISE[turn % (setOf(item) === 'shape' ? 2 : 3)](name);
  }
}
