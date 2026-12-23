import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { SETS, layout } from './letters.js';
import { canSpell, dayOf, isTricky, levelOf, planHunt, planListen, planWalk, standing, stepsFor, summary, trickyOf, waitsFor, wordsFor } from './plan.js';

// A pretend browser store, so saving and reading back is really tested.
let kept = {};
let full = false;
globalThis.localStorage = {
  getItem: (k) => kept[k] ?? null,
  setItem: (k, v) => {
    if (full) throw new Error('QuotaExceededError');
    kept[k] = String(v);
  },
};
let copy = 0;
/** Opens Lexi again, as a reload would. */
const open = () => import(`./store.js?${copy++}`);
beforeEach(() => ((kept = {}), (full = false)));

const DAY = 86400000;
const ink = (item) => layout(item).strokes;
const right = { ok: true, issue: null };
const wrong = { ok: false, issue: 'wrong', saw: 'd' };
/** A child whose letters are at some level, last written `ago` days ago. */
const child = (items = {}, more = {}) => ({
  name: 'Maya', items: {}, words: [], focus: [], lang: 'en', drawings: [], checks: [], days: [], forms: {}, ...more,
  ...{ items: Object.fromEntries(Object.entries(items).map(([k, v]) => [k, typeof v === 'number' ? { level: v, tries: [{ at: Date.now() - DAY, step: v > 2 ? 'memory' : 'copy', ok: true, issue: null }] } : v])) },
});
const tries = (...oks) => oks.map((ok, i) => ({ at: Date.now() - (oks.length - i) * 1000, step: 'memory', ...(ok ? right : wrong) }));

test('what a child writes is saved and is there after opening again', async () => {
  const a = await open();
  a.addChild({ name: ' Maya ', shell: 'moss', lefty: true });
  const { id } = a.getState().children[0];
  a.record(id, 'b', 'trace', right);
  a.record(id, 'b', 'copy', wrong, ink('d'));
  a.record(id, 'b', 'copy', right, ink('b'));
  const [maya] = (await open()).getState().children;
  assert.deepEqual([maya.name, maya.shell, maya.lefty, maya.days], ['Maya', 'moss', true, [dayOf()]]);
  const { level, tries: all, first, good, miss } = maya.items.b;
  assert.deepEqual([level, all.map((t) => t.ok)], [2, [true, false, true]]);
  assert.deepEqual(first.ink, miss.ink, 'the first try is kept, right or not');
  assert.notDeepEqual(good.ink, miss.ink);
});
test('a wrong try never raises the level, and only 60 tries are kept', async () => {
  const a = await open();
  a.addChild({ name: 'Leo' });
  const { id } = a.getState().children[0];
  for (let i = 0; i < 70; i++) a.record(id, 'b', 'memory', wrong, ink('d'));
  assert.deepEqual([a.getState().children[0].items.b.level, a.getState().children[0].items.b.tries.length], [0, 60]);
  a.record(id, 'cat', 'memory', { ok: true, issue: 'compare' }, ink('cat'));
  assert.equal(a.getState().children[0].items.cat.level, 2, '"they match" is not the same as Lexi reading it');
});
test('a full tablet is noticed, not hidden', async () => {
  const a = await open();
  a.addChild({ name: 'Maya' });
  full = true;
  a.record(a.getState().children[0].id, 'l', 'copy', right, ink('l'));
  assert.equal(a.getState().unsaved, true);
  assert.equal(a.getState().children[0].items.l.level, 2, 'the visit goes on');
  full = false;
  a.setSound(false);
  assert.equal(a.getState().unsaved, false);
});
test('one damaged child does not take the others along, and an unreadable store is put aside', async () => {
  kept['lexi.v2'] = JSON.stringify({ children: [{ name: 'Ann', items: { a: { level: 3, tries: [] } } }, { name: 'Ben', drawings: [{ id: 'x', lines: 'x' }], items: 7 }, { name: 5 }, null] });
  const { getState } = await open();
  assert.deepEqual(getState().children.map((c) => c.name), ['Ann', 'Ben']);
  for (const c of getState().children) assert.ok(planWalk(c).length, 'every screen can still plan for them');
  kept['lexi.v2'] = '{"children":[{"name":"Ann"';
  const b = await open();
  b.addChild({ name: 'New' });
  assert.match(kept['lexi.v2.unreadable'], /Ann/);
});
test('names that are built into JavaScript are only names', async () => {
  const a = await open();
  for (const name of ['constructor', 'toString', '__proto__', '小明', '🙂']) {
    a.addChild({ name });
    const c = a.getState().children.at(-1);
    assert.equal(c.name, name);
    assert.ok(!wordsFor(c).includes(name) && planWalk(c).length === 3);
  }
});
test('removing one child leaves the others', async () => {
  const a = await open();
  a.addChild({ name: 'Maya' });
  a.addChild({ name: 'Leo' });
  a.removeChild(a.getState().children[0].id);
  assert.deepEqual([a.getState().children.map((c) => c.name), a.getState().activeId], [['Leo'], a.getState().children[0].id]);
});
test('copies: everyone at once, replace or keep both, and nothing strange gets in', async () => {
  const a = await open();
  a.addExample();
  a.addChild({ name: 'Leo' });
  const text = a.backupOf(a.getState().children);
  const back = a.readBackup(text);
  assert.equal(JSON.stringify(back), JSON.stringify(a.getState().children));
  a.restore(back, true);
  assert.equal(a.getState().children.length, 2);
  a.restore(back, false);
  assert.equal(new Set(a.getState().children.map((c) => c.id)).size, 4);
  for (const bad of ['', 'nope', '{}', '[]', 'null', '{"child":{"name":5}}', '{"children":[{}]}']) assert.equal(a.readBackup(bad), null, bad);
  assert.equal(a.readBackup('{"child":{"name":"Old","shell":"x","items":{"a":{"level":9,"tries":"no","good":{"at":1,"ink":[[1]]}},"!!":{}}}}')[0].items.a.level, 0);
});
test('the example child shows every part of Lexi, and b opens where there is something to write', async () => {
  const sam = (await open()).makeExample();
  assert.equal(sam.example, true);
  assert.deepEqual(trickyOf(sam), ['b']);
  assert.ok(planWalk(sam).includes('b') && planListen(sam) && sam.checks.length === 2);
  assert.deepEqual([summary(sam.items.b).note, summary(sam.items.b).standing], ['looks like d', 'tricky']);
  assert.equal(stepsFor(sam, 'b')[0], 'copy');
  assert.ok(Object.values(sam.items).some((e) => standing(e) === 'steady'));
});

test('the first walk is short, later ones grow, and a grown-up can choose anything', () => {
  assert.deepEqual(planWalk(child()), ['c', 'o', 'a']);
  assert.deepEqual(planWalk(child({ c: 3, o: 3, a: 3 })), ['c', 'd', 'g', 'q', 'l']);
  const chosen = planWalk(child({ c: 3 }, { focus: ['S', '5', 'Maya'] }));
  assert.deepEqual(chosen.slice(0, 3), ['S', '5', 'Maya']);
});
test('words come in as soon as their letters are known', () => {
  const some = child({ c: 3, o: 3, a: 3, d: 3, g: 3 });
  assert.ok(canSpell(some, 'dog') && !canSpell(some, 'cat'));
  assert.equal(planWalk(some).length, 5);
  assert.ok(['go', 'dad', 'dog'].includes(planWalk(some).at(-1)));
  const everything = child(Object.fromEntries([...SETS.small, ...SETS.capital, ...SETS.number].map((l) => [l, 3])));
  assert.equal(planWalk(everything).filter((i) => i.length > 1).length, 2);
  assert.ok(planWalk(child(Object.fromEntries(SETS.small.map((l) => [l, 3])))).some((i) => SETS.capital.includes(i)), 'then capitals');
});
test('what keeps going wrong comes back with full help', () => {
  const c = child({ c: 3, B: { level: 3, tries: tries(true, false, false) } });
  assert.ok(isTricky(c.items.B) && planWalk(c).includes('B'));
  assert.deepEqual(stepsFor(c, 'B'), ['watch', 'trace', 'copy', 'memory']);
  assert.deepEqual([stepsFor(c, 'x').length, stepsFor(c, 'c'), stepsFor(c, '#circle').length], [4, ['listen'], 4]);
});
test('b waits while d is tricky, so they are never practised together', () => {
  const both = child({ c: 3, d: { level: 2, tries: tries(false, false) }, b: { level: 2, tries: tries(false, false) } });
  assert.equal(waitsFor(both, 'b'), 'd');
  assert.ok(planWalk(both).includes('d') && !planWalk(both).includes('b'));
  assert.ok(planWalk({ ...both, focus: ['b'] }).includes('b'), 'unless a grown-up says so');
});
test('steady means from memory on three different days', () => {
  const on = (...days) => ({ level: 3, tries: days.map((d) => ({ at: Date.now() - d * DAY, step: 'listen', ok: true, issue: null })) });
  assert.deepEqual([standing(undefined), standing(on(0, 0, 0)), standing(on(5, 3, 0)), standing({ level: 1, tries: [{ at: 1, step: 'trace', ok: true }] })], ['new', 'known', 'steady', 'learning']);
});
test('the report shows change, and says when letters float or are too small', () => {
  const c = child({ a: { level: 3, tries: [...tries(false, false, false, false, true), ...tries(true, true, true, true, true)] } });
  assert.deepEqual([summary(c.items.a).first, summary(c.items.a).last], [{ right: 1, of: 5 }, { right: 5, of: 5 }]);
  const floats = { level: 3, tries: tries(true, true, true).map((t) => ({ ...t, issue: 'high' })) };
  assert.deepEqual([summary(floats).note, summary(floats).noteTimes], ['floats above the line', '3 of the last 3']);
});
test('a walk lasts the day and can be picked up again', async () => {
  const a = await open();
  a.addChild({ name: 'Maya' });
  const { id } = a.getState().children[0];
  assert.deepEqual(a.beginWalk(id), ['c', 'o', 'a']);
  a.record(id, 'c', 'memory', right, ink('c'));
  a.walked(id, 'c');
  assert.deepEqual(a.beginWalk(id), ['o', 'a']);
  a.walked(id, 'o');
  a.walked(id, 'a');
  assert.deepEqual(a.walkOf(a.getState().children[0]).left, []);
  assert.ok(a.beginWalk(id, true).length > 3, 'one more, if the child wants to');
});
test('a check records what was known and never punishes a skipped letter', async () => {
  const a = await open();
  a.addChild({ name: 'Maya' });
  const { id } = a.getState().children[0];
  a.saveCheck(id, { a: { ink: ink('a'), result: right }, b: { ink: ink('d'), result: wrong }, z: { ink: [], result: wrong } });
  const [maya] = a.getState().children;
  assert.deepEqual([maya.checks[0].right, Object.keys(maya.checks[0].ink), levelOf(maya, 'a'), levelOf(maya, 'z'), 'z' in maya.items], [['a'], ['a', 'b'], 2, 0, false]);
});
test('hunts hold four of the letter and only use lookalikes the child has met', () => {
  for (const l of SETS.small) {
    const [r] = planHunt(child({ [l]: { level: 1, tries: [{ at: 1, step: 'copy', ok: false, issue: 'wrong', saw: 'x' }] } }));
    assert.deepEqual([r.target, r.stones.length, r.stones.filter((s) => s === l).length], [l, 12, 4]);
  }
  const fresh = planHunt(child());
  assert.deepEqual(fresh.map((r) => r.target), ['c', 'o', 'a']);
  assert.ok(!fresh.some((r) => r.stones.some((s) => s !== r.target && 'aoce'.includes(s))));
  const mixed = planHunt(child({ b: { level: 2, tries: tries(false) }, d: 3 }));
  assert.ok(mixed[0].target === 'b' && mixed[0].stones.includes('d'));
});
test('listening waits for three letters', () => {
  assert.equal(planListen(child({ c: 2, o: 2 })), null);
  assert.ok(planListen(child({ c: 2, o: 2, a: 2, d: 2, g: 2 })).some((i) => i.length > 1));
  assert.ok(planListen(child({ c: 2, o: 2, a: 2, d: 2, g: 2 }), false).every((i) => i.length === 1));
});
