// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SETS, SHAPES, layout } from './letters.js';
import { judge } from './judge.js';

const all = Object.values(SETS).flat();
const ink = (item) => layout(item).strokes;
// A repeatable wobble, roughly what a careful child's line looks like.
const wobble = (strokes, seed, amount = 4) =>
  strokes.map((s, k) => s.map(([x, y], i) => [x + amount * Math.sin(i * 0.9 + seed + k), y + amount * Math.cos(i * 0.7 + seed * 2)]));

test('every letter, number and shape written properly passes', () => {
  for (const item of all) assert.deepEqual(judge(item, ink(item)), { ok: true, issue: null }, item);
});
test('wobbly but correct writing still passes', () => {
  const missed = all.flatMap((item) => [1, 2, 3].filter((s) => !judge(item, wobble(ink(item), s)).ok).map((s) => `${item}${s}:${JSON.stringify(judge(item, wobble(ink(item), s)))}`));
  assert.deepEqual(missed, []);
});
test('reversals are caught and named', () => {
  for (const [want, wrote] of ['bd', 'db', 'pq', 'qp', 'bp', 'pb', 'dq', 'nh', 'hn', 'nu', 'un', 'ao', 'ad'].map((s) => [...s]))
    assert.deepEqual(judge(want, ink(wrote)), { ok: false, issue: 'wrong', saw: wrote }, `${want} written as ${wrote}`);
});
test('mirrored letters are not accepted', () => {
  for (const item of [...'acegjkrszBCDEFGJKLNPRS23457'.split('')]) {
    const m = ink(item).map((s) => s.map(([x, y]) => [-x, y]));
    assert.equal(judge(item, m).ok, false, item);
  }
});
test('strokes made backwards are caught', () => {
  for (const item of 'abcdeghlmnopqrsuvwz'.split('')) {
    const r = judge(item, ink(item).map((s) => [...s].reverse()));
    assert.ok(['start', 'direction'].includes(r.issue), `${item} ${JSON.stringify(r)}`);
  }
});
test('strokes in the wrong order are caught', () => {
  for (const item of ['t', 'f', 'A', 'H', 'k']) assert.equal(judge(item, [...ink(item)].reverse()).issue, 'order', item);
});
test('left-handers may pull cross-lines right to left', () => {
  const t = [SHAPES.t[0], [...SHAPES.t[1]].reverse()];
  assert.equal(judge('t', t).ok, false);
  assert.equal(judge('t', t, { lefty: true }).ok, true);
});
test('size and position give a tip but still count', () => {
  const at = (f) => ink('a').map((s) => s.map(f));
  assert.deepEqual(judge('a', at(([x, y]) => [x / 2, 100 + (y - 100) / 2])), { ok: true, issue: 'small' });
  assert.deepEqual(judge('a', at(([x, y]) => [x, y - 35])), { ok: true, issue: 'line' });
});
test('scribbles and words', () => {
  const scribble = [Array.from({ length: 80 }, (_, i) => [50 + 45 * Math.sin(i * 1.7), 50 + 45 * Math.cos(i * 2.3)])];
  for (const item of ['a', 'b', 'S', 'cat']) assert.equal(judge(item, scribble).issue, 'shape', item);
  assert.equal(judge('cat', wobble(ink('cat'), 1)).ok, true);
  assert.equal(judge('cat', ink('dog')).ok, false);
});
