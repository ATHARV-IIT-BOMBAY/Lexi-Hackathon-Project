import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SETS } from './letters.js';
import { backupOf, cleanChild, makeExample, planHunt, planListen, planWalk, restore, getState, record, addChild } from './store.js';

test('a new child gets five letters, and a grown-up can choose them', () => {
  const child = cleanChild({ name: 'Maya' });
  assert.deepEqual(planWalk(child), ['c', 'o', 'a', 'd', 'g']);
  assert.deepEqual(planWalk({ ...child, focus: ['s', 'b'] }), ['s', 'b', 'c', 'o', 'a']);
  assert.equal(planListen(child), null);
});
test('the example child survives a backup, and damaged files are refused or repaired', () => {
  const child = makeExample();
  assert.equal(restore(backupOf(child)), true);
  assert.equal(JSON.stringify(getState().children.at(-1).items), JSON.stringify(child.items));
  for (const bad of ['', 'nope', '{}', '{"child":{"name":5}}', '[]', 'null']) assert.equal(restore(bad), false, bad);
  const odd = cleanChild({ name: 'x', items: { a: { level: 9, tries: 'no', ink: [[1]] }, '!!': {}, b: null }, days: [3], drawings: [{}], focus: ['A'], words: [7] });
  assert.deepEqual([odd.items, odd.days, odd.drawings, odd.focus, odd.words], [{ a: { level: 0, tries: [] } }, [], [], [], []]);
});
test('hunts hold four of the letter, start with the ones mixed up, and never repeat', () => {
  const rounds = planHunt(makeExample());
  assert.equal(rounds[0].target, 'b');
  assert.equal(new Set(rounds.map((r) => r.target)).size, 3);
  for (const l of SETS.small) {
    const [r] = planHunt(cleanChild({ name: 'x', items: { [l]: { tries: [{ at: 1, ok: false, issue: 'wrong' }] } } }));
    assert.deepEqual([r.target, r.stones.length, r.stones.filter((s) => s === l).length], [l, 12, 4]);
  }
});
test('listening uses known letters, and practice days are remembered once', () => {
  const plan = planListen(makeExample());
  assert.ok(plan.length >= 4);
  addChild('Leo', 'moss');
  const { id } = getState().children.at(-1);
  record(id, 'l', 'listen', { ok: true, issue: null }, [[[0, 0], [0, 100]]]);
  record(id, 'l', 'listen', { ok: true, issue: null }, [[[0, 0], [0, 100]]]);
  const leo = getState().children.at(-1);
  assert.deepEqual([leo.items.l.level, leo.days.length], [3, 1]);
});
