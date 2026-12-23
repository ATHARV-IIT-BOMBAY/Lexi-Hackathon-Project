// Makes examples for the recogniser to learn from.
// node training/data.mjs <file to write> <how many> <seed> <writers: trn | tst | all>
//
// Each example is some ink, turned into numbers by features() in src/recogniser.js, and an answer for every item:
// 1 = this is a fair one, 0 = this is not one, 255 = don't hold it against anyone (a big C and a small c look the same).
import fs from 'node:fs';
import { SETS, box, resample, setOf } from '../src/letters.js';
import { features, splitDots } from '../src/recogniser.js';
import { allForms } from './forms.mjs';
import { readUji } from './uji.mjs';

const ITEMS = [...SETS.small, ...SETS.capital, ...SETS.number, ...SETS.shape];
const INDEX = Object.fromEntries(ITEMS.map((c, i) => [c, i]));

// Items from different sets that look the same once size is ignored.
const SAME = ['c C', 'o O 0 #circle', 's S 5', 'v V', 'w W', 'x X #plus', 'z Z 2', 'p P', 'k K', 'u U V', 'j J', 'm M', 'l I 1 #down #slope #slide', 'y Y 4', '9 q g', '6 b G', 't #plus', 'T #plus', 'i 1 I', '0 D', 'r 7', 'B 8'].map((s) => s.split(' '));
const alike = (a, b) => setOf(a) !== setOf(b) && SAME.some((g) => g.includes(a) && g.includes(b));

/** Repeatable random numbers. */
function random(seed) {
  let a = seed >>> 0;
  const u = () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const n = () => Math.sqrt(-2 * Math.log(1 - u())) * Math.cos(2 * Math.PI * u());
  return { u, n, int: (k) => Math.floor(u() * k), pick: (xs) => xs[Math.floor(u() * xs.length)], near: (spread, most) => Math.max(-most, Math.min(most, n() * spread)) };
}

const length = (s) => s.slice(1).reduce((t, p, i) => t + Math.hypot(p[0] - s[i][0], p[1] - s[i][1]), 0);
const piece = (s, from, to) => {
  const p = resample(s, Math.max(length(s) / 60, 0.01));
  return p.slice(Math.floor(from * (p.length - 1)), Math.ceil(to * (p.length - 1)) + 1);
};

/** Writes the same thing again with an unsteady hand: leaning, squeezed, wobbly, parts drifting apart, ends short or long. */
function again(strokes, r, amount) {
  const b = box(strokes);
  const size = Math.max(b.x1 - b.x0, b.y1 - b.y0, 1);
  const [mx, my] = [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2];
  const turn = (r.near(5, 14) * Math.PI) / 180;
  const lean = r.near(0.14, 0.38);
  const wide = Math.exp(r.near(0.24, 0.66));
  const bends = Array.from({ length: 3 }, () => [r.n() * 0.7, r.n() * 0.7, r.u() * 6.3, r.n() * 0.03 * size * (0.3 + amount), r.n() * 0.03 * size * (0.3 + amount)]);
  return strokes.map((stroke) => {
    let p = resample(stroke, size / 40);
    if (length(p) > size * 0.25) {
      p = piece(p, r.u() < 0.4 ? r.u() * 0.07 * (0.5 + amount) : 0, 1 - (r.u() < 0.4 ? r.u() * 0.09 * (0.5 + amount) : 0));
      if (r.u() < 0.25) {
        const [a, z] = [p.at(-4) ?? p[0], p.at(-1)];
        const k = r.u() * 2.2;
        p.push([z[0] + (z[0] - a[0]) * k, z[1] + (z[1] - a[1]) * k]);
      }
    }
    const [ox, oy] = [r.n() * 0.022 * size * (0.4 + amount), r.n() * 0.022 * size * (0.4 + amount)];
    const [f1, f2, q1, q2] = [3 + r.u() * 12, 3 + r.u() * 12, r.u() * 6.3, r.u() * 6.3];
    const tremor = (r.u() < 0.25 ? 0.075 : 0.02) * size * amount * r.u();
    return p.map(([x, y], i) => {
      const u = (x - mx) * wide - lean * (y - my);
      const v = y - my;
      const X = Math.cos(turn) * u - Math.sin(turn) * v;
      const Y = Math.sin(turn) * u + Math.cos(turn) * v;
      let [dx, dy] = [ox, oy];
      for (const [fx, fy, at, ax, ay] of bends) {
        const t = (6.283 * (fx * X + fy * Y)) / size + at;
        dx += ax * Math.sin(t);
        dy += ay * Math.cos(t);
      }
      return [X + dx + tremor * Math.sin((f1 * i) / 6 + q1), Y + dy + tremor * Math.sin((f2 * i) / 6 + q2)];
    });
  });
}

function scribble(r) {
  return Array.from({ length: 1 + r.int(3) }, () => {
    const [cx, cy] = [r.n() * 20, r.n() * 20];
    const kind = r.int(4);
    if (kind === 0) {
      let [x, y, a, da] = [cx, cy, r.u() * 6.3, 0];
      return Array.from({ length: 60 + r.int(120) }, () => {
        da = da * 0.8 + r.n() * 0.35;
        a += da + (Math.hypot(x - cx, y - cy) > 55 ? 2.4 : 0);
        return [(x += Math.cos(a) * 5), (y += Math.sin(a) * 5)];
      });
    }
    if (kind === 1) {
      const [m, w, h, tilt] = [5 + r.int(9), 60 + r.u() * 50, 40 + r.u() * 60, r.u() * 3.1];
      return Array.from({ length: m + 1 }, (_, i) => {
        const u = (i % 2 ? 0.5 : -0.5) * w + r.n() * 7;
        const v = (i / m - 0.5) * h + r.n() * 4;
        return [u * Math.cos(tilt) - v * Math.sin(tilt), u * Math.sin(tilt) + v * Math.cos(tilt)];
      });
    }
    if (kind === 2) {
      const [turns, grows, drift] = [2.2 + r.u() * 4, r.u() < 0.6, r.n() * 6];
      return Array.from({ length: Math.ceil(turns * 26) }, (_, i) => {
        const t = i / 26;
        const R = grows ? 6 + (t / turns) * 44 : 34 + r.n() * 3;
        return [Math.cos(t * 6.283) * R + drift * t, Math.sin(t * 6.283) * R * (0.7 + 0.2 * r.u())];
      });
    }
    return Array.from({ length: 6 + r.int(8) }, () => [r.n() * 32, r.n() * 32]);
  });
}

const flip = (strokes, kx, ky) => strokes.map((s) => s.map(([x, y]) => [x * kx, y * ky]));
const MIRRORS = { b: 'd', d: 'b', p: 'q', q: 'p' };
const ONE_WAY = [...'acefgjkrsyzBCDEFGJKLNPRSZ2345679'];
const UPSIDE_DOWN = { b: 'q', q: 'b', d: 'p', p: 'd', n: 'u', u: 'n', m: 'w', w: 'm', 6: '9', 9: '6' };
const NEEDS_EVERY_PART = [...'tfxkAHEFTQ4BDPRKXY'];
const NEEDS_BOTH_ENDS = [...'abcdeghjkmnopqrsuvwxyzABCDEFGHJKLMNOPQRSUVWXYZ023456789', '#circle', '#square', '#triangle', '#plus'];
const height = (c) => ('gjpqyacemnorsuvwxz'.includes(c) ? [40, 'gjpqy'.includes(c) ? 100 : 60] : [0, 100]);

function example(r, real) {
  const answer = new Uint8Array(ITEMS.length);
  const source = (c) => (real[c]?.length && r.u() < 0.6 ? r.pick(real[c]) : r.pick(allForms(c)));
  const is = (c) => ITEMS.forEach((o, i) => (answer[i] = o === c ? 1 : alike(c, o) ? 255 : 0));
  const isNot = (...cs) => ITEMS.forEach((o, i) => (answer[i] = cs.some((c) => o === c || alike(c, o)) ? 0 : 255));
  const kind = r.u();
  const amount = r.u();

  if (kind < 0.73) {
    const c = r.pick(ITEMS);
    is(c);
    return { ink: again(source(c), r, amount), answer };
  }
  if (kind < 0.82) {
    const c = r.u() < 0.4 ? r.pick([...'bdpq']) : r.pick(ONE_WAY);
    if (MIRRORS[c]) is(MIRRORS[c]);
    else isNot(c);
    return { ink: again(flip(source(c), -1, 1), r, amount), answer };
  }
  if (kind < 0.85) {
    const c = r.pick(Object.keys(UPSIDE_DOWN));
    isNot(c);
    answer[INDEX[UPSIDE_DOWN[c]]] = 1;
    return { ink: again(flip(source(c), -1, -1), r, amount * 0.6), answer };
  }
  if (kind < 0.885) return { ink: scribble(r), answer };
  if (kind < 0.915) {
    // Two letters side by side are not one letter.
    const pair = [r.pick([...SETS.small, ...SETS.small, ...SETS.capital]), r.pick(SETS.small)];
    if (r.u() < 0.5) pair.reverse();
    let x = 0;
    const ink = pair.flatMap((c) => {
      const s = again(source(c), r, amount * 0.7);
      const b = box(s);
      const [top, tall] = height(c);
      const k = tall / Math.max(b.y1 - b.y0, 1);
      const put = s.map((t) => t.map(([px, py]) => [(px - b.x0) * k + x, (py - b.y0) * k + top]));
      x = box(put).x1 + 5 + r.u() * 26;
      return put;
    });
    isNot(...pair);
    return { ink, answer };
  }
  if (kind < 0.955) {
    // One part missing.
    const c = r.pick(NEEDS_EVERY_PART);
    let { lines } = splitDots(source(c));
    if (lines.length < 2) lines = r.pick(allForms(c).map((f) => splitDots(f).lines).filter((l) => l.length > 1));
    const drop = 'kKPBDR'.includes(c) ? 1 + r.int(lines.length - 1) : r.int(lines.length);
    if (length(lines[drop]) < 0.12 * lines.reduce((n, s) => n + length(s), 0)) return example(r, real);
    isNot(c);
    return { ink: again(lines.filter((_, i) => i !== drop), r, amount * 0.7), answer };
  }
  // Stopped half way, or begun half way.
  const c = r.pick(NEEDS_BOTH_ENDS);
  const { lines } = splitDots(source(c));
  const fromEnd = r.u() < 0.7;
  let cut = (0.36 + r.u() * 0.3) * lines.reduce((n, s) => n + length(s), 0);
  const keep = [];
  for (const s of fromEnd ? [...lines].reverse() : lines) {
    const n = length(s);
    if (cut >= n) cut -= n;
    else {
      keep.push(cut > 0 ? (fromEnd ? piece(s, 0, 1 - cut / n) : piece(s, cut / n, 1)) : s);
      cut = 0;
    }
  }
  if (!keep.length) return example(r, real);
  isNot(c);
  return { ink: again(keep, r, amount * 0.6), answer };
}

const [file, count, seed, writers] = process.argv.slice(2);
const real = {};
for (const s of await readUji()) if (s.letter in INDEX && (writers === 'all' || s.writer.startsWith(writers))) (real[s.letter] ??= []).push(s.strokes);
const r = random(Number(seed));
const inputs = fs.openSync(`${file}.x`, 'w');
const answers = fs.openSync(`${file}.y`, 'w');
for (let i = 0; i < Number(count); i++) {
  const e = example(r, real);
  fs.writeSync(inputs, new Uint8Array(features(e.ink).buffer));
  fs.writeSync(answers, e.answer);
}
