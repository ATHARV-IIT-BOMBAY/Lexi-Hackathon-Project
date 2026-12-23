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

export const SHAPES = {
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
  u: [[[20, 40], [20, 70], ...arc(50, 70, 30, 30, 180, 0), [80, 40], [80, 100]]],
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

  down: [[[50, 0], [50, 100]]],
  across: [[[10, 50], [90, 50]]],
  slope: [[[82, 0], [18, 100]]],
  slide: [[[18, 0], [82, 100]]],
  plus: [[[50, 0], [50, 100]], [[8, 50], [92, 50]]],
  circle: [arc(50, 50, 46, 50, -60, -420)],
  square: [[[8, 4], [8, 100], [92, 100], [92, 4], [8, 4]]],
  triangle: [[[50, 0], [6, 100], [94, 100], [50, 0]]],
};

export const SETS = {
  small: 'abcdefghijklmnopqrstuvwxyz'.split(''),
  capital: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split(''),
  number: '0123456789'.split(''),
  shape: ['down', 'across', 'slope', 'slide', 'plus', 'circle', 'square', 'triangle'],
};
export const setOf = (item) => Object.keys(SETS).find((k) => SETS[k].includes(item)) || 'word';

// Letters that start with the same movement are taught together.
export const TEACHING_ORDER = 'coadgqlituhnmrbpjkefsvwxyz'.split('');

export const CUES = {
  a: 'Go around like a c, up, then down.',
  b: 'Tall line down, back up, then around.',
  c: 'Start near the top and curve back around.',
  d: 'Go around like a c, all the way up, then down.',
  e: 'Go across the middle, then around.',
  f: 'Curve over, tall line down, then a line across.',
  g: 'Go around like a c, then down and hook under the ground.',
  h: 'Tall line down, back up, and over the hill.',
  i: 'Short line down, then a dot.',
  j: 'Down under the ground, hook, then a dot.',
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
};
export const cueFor = (item) =>
  CUES[item] || (setOf(item) === 'word' ? 'Write each letter, one after the other.' : 'Start at the first dot and follow the trail.');

const plain = (text) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ß/g, 'ss');
export const canWrite = (text) => [...plain(text)].some((c) => SHAPES[c]);

const GAP = 26;
/** Strokes for one item: a letter, a shape name, or a whole word laid out left to right. */
export function layout(item) {
  const chars = SHAPES[item] ? [item] : [...plain(item)].filter((c) => SHAPES[c]);
  let x = 0;
  const strokes = [];
  chars.forEach((c, i) => {
    const xs = SHAPES[c].flat().map((p) => p[0]);
    const min = Math.min(...xs);
    SHAPES[c].forEach((s) => strokes.push(s.map(([px, py]) => [px - min + x, py])));
    x += Math.max(...xs) - min + (i < chars.length - 1 ? GAP : 0);
  });
  return { strokes, width: x };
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

export const box = (strokes) => {
  const xs = strokes.flat().map((p) => p[0]);
  const ys = strokes.flat().map((p) => p[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) };
};
export const toPoints = (stroke) => stroke.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(' ');

// What grows in the garden when a letter is learned.
export const NAMES = {
  a: 'apple', b: 'bee', c: 'cat', d: 'duck', e: 'egg', f: 'fish', g: 'grapes', h: 'hat', i: 'igloo', j: 'jam', k: 'kite', l: 'ladybird', m: 'mushroom',
  n: 'nest', o: 'orange', p: 'pumpkin', q: 'queen', r: 'rainbow', s: 'sun', t: 'tree', u: 'umbrella', v: 'van', w: 'worm', x: 'fox', y: 'yo-yo', z: 'zebra',
};
export const saysOf = (l) => (l === 'x' ? 'x is at the end of fox' : `${l} is for ${NAMES[l]}`);
