// Looks at how a child wrote something and says the one most useful thing about it.
import { SETS, box, layout, lettersOf, nameOf, resample, setOf, strokesOf } from './letters.js';
import { extent, likeness, look, splitDots, steady } from './recogniser.js';

// How sure the recogniser must be before a letter counts. A grown-up can make Lexi gentler or more careful.
const SURE = { gentle: -2.4, usual: -1, careful: 0 };
const NAMED = 1; // only say "that looks like d" when it really does
// Letters and numbers taken for each other. Many people write a 5 a little like an S, so the other one must fit much better.
const MUCH = 2;
const ALSO = { 5: 'S', S: '5', 2: 'Z', Z: '2', 6: 'G', G: '6', 8: 'B', B: '8', z: '2' };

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
function see(strokes, once) {
  const score = look(strokes, once);
  const sight = strokes.length > 1 && bars(strokes).length ? (item) => (item === 'l' ? -9 : score(item)) : (item) => score(item);
  sight.top = box(strokes).y0;
  return sight;
}
// Only the height of the stick tells these apart, and the lines on the page show how high that is.
const TALLER = { a: 'd', n: 'h' };
/** Is it a fair try at this item, and if not, what does it look like? `lead` is how far another letter may be ahead. */
function weigh(score, item, sure, lead = 3) {
  // A small but well-made d is still a d: there the round part is less than about two thirds of the stick.
  const tall = score.top > 22 && score(item) > -4.5 && TALLER[item];
  const mine = tall ? Math.max(score(item), score(tall)) : score(item);
  let best = -Infinity;
  let saw = null;
  for (const o of rivals[item]) if (o !== tall && score(o) > best) [best, saw] = [score(o), o];
  const ok = mine >= sure && best - mine < lead;
  return { ok, mine, best, saw: !ok && best >= NAMED ? saw : null };
}

// Turned around, these are not letters, so the child should hear that and not the name of some other letter.
const ONE_WAY = new Set([...'acefghjkrsyz', ...'BCDEFGJKLNPQRSZ', ...'2345679']);
const mirror = (strokes) => strokes.map((s) => s.map(([x, y]) => [-x, y]));

/** Would this ink count as this letter? */
export const fits = (score, item) => weigh(score, item, SURE.usual).ok;

/** Leaves out palm marks and stray taps. A dot stays only when there is a line right underneath it, as on an i. */
function clean(strokes, item) {
  const biggest = Math.max(...strokes.map(extent));
  const lines = strokes.filter((s) => extent(s) >= biggest * 0.2);
  if (lines.length === strokes.length) return strokes;
  const boxes = lines.map((s) => box([s]));
  const across = bars(strokes);
  return strokes.filter((s) => {
    if (lines.includes(s) || across.includes(s)) return true;
    const [x, y] = s[0];
    const near = Math.max('ij'.includes(item) ? 28 : 12, biggest * 0.25);
    return boxes.some((b) => y < b.y0 + 6 && b.y0 - y < biggest * 0.9 && x > b.x0 - near && x < b.x1 + near);
  });
}

/** The one stroke that would finish this letter, laid over what the child has written. Null if that isn't the trouble. */
function missingPart(item, ink, forms, sure) {
  const want = strokesOf(item, forms);
  if (want.length <= ink.length) return null;
  const a = box(ink);
  const whole = likeness(ink, want);
  for (let k = want.length - 1; k >= 0; k--) {
    const rest = want.filter((_, i) => i !== k);
    if (likeness(ink, rest) < Math.max(0.8, whole)) continue;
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
  // One stroke, or other pieces than taught: what counts is where it began.
  if (lines.length === 1 || lines.length !== want.length) return inside(lines[0][0], b)[1] - inside(want[0][0], w)[1] > 0.45;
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

/** Some schools begin every letter with a line that slants up from the ground. Gives back the letter without it. */
function withoutLeadIn(item, ink) {
  const { lines } = splitDots(ink);
  const [first] = lines;
  const b = box(lines);
  const tall = b.y1 - b.y0;
  const [x0, y0] = first[0];
  if (y0 < b.y0 + tall * 0.6) return ink;
  let top = 0;
  for (let i = 1; i < first.length && first[i][1] < first[top][1] + tall * 0.25; i++) if (first[i][1] < first[top][1]) top = i;
  // It ends as high up as it can while the rest is still the whole letter.
  for (let k = 8; k > 0; k--) {
    const cut = Math.round((top * k) / 8);
    const [x, y] = first[cut];
    // Straight up is not a way in. That is the letter's own stick, made from the ground.
    if (y0 - y < tall * 0.3 || x - x0 < tall * 0.12 || first.length - cut < 2) continue;
    const rest = ink.map((s) => (s === first ? first.slice(cut) : s));
    if (weigh(see(rest), item, 0).ok) return rest;
  }
  return ink;
}

/** How it was made: from the top, the right way around, main part first. Null when that was fine. */
function making(item, wholeInk, forms, lefty) {
  if (setOf(item) === 'shape') return null;
  const ink = withoutLeadIn(item, wholeInk);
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
  // The pen may lift anywhere after the tall line, and the hook of an f is not its bar.
  const f = box([first]);
  const tall = b.y1 - b.y0;
  if (('bhkp'.includes(item) && !upright && f.y1 - f.y0 < tall * 0.8) || ('tf'.includes(item) && flat && f.y1 - b.y0 > tall * 0.28)) return 'stick';
  return null;
}

// Children lose count of these. Counted where the line turns back or ends: at the bottom (1) or on the right (0).
const COUNTED = { m: [1, 3], w: [1, 2], E: [0, 3], F: [0, 2] };
function tooMany(item, ink) {
  if (!COUNTED[item]) return false;
  const [axis, most] = COUNTED[item];
  const b = box(ink);
  const [far, wide] = axis ? [b.y1 - b.y0, b.x1 - b.x0] : [b.x1 - b.x0, b.y1 - b.y0];
  const from = axis ? b.y0 : b.x0;
  const tips = [];
  for (const s of ink) {
    let [low, tip, up] = [s[0], s[0], true];
    // A tip is on the far side, and the line went there mostly straight: the foot of a leaning F is not a bar.
    // An upstroke that leads into an m or w is not one of its legs.
    const add = () => !(axis && tip === s[0]) && tip[axis] - from > far * 0.5 && (tip === s[0] || tip[axis] - low[axis] > Math.abs(tip[1 - axis] - low[1 - axis])) && tips.push(tip[1 - axis]);
    for (const p of s) {
      if (up && p[axis] > tip[axis]) tip = p;
      else if (up && tip[axis] - p[axis] > far * 0.3) {
        add();
        [up, low] = [false, p];
      } else if (!up && p[axis] < low[axis]) low = p;
      else if (!up && p[axis] - low[axis] > far * 0.3) [up, tip] = [true, p];
    }
    if (up && tip[axis] - low[axis] > far * 0.3) add();
  }
  tips.sort((x, y) => x - y);
  return tips.filter((v, i) => !i || v - tips[i - 1] > wide * 0.15).length > most;
}

/** A word stands where most of its letters stand, however long their tails are. */
function placeWord(item, ink, forms, care) {
  const [a, b] = [ink, layout(item, forms).strokes].map((strokes) => {
    const boxes = strokes.map((s) => box([s]));
    const tall = Math.max(...boxes.map((s) => s.y1 - s.y0));
    const letters = boxes.filter((s) => s.y1 - s.y0 > tall * 0.35); // without dots, accents and lines across
    const feet = letters.map((s) => s.y1).sort((p, q) => p - q);
    const ground = feet[Math.floor((feet.length - 1) / 3)];
    return { ground, size: ground - Math.min(...letters.map((s) => s.y0)) };
  });
  const careful = care === 'careful';
  if (a.size < b.size * 0.6) return 'small';
  if (a.size > b.size * (careful ? 1.35 : 1.5)) return 'big';
  const foot = a.ground - b.ground;
  return Math.abs(foot) <= (careful ? 15 : 24) ? null : foot < 0 ? 'high' : 'low';
}

/** Size, and where it stands on the lines. Null when that was fine. */
function place(item, ink, forms, care) {
  if (setOf(item) === 'shape') return null;
  if (setOf(item) === 'word') return placeWord(item, ink, forms, care);
  let { lines } = splitDots(ink);
  if ('ij'.includes(item)) {
    // However big the dot is, only the line has a size.
    const { y0 } = box([lines.reduce((a, s) => (extent(s) > extent(a) ? s : a))]);
    lines = lines.filter((s) => box([s]).y1 > y0 - 5);
  }
  const a = box(lines);
  const b = box(splitDots(strokesOf(item, forms)).lines);
  const h = (a.y1 - a.y0) / (b.y1 - b.y0);
  const slack = care === 'careful' ? 15 : 24;
  if (h < (b.y1 - b.y0 > 80 ? 0.63 : 0.6)) return 'small';
  const tailed = 'fz'.includes(item) && a.y1 > 112; // some schools give these a tail
  if (h > (care === 'careful' ? 1.35 : 1.5) && !tailed) return 'big';
  if (tailed) return null;
  if (b.y1 > 110) {
    const top = a.y0 - b.y0;
    return top > slack ? 'low' : top < -slack || a.y1 < 116 ? 'tail' : null;
  }
  const foot = a.y1 - b.y1;
  return Math.abs(foot) <= slack ? null : foot < 0 ? 'high' : 'low';
}

const NEVER_BLOCK = { gentle: [], usual: [], careful: ['start', 'direction', 'round', 'stick', 'small', 'big', 'high', 'low', 'tail', 'many'] };

/**
 * @returns {{ok: boolean, issue: string|null, saw?: string, nth?: number, part?: number[][]}}
 * Not there yet: tiny | wrong (saw) | flipped | part (part, or nth in a word) | shape, and for words letter (nth, saw) | turned (nth) | missing (nth) | extra | compare.
 * Right, but worth a tip: many | start | direction | round | stick | small | big | high | low | tail.
 */
export function judge(item, rawInk, options) {
  const result = judgeInk(item, rawInk, options);
  // Gone over twice, or touched up? Look again with every line counted once. This time it must be a clear yes.
  if (!result.ok && result.issue !== 'tiny' && setOf(item) !== 'word') {
    const seen = judgeInk(item, rawInk, options, true);
    if (seen.ok) return seen;
  }
  if (result.issue !== 'shape' && result.issue !== 'compare') return result;
  const ink = rawInk.filter((s) => s.length);
  if (setOf(item) === 'small') {
    const bare = withoutLeadIn(item, ink);
    if (bare !== ink) return judgeInk(item, bare, options);
  }
  // Unclear, with a dot above it? The dot may be a stray tap.
  const biggest = Math.max(...ink.map(extent));
  const across = bars(ink);
  const lines = ink.filter((s) => extent(s) >= biggest * 0.2 || across.includes(s));
  return lines.length < ink.length ? judgeInk(item, lines, options) : result;
}
function judgeInk(item, rawInk, { forms = {}, care = 'usual', lefty = false, misses = 0 } = {}, again = false) {
  const strokes = rawInk.filter((s) => s.length);
  if (!strokes.length || Math.max(...strokes.map(extent)) < 12) return { ok: false, issue: 'tiny' };
  const ink = clean(strokes, item);
  // The longer a child has been trying, the more benefit of the doubt.
  const sure = again ? 0 : SURE[care] - Math.min(misses, 2) * 0.5;
  const fine = () => {
    const issue = (care !== 'gentle' && ((tooMany(item, ink) && 'many') || (setOf(item) !== 'word' && making(item, ink, forms, lefty)) || place(item, ink, forms, care))) || null;
    return { ok: !NEVER_BLOCK[care].includes(issue), issue };
  };
  if (setOf(item) === 'word') return judgeWord(item, ink, sure) ?? fine();

  const score = see(ink, again);
  const seen = weigh(score, item, sure, again ? 0 : 3);
  const twin = [...(ALSO[item] ?? '')].find((o) => score(o) > seen.mine + MUCH && score(o) >= NAMED);
  if (twin && (seen.ok || !seen.saw)) return { ok: false, issue: 'wrong', saw: twin };
  // A wobbly i can look like a j. On the lines there is no doubt: a j goes under the ground.
  if (item === 'j' && seen.ok && score('i') > seen.mine - 4 && box(ink).y1 < 112) return { ok: false, issue: 'wrong', saw: 'i' };
  const dotless = 'ij'.includes(item) && !ink.some((s) => box([s]).y1 < box([ink.reduce((a, c) => (extent(c) > extent(a) ? c : a))]).y0 + 6);
  if (seen.ok && !dotless && !'KD5'.includes(item)) return fine();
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
  const known = new Map(); // and so is each letter against each run
  const fits = (l, i, n) => {
    const key = `${l.any ? l.any.length + l.any[0] : l.letter} ${l.marks} ${i} ${n} ${l.turned}`;
    if (!known.has(key)) known.set(key, compare(l, i, n));
    return known.get(key);
  };
  const compare = (l, i, n) => {
    if (!l.letter && !l.any) return { ok: true, mine: 0 }; // drawn, but nothing to compare it with
    // Strokes with clear space between them belong to two letters.
    const parts = strokes.slice(i, i + n).filter((s) => extent(s) > 8).map((s) => box([s])).sort((p, q) => p.x0 - q.x0);
    const tall = Math.max(...parts.map((b) => b.y1)) - Math.min(...parts.map((b) => b.y0));
    let reach = -Infinity;
    for (const b of parts) {
      if (reach > -Infinity && b.x0 - reach > Math.max(9, tall * 0.16)) return { ok: false, mine: -6, best: -9, saw: null };
      reach = Math.max(reach, b.x1);
    }
    if (l.any) {
      const saw = l.any.reduce((a, b) => (at(i, n)(b) > at(i, n)(a) ? b : a));
      return { ok: true, mine: at(i, n)(saw), saw };
    }
    const sight = (group) => see(l.turned ? mirror(group) : group);
    let best = weigh(l.turned ? sight(strokes.slice(i, i + n)) : at(i, n), l.letter, sure);
    if (!best.ok && !best.saw && !l.turned && setOf(l.letter) === 'small') {
      const group = strokes.slice(i, i + n);
      const bare = withoutLeadIn(l.letter, group);
      if (bare !== group) best = weigh(see(bare), l.letter, sure);
    }
    // Accents may be there or not. The letter underneath is what counts, so look again with one or two strokes left out.
    // Two of them are always small, like the dots on ü, which saves trying every pair of lines in a scribble.
    let groups = [{ g: strokes.slice(i, i + n), from: 0 }];
    const small = Math.max(...groups[0].g.map(extent)) / 2;
    for (let k = 1; k <= l.marks && k < n && !best.ok; k++) {
      groups = groups.flatMap(({ g, from }) => g.flatMap((s, drop) => (drop < from || (l.marks > 1 && extent(s) > small) ? [] : [{ g: g.filter((_, m) => m !== drop), from: drop }])));
      for (const { g } of groups) {
        const bare = weigh(sight(g), l.letter, sure);
        if (bare.mine > best.mine) best = bare;
      }
    }
    return best;
  };
  /** The best way to share the strokes out among these letters, and how far that is from perfect. */
  const read = (letters) => {
    let rows = [{ off: 0, got: [] }];
    for (const l of letters) {
      const next = [];
      rows.forEach((row, i) => {
        if (!row) return;
        for (let n = l.optional ? 0 : 1; n <= Math.min(5 + (l.marks ?? 0), strokes.length - i); n++) {
          const fit = n ? fits(l, i, n) : { ok: true, mine: -0.5 };
          const off = row.off + 3 - Math.max(-8, Math.min(3, fit.mine)) + (fit.ok ? 0 : 3);
          if (!next[i + n] || off < next[i + n].off) next[i + n] = { off, got: [...row.got, { ...fit, i, n }] };
        }
      });
      rows = next;
    }
    return rows[strokes.length] ?? null;
  };
  const right = (r) => r?.got.every((g) => g.ok) ?? false;

  const first = read(want);
  if (right(first)) return null;
  // One mistake that explains everything: a wrong letter, one back to front, one left out or one too many. The best fit wins.
  let found = null;
  const consider = (letters, issue, nth) => {
    const r = read(letters);
    const saw = r?.got[nth]?.saw;
    if (!right(r) || (issue !== 'missing' && r.got[nth].mine < 0) || (issue === 'letter' && saw === want[nth].letter)) return;
    if (found && r.off >= found.off) return;
    // An i that looks like an l, but no taller than an i should be, only needs its dot.
    const dotless = () => box(strokes.slice(r.got[nth].i, r.got[nth].i + r.got[nth].n)).y0 > 22;
    if (issue === 'letter' && saw === 'l' && 'ij'.includes(want[nth].letter) && dotless()) found = { off: r.off, result: { ok: false, issue: 'part', nth } };
    else found = { off: r.off, result: { ok: false, issue, ...(issue !== 'extra' && { nth }), ...(issue === 'letter' && { saw }) } };
  };
  want.forEach((l, i) => {
    if (!l.letter) return;
    if (ONE_WAY.has(l.letter)) consider(want.map((o, j) => (j === i ? { ...o, turned: true } : o)), 'turned', i);
    consider([...want.slice(0, i), { any: [l.letter, ...rivals[l.letter]], marks: 0 }, ...want.slice(i + 1)], 'letter', i);
    if (want.length > 1) consider(want.filter((_, j) => j !== i), 'missing', i);
  });
  for (let i = 0; i <= want.length; i++) consider([...want.slice(0, i), { any: SETS.small, marks: 0 }, ...want.slice(i)], 'extra', i);
  if (found) return found.result;
  // More than one letter wrong: name the first, but only when the word reads cleanly with those letters in it.
  if (first) {
    const wrong = first.got.flatMap((g, i) => (g.ok ? [] : [i]));
    const swapped = want.map((l, i) => (wrong.includes(i) && first.got[i].saw ? { letter: first.got[i].saw, marks: 0 } : l));
    if (wrong.every((i) => first.got[i].saw) && right(read(swapped))) return { ok: false, issue: 'letter', nth: wrong[0], saw: first.got[wrong[0]].saw };
  }
  return { ok: false, issue: 'compare' };
}

const MANY = { m: 'two hills', w: 'two points at the bottom', E: 'three lines across', F: 'two lines across' };
const NTH = ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth', 'thirteenth', 'fourteenth'];
const PRAISE = [(n) => `That’s ${n}.`, (n) => `Yes, that’s ${n}.`, (n) => `You wrote ${n}.`];

/** The one thing the snail says. `turn` only varies the wording. */
export function tipFor(item, { issue, saw, nth }, { forms = {}, turn = 0 } = {}) {
  const name = nameOf(item);
  const again = `Watch how ${name.replace(/^a /, 'the ')} goes`;
  const word = setOf(item) === 'word';
  const yes = word ? `That says ${item}.` : `That’s ${name}.`;
  const place = () => NTH[(lettersOf(item) ?? []).slice(0, nth).filter((l) => !l.optional).length]; // an apostrophe is not a letter
  switch (issue) {
    case 'tiny':
      return 'Write it a bit bigger, so I can see it.';
    case 'wrong':
      return `That looks like ${saw.toLowerCase() === item.toLowerCase() ? (setOf(saw) === 'capital' ? `a big ${saw}` : `a small ${saw}`) : nameOf(saw)}. ${again}.`;
    case 'flipped':
      return `That one is facing the other way. ${again}.`;
    case 'part':
      return word ? `Nearly. The ${place()} letter needs its dot.` : 'ij'.includes(item) ? 'Nearly. Now give it a dot.' : 'Nearly. It needs one more line.';
    case 'shape':
      return `Let’s look again. ${again}, then try.`;
    case 'letter':
      return `The ${place()} letter looks like ${nameOf(saw)}. Watch how ${item} goes.`;
    case 'turned':
      return `The ${place()} letter is facing the other way. Watch how ${item} goes.`;
    case 'missing':
      return `A letter is missing: ${lettersOf(item, forms)[nth].letter}. Watch how ${item} goes.`;
    case 'extra':
      return `There is an extra letter. Watch how ${item} goes.`;
    case 'compare':
      return `Look at yours and look at ${item}. Do they match?`;
    case 'many':
      return `${yes} Next time, count: it has ${MANY[item]}.`;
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
