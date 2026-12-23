// Recognises letters, on the tablet, with nothing sent anywhere.
// It asks one question per letter: "could this ink fairly be a b?" It learned from 7,440 letters and numbers by
// 60 people and from made-up shaky, narrow, slanted and backwards ones. See training/README.md.
import { SETS } from './letters.js';
import packed from './recogniser.weights.js';

const GRID = 8;
const DIRS = 6;
const REACH = 2.3; // how far from the middle the grid extends, in units of the letter's own spread
const FEATURES = GRID * GRID * (DIRS + 1) + 2;
const HIDDEN = 128;
const ITEMS = [...SETS.small, ...SETS.capital, ...SETS.number, ...SETS.shape];
const INDEX = Object.fromEntries(ITEMS.map((item, i) => [item, i]));

const length = (s) => {
  let n = 0;
  for (let i = 1; i < s.length; i++) n += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
  return n;
};
/** Corner to corner size of some points. */
export function extent(points) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const [x, y] of points) {
    if (x < x0) x0 = x;
    if (x > x1) x1 = x;
    if (y < y0) y0 = y;
    if (y > y1) y1 = y;
  }
  return Math.hypot(x1 - x0, y1 - y0);
}
/** Dots carry almost no line but mean a lot, so they are kept apart. */
export function splitDots(strokes) {
  const all = extent(strokes.flat());
  const dots = [];
  const lines = [];
  for (const s of strokes) (extent(s) < all * 0.17 ? dots : lines).push(s);
  return lines.length ? { lines, dots } : { lines: strokes, dots: [] };
}

/** Evens out a shaking hand: each point becomes the average of its neighbours, fewer of them towards the ends so those stay put. */
export function steady(stroke, size) {
  const n = Math.min(120, Math.max(2, Math.ceil(length(stroke) / (size * 0.02))));
  const step = length(stroke) / (n - 1);
  const even = [];
  let i = 1;
  let gone = 0;
  for (let k = 0; k < n; k++) {
    const want = k * step;
    let d = Math.hypot(stroke[i][0] - stroke[i - 1][0], stroke[i][1] - stroke[i - 1][1]);
    while (gone + d < want && i < stroke.length - 1) {
      gone += d;
      i++;
      d = Math.hypot(stroke[i][0] - stroke[i - 1][0], stroke[i][1] - stroke[i - 1][1]);
    }
    const f = d ? Math.min(1, (want - gone) / d) : 0;
    even.push([stroke[i - 1][0] + (stroke[i][0] - stroke[i - 1][0]) * f, stroke[i - 1][1] + (stroke[i][1] - stroke[i - 1][1]) * f]);
  }
  return even.map((_, k) => {
    const r = Math.min(4, k, n - 1 - k);
    let x = 0;
    let y = 0;
    for (let j = k - r; j <= k + r; j++) {
      x += even[j][0];
      y += even[j][1];
    }
    return [x / (2 * r + 1), y / (2 * r + 1)];
  });
}

/**
 * Ink as a fixed list of numbers: how much line runs in each direction in each part of the letter.
 * Size, place, stroke order and stroke direction make no difference to it.
 * once: a line gone over again counts once, and a small stroke that touches a line is part of it, not a dot.
 */
export function features(strokes, once) {
  const out = new Float32Array(FEATURES);
  const split = splitDots(strokes);
  const size = extent(split.lines.flat());
  const near = size * 0.055;
  if (once) {
    const touching = split.dots.filter((d) => split.lines.some((l) => l.some((p) => d.some((q) => Math.hypot(p[0] - q[0], p[1] - q[1]) < near))));
    split.lines.push(...touching);
    split.dots = split.dots.filter((d) => !touching.includes(d));
  }
  const lines = split.lines.filter((s) => s.length > 1 && length(s) > 0).map((s) => steady(s, size));
  const total = lines.reduce((n, s) => n + length(s), 0);
  if (!total) return out;
  const step = total / 90;
  const pieces = []; // [x, y, share of the line, direction as 0 to 1]
  let cx = 0;
  let cy = 0;
  for (const s of lines)
    for (let i = 1; i < s.length; i++) {
      const [ax, ay] = s[i - 1];
      const dx = s[i][0] - ax;
      const dy = s[i][1] - ay;
      const d = Math.hypot(dx, dy);
      if (!d) continue;
      const n = Math.ceil(d / step);
      let a = Math.atan2(dy, dx) / Math.PI;
      if (a < 0) a += 1;
      for (let k = 0; k < n; k++) {
        pieces.push([ax + (dx * (k + 0.5)) / n, ay + (dy * (k + 0.5)) / n, d / n / total, a]);
      }
    }
  if (once && pieces.length < 1500) {
    // One pass puts about 2 x near of line within reach of each piece. More than that has been gone over again.
    const passes = pieces.map(([x, y, , a]) => pieces.reduce((n, q) => n + (Math.abs(q[0] - x) < near && Math.hypot(q[0] - x, q[1] - y) < near && Math.abs(Math.cos((a - q[3]) * Math.PI)) > 0.85 ? q[2] : 0), 0) * (total / (2 * near)));
    pieces.forEach((p, i) => (p[2] /= Math.max(1, passes[i])));
    const sum = pieces.reduce((n, p) => n + p[2], 0);
    for (const p of pieces) p[2] /= sum;
  }
  for (const p of pieces) {
    cx += p[0] * p[2];
    cy += p[1] * p[2];
  }
  let xx = 0;
  let yy = 0;
  let xy = 0;
  for (const [px, py, w] of pieces) {
    xx += w * (px - cx) ** 2;
    yy += w * (py - cy) ** 2;
    xy += w * (px - cx) * (py - cy);
  }
  const spread = Math.sqrt(xx + yy) || 1;
  const cell = (v) => Math.min(GRID - 1.001, Math.max(0, ((v / spread + REACH) / (2 * REACH)) * GRID - 0.5));
  const put = (x, y, plane, w) => {
    const u = cell(x);
    const v = cell(y);
    const i = Math.floor(u);
    const j = Math.floor(v);
    const add = (gx, gy, share) => (out[(gy * GRID + gx) * (DIRS + 1) + plane] += w * share);
    add(i, j, (1 - u + i) * (1 - v + j));
    add(i + 1, j, (u - i) * (1 - v + j));
    add(i, j + 1, (1 - u + i) * (v - j));
    add(i + 1, j + 1, (u - i) * (v - j));
  };
  for (const [px, py, w, a] of pieces) {
    const d = Math.floor(a * DIRS);
    const f = a * DIRS - d;
    put(px - cx, py - cy, d % DIRS, w * (1 - f));
    put(px - cx, py - cy, (d + 1) % DIRS, w * f);
  }
  for (const s of split.dots) {
    const x = s.reduce((n, p) => n + p[0], 0) / s.length;
    const y = s.reduce((n, p) => n + p[1], 0) / s.length;
    put(x - cx, y - cy, DIRS, 0.1);
  }
  for (let i = 0; i < FEATURES - 2; i++) out[i] = Math.sqrt(out[i]) * 4;
  out[FEATURES - 2] = (Math.sqrt(xx) - Math.sqrt(yy)) / spread;
  out[FEATURES - 1] = xy / (Math.sqrt(xx * yy) + spread * spread * 0.05);
  return out;
}

/** How much two pieces of ink look alike, from 0 to 1. */
export function likeness(a, b) {
  const [x, y] = [features(a), features(b)];
  const dot = (p, q) => p.reduce((n, v, i) => n + v * q[i], 0);
  return dot(x, y) / Math.sqrt(dot(x, x) * dot(y, y) || 1);
}

let net;
function unpack(weights) {
  const bytes = Uint8Array.from(atob(weights), (c) => c.charCodeAt(0));
  let at = 0;
  const layer = (rows, cols) => {
    const scale = new Float32Array(bytes.buffer.slice(at, (at += rows * 4)));
    const bias = new Float32Array(bytes.buffer.slice(at, (at += rows * 4)));
    const whole = new Int8Array(bytes.buffer, at, rows * cols);
    at += rows * cols;
    return { bias, weight: Float32Array.from(whole, (w, i) => w * scale[Math.floor(i / cols)]) };
  };
  return [layer(HIDDEN, FEATURES), layer(ITEMS.length, HIDDEN)];
}
/** Tries other weights, for training/check.mjs. */
export const use = (weights) => (net = unpack(weights));
const pass = ({ bias, weight }, x) =>
  bias.map((b, r) => {
    let sum = b;
    for (let c = 0, i = r * x.length; c < x.length; c++, i++) if (x[c]) sum += weight[i] * x[c];
    return sum;
  });

/** How well some ink fits every item: above 0 is more yes than no, and below about -1 is a clear no. */
export function look(strokes, once) {
  net ??= unpack(packed);
  const scores = pass(net[1], pass(net[0], features(strokes, once)).map((v) => (v > 0 ? v : 0)));
  return (item) => scores[INDEX[item]];
}
