// Letter shapes as the strokes a child is taught to make, in order and direction.
// Units: 0 = top of tall letters, 40 = top of small letters, 100 = the ground, 140 = bottom of tails.

const arc = (cx, cy, rx, ry, from, to) => {
  const n = Math.max(6, Math.round(Math.abs(to - from) / 7));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / n) * Math.PI) / 180;
    return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)];
  });
};
const around = arc(50, 70, 30, 30, -45, -360); // the "c" start shared by a d g q
const cup = arc(50, 70, 30, 30, 180, 0);

export const SHAPES = {
  __proto__: null, // so a child called Constructor is still just a word
  a: [[...around, [80, 40], [80, 100]]],
  b: [[[20, 0], [20, 100], [20, 70], ...arc(50, 70, 30, 30, 180, 520)]],
  c: [arc(50, 70, 30, 30, -45, -315)],
  d: [[...around, [80, 0], [80, 100]]],
  e: [[[20, 70], [80, 70], ...arc(50, 70, 30, 30, 0, -315)]],
  f: [[...arc(62, 22, 22, 22, -30, -180), [40, 100]], [[18, 40], [64, 40]]],
  g: [[...around, [80, 40], [80, 115], ...arc(52, 115, 28, 25, 0, 150)]],
  h: [[[20, 0], [20, 100], [20, 70], ...arc(50, 70, 30, 30, 180, 360), [80, 100]]],
  i: [[[50, 40], [50, 100]], [[50, 16], [50, 20]]],
  j: [[[56, 40], [56, 118], ...arc(36, 118, 20, 22, 0, 140)], [[56, 16], [56, 20]]],
  k: [[[22, 0], [22, 100]], [[74, 40], [24, 74], [78, 100]]],
  l: [[[50, 0], [50, 100]]],
  m: [[[12, 40], [12, 100], [12, 60], ...arc(31, 60, 19, 20, 180, 360), [50, 100], [50, 60], ...arc(69, 60, 19, 20, 180, 360), [88, 100]]],
  n: [[[20, 40], [20, 100], [20, 70], ...arc(50, 70, 30, 30, 180, 360), [80, 100]]],
  o: [arc(50, 70, 30, 30, -60, -420)],
  p: [[[20, 40], [20, 140], [20, 70], ...arc(50, 70, 30, 30, 180, 520)]],
  q: [[...around, [80, 40], [80, 140]]],
  r: [[[28, 40], [28, 100], [28, 68], ...arc(54, 68, 26, 28, 180, 310)]],
  s: [[...arc(50, 55, 24, 15, -30, -270), ...arc(50, 85, 26, 15, -90, 150)]],
  t: [[[48, 12], [48, 100]], [[24, 40], [72, 40]]],
  u: [[[20, 40], [20, 70], ...cup, [80, 40], [80, 100]]],
  v: [[[18, 40], [50, 100], [82, 40]]],
  w: [[[8, 40], [29, 100], [50, 46], [71, 100], [92, 40]]],
  x: [[[20, 40], [80, 100]], [[80, 40], [20, 100]]],
  y: [[[20, 40], [51, 98]], [[82, 40], [32, 140]]],
  z: [[[20, 40], [80, 40], [20, 100], [80, 100]]],

  A: [[[50, 0], [12, 100]], [[50, 0], [88, 100]], [[27, 62], [73, 62]]],
  B: [[[18, 0], [18, 100]], [[18, 0], ...arc(50, 24, 28, 24, -90, 90), [18, 48], ...arc(52, 74, 30, 26, -90, 90), [18, 100]]],
  C: [arc(54, 50, 40, 50, -45, -315)],
  D: [[[18, 0], [18, 100]], [[18, 0], ...arc(42, 50, 42, 50, -90, 90), [18, 100]]],
  E: [[[20, 0], [20, 100]], [[20, 0], [78, 0]], [[20, 50], [68, 50]], [[20, 100], [78, 100]]],
  F: [[[20, 0], [20, 100]], [[20, 0], [78, 0]], [[20, 50], [68, 50]]],
  G: [[...arc(52, 50, 40, 50, -45, -360), [60, 50]]],
  H: [[[18, 0], [18, 100]], [[82, 0], [82, 100]], [[18, 50], [82, 50]]],
  I: [[[50, 0], [50, 100]], [[28, 0], [72, 0]], [[28, 100], [72, 100]]],
  J: [[[64, 0], [64, 74], ...arc(42, 74, 22, 26, 0, 160)]],
  K: [[[20, 0], [20, 100]], [[78, 0], [20, 56], [80, 100]]],
  L: [[[22, 0], [22, 100], [78, 100]]],
  M: [[[12, 0], [12, 100]], [[12, 0], [50, 70], [88, 0], [88, 100]]],
  N: [[[18, 0], [18, 100]], [[18, 0], [82, 100], [82, 0]]],
  O: [arc(50, 50, 42, 50, -60, -420)],
  P: [[[20, 0], [20, 100]], [[20, 0], ...arc(50, 27, 30, 27, -90, 90), [20, 54]]],
  Q: [arc(50, 50, 42, 50, -60, -420), [[60, 70], [92, 104]]],
  R: [[[20, 0], [20, 100]], [[20, 0], ...arc(50, 27, 30, 27, -90, 90), [20, 54], [44, 54], [82, 100]]],
  S: [[...arc(50, 26, 32, 26, -30, -270), ...arc(50, 76, 34, 24, -90, 150)]],
  T: [[[50, 0], [50, 100]], [[12, 0], [88, 0]]],
  U: [[[18, 0], [18, 68], ...arc(50, 68, 32, 32, 180, 0), [82, 0]]],
  V: [[[14, 0], [50, 100], [86, 0]]],
  W: [[[4, 0], [28, 100], [50, 20], [72, 100], [96, 0]]],
  X: [[[18, 0], [82, 100]], [[82, 0], [18, 100]]],
  Y: [[[16, 0], [50, 50]], [[84, 0], [50, 50], [50, 100]]],
  Z: [[[18, 0], [82, 0], [18, 100], [82, 100]]],

  0: [arc(50, 50, 32, 50, -60, -420)],
  1: [[[34, 18], [52, 0], [52, 100]]],
  2: [[...arc(50, 28, 30, 28, -165, 25), [20, 100], [80, 100]]],
  3: [[...arc(48, 25, 27, 25, -150, 90), ...arc(48, 75, 32, 25, -90, 150)]],
  4: [[[58, 0], [16, 66], [86, 66]], [[66, 36], [66, 100]]],
  5: [[[26, 0], [24, 46], ...arc(48, 68, 32, 32, -135, 150)], [[26, 0], [76, 0]]],
  6: [[...arc(72, 66, 54, 66, -95, -180), ...arc(48, 70, 30, 30, 180, -180)]],
  7: [[[20, 0], [80, 0], [40, 100]]],
  8: [[...arc(50, 25, 26, 25, -45, -270), ...arc(50, 75, 30, 25, -90, 270), ...arc(50, 25, 26, 25, 90, -45)]],
  9: [[...arc(50, 30, 30, 30, -20, -360), [74, 100]]],

  // The # keeps these apart from the spelling words "down", "circle" and "square".
  '#down': [[[50, 0], [50, 100]]],
  '#across': [[[10, 50], [90, 50]]],
  '#slope': [[[82, 0], [18, 100]]],
  '#slide': [[[18, 0], [82, 100]]],
  '#plus': [[[50, 0], [50, 100]], [[8, 50], [92, 50]]],
  '#circle': [arc(50, 50, 46, 50, -60, -420)],
  '#square': [[[8, 4], [8, 100], [92, 100], [92, 4], [8, 4]]],
  '#triangle': [[[50, 0], [6, 100], [94, 100], [50, 0]]],
};

/** Other shapes schools teach. A grown-up can pick the one the child sees at school; Lexi accepts them all. */
export const STYLES = {
  __proto__: null,
  y: [{ strokes: [[[20, 40], [20, 70], ...cup, [80, 40], [80, 115], ...arc(52, 115, 28, 25, 0, 150)]], cue: 'Down, around, up, then down under the ground and curl back.' }],
  k: [{ strokes: [[[22, 0], [22, 100], [22, 66], ...arc(46, 57, 22, 17, 200, 440), [26, 74], [76, 100]]], cue: 'Tall line down, back up, a little loop, then kick out.' }],
  f: [{ strokes: [[...arc(62, 22, 22, 22, -30, -180), [40, 118], ...arc(24, 118, 16, 22, 0, 120)], [[18, 40], [64, 40]]], cue: 'Curve over, a long line down under the ground, then a line across.' }],
  q: [{ strokes: [[...around, [80, 40], [80, 134], [98, 118]]], cue: 'Go around like a c, down under the ground, then flick.' }],
  v: [{ strokes: [[[18, 40], ...arc(50, 82, 17, 18, 150, 30), [82, 40]]], cue: 'Down, around the bottom, and up.' }],
  w: [{ strokes: [[[6, 40], ...arc(28, 78, 22, 22, 180, 0), [50, 46], ...arc(72, 78, 22, 22, 180, 0), [94, 40]]], cue: 'Down, around, up, and again.' }],
  I: [{ strokes: [[[50, 0], [50, 100]]], cue: 'One tall line down.' }],
  J: [{ strokes: [[[64, 0], [64, 74], ...arc(42, 74, 22, 26, 0, 160)], [[40, 0], [88, 0]]], cue: 'Tall line down, curl back, then a hat on top.' }],
  1: [{ strokes: [[[50, 0], [50, 100]]], cue: 'One tall line down.' }],
  4: [{ strokes: [[[24, 0], [24, 52], [84, 52]], [[72, 0], [72, 100]]], cue: 'Down, across, then a tall line down.' }],
  7: [{ strokes: [[[20, 0], [80, 0], [40, 100]], [[38, 52], [76, 52]]], cue: 'Across, slide down, then a little line across.' }],
  9: [{ strokes: [[...arc(50, 30, 30, 30, -20, -360), [80, 60], ...arc(52, 72, 28, 28, 0, 130)]], cue: 'Go around, then down and curl back.' }],
};

// Some schools finish these letters with a small flick, ready for joining later.
const FLICKED = 'adhilmntu';
const flick = (strokes) =>
  strokes.map((s) => {
    const [x, y] = s.at(-1);
    return y === 100 && s.at(-2)[0] === x ? [...s.slice(0, -1), [x, 88], ...arc(x + 13, 87, 13, 13, 180, 50)] : s;
  });
/** The strokes of one letter, in the style this child is taught. */
export function strokesOf(letter, forms = {}) {
  const strokes = (forms[letter] && STYLES[letter]?.[forms[letter] - 1]?.strokes) || SHAPES[letter];
  return forms.flick && FLICKED.includes(letter) ? flick(strokes) : strokes;
}

export const SETS = {
  small: 'abcdefghijklmnopqrstuvwxyz'.split(''),
  capital: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  number: '0123456789'.split(''),
  shape: ['#down', '#across', '#slope', '#slide', '#plus', '#circle', '#square', '#triangle'],
};
export const setOf = (item) => Object.keys(SETS).find((k) => SETS[k].includes(item)) || 'word';
const SHAPE_NAMES = { '#down': 'a line down', '#across': 'a line across', '#slope': 'a slope', '#slide': 'a slide', '#plus': 'a plus', '#circle': 'a circle', '#square': 'a square', '#triangle': 'a triangle' };
/** How to say an item: "b", "capital B", "a circle", "dog". */
export const nameOf = (item) => SHAPE_NAMES[item] ?? (setOf(item) === 'capital' ? `capital ${item}` : item);

// Letters that start with the same movement are taught together. b waits until d is well known.
export const TEACHING_ORDER = [...'coadgqlituhnmrbpjkefsvwxyz', ...'LTIEFHCOGQSJUDPBRKAMNVWXYZ', ...'1024736598'];

const CUES = {
  __proto__: null,
  a: 'Go around like a c, up, then down.',
  b: 'Tall line down, back up, then around.',
  c: 'Start near the top and curve back around.',
  d: 'Go around like a c, all the way up, then down.',
  e: 'Go across the middle, then around.',
  f: 'Curve over, tall line down, then a line across.',
  g: 'Go around like a c, then down under the ground and curl back.',
  h: 'Tall line down, back up, and over the hill.',
  i: 'Short line down, then a dot.',
  j: 'Go down under the ground, curl back, then add a dot.',
  k: 'Tall line down, then kick in and kick out.',
  l: 'One tall line down.',
  m: 'Down, over a hill, then over another hill.',
  n: 'Down, back up, and over the hill.',
  o: 'Go all the way around and close it.',
  p: 'Down under the ground, back up, and around.',
  q: 'Go around like a c, then straight down under the ground.',
  r: 'Down, back up, and a little curve.',
  s: 'Curve one way, then curve the other way.',
  t: 'Tall line down, then a line across.',
  u: 'Down, around, up, then down.',
  v: 'Slide down, slide up.',
  w: 'Down, up, down, up.',
  x: 'Slide down, then cross it.',
  y: 'Short slide, then a long slide under the ground.',
  z: 'Across, slide back, across.',
  A: 'Slide down, slide down the other side, then across.',
  B: 'Tall line down. Back to the top, one bump, then another bump.',
  C: 'Start near the top and curve all the way around.',
  D: 'Tall line down. Back to the top, then one big curve.',
  E: 'Tall line down, then across at the top, the middle and the bottom.',
  F: 'Tall line down, then across at the top and the middle.',
  G: 'Curve around like a C, then a shelf in the middle.',
  H: 'Tall line down, another tall line down, then join them.',
  I: 'Tall line down, a line on top, a line at the bottom.',
  J: 'Tall line down, then curl back.',
  K: 'Tall line down, then kick in and kick out.',
  L: 'Tall line down, then across.',
  M: 'Tall line down. Back to the top, slide down, slide up, tall line down.',
  N: 'Tall line down. Back to the top, slide down, then straight up.',
  O: 'Go all the way around and close it.',
  P: 'Tall line down. Back to the top, then one bump.',
  Q: 'Go all the way around, then add a little tail.',
  R: 'Tall line down. Back to the top, one bump, then kick out.',
  S: 'Curve one way, then curve the other way.',
  T: 'Tall line down, then a line on top.',
  U: 'Down, around, and up.',
  V: 'Slide down, slide up.',
  W: 'Down, up, down, up.',
  X: 'Slide down, then cross it.',
  Y: 'Short slide in, then slide in from the other side and go down.',
  Z: 'Across, slide back, across.',
  0: 'Go all the way around and close it.',
  1: 'A little line up, then a tall line down.',
  2: 'Curve over, slide back, then across.',
  3: 'One bump, then another bump.',
  4: 'Slide down, go across, then a line down.',
  5: 'Down, around the tummy, then a hat on top.',
  6: 'Curve down, then curl around at the bottom.',
  7: 'Across, then slide down.',
  8: 'Make an s, then go back up to the start.',
  9: 'Go around, then a tall line down.',
  '#down': 'Straight down.',
  '#across': 'Straight across.',
  '#slope': 'Slide down this way.',
  '#slide': 'Slide down that way.',
  '#plus': 'A line down, then a line across.',
  '#circle': 'Go all the way around and close it.',
  '#square': 'Down, across, up, and back.',
  '#triangle': 'Slide down, go across, and back to the top.',
};
export const cueFor = (item, forms = {}) => (forms[item] && STYLES[item]?.[forms[item] - 1]?.cue) || CUES[item] || 'Write each letter, one after the other.';

// Letters and marks that turn up in names and spelling words. Lexi draws them, but only checks the letter underneath.
const WHOLE = {
  __proto__: null,
  ß: [[[24, 100], [24, 24], ...arc(43, 24, 19, 24, 180, 390), [46, 46], ...arc(46, 73, 24, 27, -90, 130)]],
  æ: [[...arc(34, 70, 24, 30, -45, -360), [58, 40], [58, 100]], [[58, 70], [106, 70], ...arc(82, 70, 24, 30, 0, -315)]],
  œ: [arc(34, 70, 24, 30, -60, -420), [[58, 70], [106, 70], ...arc(82, 70, 24, 30, 0, -315)]],
  þ: [[[20, 0], [20, 140], [20, 70], ...arc(50, 70, 30, 30, 180, 520)]],
  ð: [[...arc(50, 70, 30, 30, -45, -360), [66, 26], [40, 0]], [[42, 24], [78, 8]]],
  Æ: [[[50, 0], [6, 100]], [[50, 0], [56, 100], [102, 100]], [[50, 0], [98, 0]], [[24, 62], [54, 62]], [[54, 50], [90, 50]]],
  Œ: [arc(44, 50, 36, 50, -60, -420), [[78, 0], [78, 100]], [[78, 0], [124, 0]], [[78, 50], [116, 50]], [[78, 100], [124, 100]]],
  Þ: [[[20, 0], [20, 100]], [[20, 24], ...arc(48, 48, 28, 24, -90, 90), [20, 72]]],
};
const CROSSED = { __proto__: null, ø: ['o', [[80, 34], [20, 106]]], Ø: ['O', [[90, -6], [10, 106]]], ł: ['l', [[34, 60], [66, 42]]], Ł: ['L', [[6, 62], [44, 38]]], đ: ['d', [[60, 20], [98, 20]]], Đ: ['D', [[2, 50], [44, 50]]], Ð: ['D', [[2, 50], [44, 50]]] };
// Drawn around the middle of the letter, just above it (or below, for the last two).
const MARKS = {
  __proto__: null,
  '\u0300': [[[-10, -26], [6, -10]]],
  '\u0301': [[[10, -26], [-6, -10]]],
  '\u0302': [[[-14, -10], [0, -26], [14, -10]]],
  '\u0303': [[[-18, -12], [-10, -22], [6, -12], [16, -24]]],
  '\u0304': [[[-14, -16], [14, -16]]],
  '\u0306': [arc(0, -26, 13, 13, 170, 10)],
  '\u0307': [[[0, -18], [0, -14]]],
  '\u0308': [[[-12, -18], [-12, -14]], [[12, -18], [12, -14]]],
  '\u030a': [arc(0, -19, 9, 9, -90, -450)],
  '\u030b': [[[-2, -26], [-12, -10]], [[14, -26], [4, -10]]],
  '\u030c': [[[-14, -26], [0, -10], [14, -26]]],
  '\u0327': [[[0, 102], [2, 110], ...arc(-2, 118, 9, 8, -60, 120)]],
  '\u0328': [arc(10, 110, 10, 11, -100, -290)],
};
const EXTRA = { __proto__: null, '-': [[[0, 64], [26, 64]]], "'": [[[0, 2], [-5, 20]]], '’': [[[0, 2], [-5, 20]]] };

/**
 * A word as a list of letters: which letter it is, its strokes, and how many of those strokes are marks on top.
 * Null when any of it can't be drawn, so nobody is ever taught a name with a letter missing.
 */
export function lettersOf(text, forms = {}) {
  const out = [];
  for (const ch of text.normalize('NFC')) {
    if (/\s/.test(ch)) {
      if (out.length) out.at(-1).gap = 30;
      continue;
    }
    if (EXTRA[ch]) {
      out.push({ strokes: EXTRA[ch], marks: 0, optional: true });
      continue;
    }
    if (WHOLE[ch]) {
      out.push({ strokes: WHOLE[ch], marks: 0 });
      continue;
    }
    if (CROSSED[ch]) {
      const [letter, line] = CROSSED[ch];
      out.push({ letter, strokes: [...strokesOf(letter, forms), line], marks: 1 });
      continue;
    }
    const [letter, ...marks] = ch === 'ı' ? ['i'] : ch.normalize('NFD');
    if (letter.startsWith('#') || !SHAPES[letter] || marks.some((m) => !MARKS[m])) return null;
    const base = strokesOf(letter, forms);
    const above = marks.some((m) => m < '\u0327');
    // An accent takes the place of the dot on an i or j.
    const body = (above || ch === 'ı') && 'ij'.includes(letter) ? base.slice(0, 1) : base;
    const b = box(body);
    const lift = 'ij'.includes(letter) ? 40 : b.y0;
    const drawn = marks.flatMap((m) => MARKS[m].map((s) => s.map(([x, y]) => [x + (letter === 'i' ? 50 : (b.x0 + b.x1) / 2), y + (y > 60 ? 0 : lift)])));
    out.push({ letter, strokes: [...body, ...drawn], marks: drawn.length + (body.length < base.length ? 1 : 0) });
  }
  return out.some((l) => l.letter) ? out : null;
}
export const canWrite = (text) => !(text in {}) && !text.startsWith('#') && lettersOf(text) !== null;

const GAP = 26;
/** Strokes for one item: a letter, a shape, or a whole word laid out left to right. */
export function layout(item, forms) {
  const letters = SHAPES[item] ? [{ strokes: strokesOf(item, forms) }] : (lettersOf(item, forms) ?? []);
  let x = 0;
  const strokes = [];
  const starts = [];
  letters.forEach((l, i) => {
    const b = box(l.strokes);
    starts.push([x, x + b.x1 - b.x0]);
    l.strokes.forEach((s) => strokes.push(s.map(([px, py]) => [px - b.x0 + x, py])));
    x += b.x1 - b.x0 + (i < letters.length - 1 ? GAP + (l.gap ?? 0) : 0);
  });
  return { strokes, width: x, starts };
}

/** Evenly spaced points along a stroke, `step` units apart. */
export function resample(stroke, step = 2) {
  const out = [stroke[0]];
  let carry = 0;
  for (let i = 1; i < stroke.length; i++) {
    const [ax, ay] = stroke[i - 1];
    const [bx, by] = stroke[i];
    const d = Math.hypot(bx - ax, by - ay);
    let at = step - carry;
    for (; at <= d; at += step) out.push([ax + ((bx - ax) * at) / d, ay + ((by - ay) * at) / d]);
    carry = d - (at - step);
  }
  const last = stroke[stroke.length - 1];
  const tail = out[out.length - 1];
  if (Math.hypot(last[0] - tail[0], last[1] - tail[1]) > 0.01) out.push(last);
  return out;
}

export function box(strokes) {
  const b = { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity };
  for (const s of strokes)
    for (const [x, y] of s) {
      if (x < b.x0) b.x0 = x;
      if (x > b.x1) b.x1 = x;
      if (y < b.y0) b.y0 = y;
      if (y > b.y1) b.y1 = y;
    }
  return b;
}
export const toPoints = (stroke) => stroke.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

// What grows in the garden when a letter is learned.
const american = /^en-(US|CA)/.test(globalThis.navigator?.language ?? '');
export const NAMES = {
  a: 'apple', b: 'bee', c: 'cat', d: 'duck', e: 'egg', f: 'fish', g: 'grapes', h: 'hat', i: 'igloo', j: 'jam', k: 'kite', l: american ? 'ladybug' : 'ladybird', m: 'mushroom',
  n: 'nest', o: 'orange', p: 'pumpkin', q: 'queen', r: 'rainbow', s: 'sun', t: 'tree', u: 'umbrella', v: 'van', w: 'worm', x: 'fox', y: 'yo-yo', z: 'zebra',
};
export const saysOf = (l) => (l === 'x' ? 'x is at the end of fox' : `${l} is for ${NAMES[l]}`);
/** The letter whose picture shows this word, if there is one. */
export const pictureOf = (word) => Object.keys(NAMES).find((l) => NAMES[l] === word);
