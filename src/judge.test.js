// Run with: npm test
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SETS, SHAPES, STYLES, layout } from './letters.js';
import { judge, tipFor } from './judge.js';

const letters = [...SETS.small, ...SETS.capital, ...SETS.number];
const all = Object.values(SETS).flat();
const ink = (item, forms) => layout(item, forms).strokes;
const move = (strokes, f) => strokes.map((s) => s.map(([x, y]) => f(x, y)));
// A repeatable unsteady hand: slow drift plus a quick shake.
const shaky = (strokes, seed, drift = 4, shake = 1.5) =>
  strokes.map((s, k) =>
    s.flatMap((p, i) => {
      const q = s[i + 1] ?? p;
      return [0, 0.25, 0.5, 0.75].map((f) => {
        const t = (i + f) * 0.8 + seed * 3 + k;
        return [p[0] + (q[0] - p[0]) * f + drift * Math.sin(t * 0.7) + shake * Math.sin(t * 9), p[1] + (q[1] - p[1]) * f + drift * Math.cos(t * 0.6) + shake * Math.cos(t * 8)];
      });
    }),
  );
const missed = (list) => assert.deepEqual(list.filter(Boolean), []);

test('every letter, number and shape written properly passes without a tip', () => {
  missed(all.map((item) => JSON.stringify(judge(item, ink(item))) !== '{"ok":true,"issue":null}' && item));
});
test('so does every other shape a school may teach', () => {
  missed(Object.entries(STYLES).flatMap(([item, styles]) => styles.map((_, i) => !judge(item, ink(item, { [item]: i + 1 }), { forms: { [item]: i + 1 } }).ok && item)));
  missed([...'adhilmntu'].map((item) => !judge(item, ink(item, { flick: true })).ok && item));
});
test('shaky, narrow, wide, slanted, tiny and huge writing passes', () => {
  missed(letters.flatMap((item) => [1, 2, 3].map((seed) => !judge(item, shaky(ink(item), seed)).ok && `${item} shaky`)));
  for (const [name, f] of Object.entries({ narrow: (x, y) => [x * 0.6, y], wide: (x, y) => [x * 1.5, y], left: (x, y) => [x + y * 0.3, y], right: (x, y) => [x - y * 0.3, y], tiny: (x, y) => [x * 0.3, y * 0.3], huge: (x, y) => [x * 2, y * 2] }))
    missed(letters.map((item) => !judge(item, move(ink(item), f)).ok && `${item} ${name}`));
});
test('no letter passes for another, however it is written', () => {
  const lookSame = (a, b) => ['17', '71'].includes(a + b);
  missed(
    ['small', 'capital', 'number'].flatMap((set) =>
      SETS[set].flatMap((asked) => SETS[set].flatMap((wrote) => (asked === wrote ? [] : [judge(asked, ink(wrote)).ok && `${wrote} for ${asked}`, !lookSame(asked, wrote) && judge(asked, shaky(ink(wrote), 1, 3)).ok && `shaky ${wrote} for ${asked}`]))),
    ),
  );
});
test('reversals are caught and named', () => {
  for (const [asked, wrote] of ['bd', 'db', 'pq', 'qp', 'bp', 'dq', 'nu', 'un', 'nh', 'mw', 'wm', 'ao', 'ad'].map((s) => [...s])) {
    const r = judge(asked, shaky(ink(wrote), 2, 3));
    assert.deepEqual([r.ok, r.issue, r.saw], [false, 'wrong', wrote], `${wrote} for ${asked}`);
  }
  assert.equal(tipFor('b', { issue: 'wrong', saw: 'd' }), 'That looks like d. Watch how b goes.');
  for (const item of 'aceghksfrz23567SEBCKR') assert.equal(judge(item, move(ink(item), (x, y) => [-x, y])).issue, 'flipped', item);
});
test('a round part that is a little low does not turn an a into a d', () => {
  const low = (item, top) => move(ink(item), (x, y) => [x, y < top ? y : 100 - (100 - y) * 0.8]); // everything but the top of the stick is lower
  for (const care of ['gentle', 'usual']) assert.equal(judge('a', [[...low('a', 0)[0].slice(0, -2), [80, 40], [80, 100]]], { care }).ok, true, care);
  assert.equal(judge('a', ink('d')).saw, 'd');
  assert.equal(judge('a', move(ink('d'), (x, y) => [x * 0.6, 100 - (100 - y) * 0.6])).saw, 'd', 'even a small one');
  assert.equal(judge('n', ink('h')).saw, 'h');
});
test('a big letter for a small one is pointed out', () => {
  for (const item of 'abdefghnqrt') {
    const r = judge(item, ink(item.toUpperCase()));
    assert.equal(r.ok, false, item);
  }
  assert.equal(tipFor('a', judge('a', ink('A'))), 'That looks like a big A. Watch how a goes.');
  assert.equal(judge('c', ink('C')).issue, 'big');
  assert.equal(judge('C', ink('c')).issue, 'small');
});
test('a forgotten part is asked for, not failed as another letter', () => {
  for (const item of ['i', 'j', 't', 'f', 'x', 'A', 'E', 'H', 'T']) {
    const r = judge(item, ink(item).slice(0, -1));
    assert.equal(r.issue, 'part', item);
    assert.equal(judge(item, [...ink(item).slice(0, -1), r.part]).ok, true, item);
  }
});
test('a line across makes it a t or an f, never an l, however short it is', () => {
  const stem = [[50, 0], [50, 100]];
  for (const bar of [[[44, 40], [58, 40]], [[30, 38], [70, 41]]]) assert.equal(judge('l', [stem, bar]).ok, false);
  assert.equal(judge('t', [stem, [[42, 38], [60, 38]]]).ok, true);
});
test('palms and stray taps are ignored, but one lone dot is not a letter', () => {
  for (const tap of [[-60, 90], [170, 130], [150, 20], [50, 160]])
    missed(letters.flatMap((item) => [[[tap], ...ink(item)], [...ink(item), [tap]]].map((s) => !judge(item, s).ok && `${item} ${tap}`)));
  for (const item of all) assert.equal(judge(item, [[[50, 50], [51, 52]]]).issue, 'tiny');
  assert.equal(judge('a', []).issue, 'tiny');
});
test('scribbles are never praised and never given a letter name they do not have', () => {
  const scribble = [Array.from({ length: 80 }, (_, i) => [50 + 45 * Math.sin(i * 1.7), 50 + 45 * Math.cos(i * 2.3)])];
  for (const item of [...letters, 'cat']) assert.deepEqual(judge(item, scribble), { ok: false, issue: item === 'cat' ? 'compare' : 'shape' }, item);
});
test('a gentler setting, and trying for longer, both make Lexi more forgiving', () => {
  for (const [item, seed, drift] of [['b', 3, 15], ['d', 5, 11], ['h', 1, 15], ['n', 3, 11]]) {
    const wild = shaky(ink(item), seed, drift);
    assert.deepEqual([judge(item, wild).ok, judge(item, wild, { care: 'gentle' }).ok, judge(item, wild, { misses: 2 }).ok], [false, true, true], item);
  }
});
test('how a letter was made gives a tip, and only blocks when a grown-up asks for care', () => {
  const back = (item) => ink(item).map((s) => [...s].reverse());
  for (const [item, strokes, issue] of [
    ['l', back('l'), 'start'],
    ['a', back('a'), 'start'],
    ['o', back('o'), 'direction'],
    ['n', [[[20, 100], [20, 40], ...ink('n')[0].slice(2)]], 'start'], // begins and ends on the ground
    ['h', [[[20, 100], [20, 0], ...ink('h')[0].slice(2)]], 'start'],
    ['o', [[...ink('o')[0].slice(26), ...ink('o')[0].slice(0, 27)]], 'start'], // from the bottom
    ['t', [...ink('t')].reverse(), 'stick'],
    ['d', [[[80, 0], [80, 100]], ink('c')[0].map(([x, y]) => [x, y])], 'round'],
  ]) {
    assert.deepEqual(judge(item, strokes), { ok: true, issue }, item);
    assert.equal(judge(item, strokes, { care: 'careful' }).ok, false, item);
    assert.equal(judge(item, strokes, { care: 'gentle' }).issue, null, item);
  }
  assert.equal(judge('o', back('o'), { lefty: true }).issue, null);
  // Schools disagree about the order of capitals, so Lexi has no opinion.
  for (const item of 'ETHIFX') assert.deepEqual(judge(item, [...ink(item)].reverse()), { ok: true, issue: null }, item);
});
test('a line up from the ground before the letter, as some schools teach, is fine', () => {
  const led = (strokes) => {
    const [[[x, y], ...more], ...rest] = strokes;
    return [[[x - 25, 100], [x - 8, (y + 100) / 2], [x, y], ...more], ...rest];
  };
  for (const item of 'acdegilmnoprstuvwy') assert.deepEqual(judge(item, led(ink(item))), { ok: true, issue: null }, item);
  let x = 0;
  const cone = [...'cone'].flatMap((l) => led(ink(l)).map((s) => s.map(([px, py]) => [px + x, py])).concat(((x += layout(l).width + 40), [])));
  assert.equal(judge('cone', cone).ok, true, 'in words too');
});
test('lifting the pen where the spoken words pause is not a mistake', () => {
  // "Tall line down, back up, then around."
  for (const item of 'bhp') {
    const [s] = ink(item);
    assert.deepEqual(judge(item, [s.slice(0, 3), s.slice(2)], { care: 'careful' }), { ok: true, issue: null }, item);
  }
  // A ring for a dot says nothing about the size of the letter.
  const ring = Array.from({ length: 20 }, (_, i) => [50 + 8 * Math.cos(i / 3), 14 + 8 * Math.sin(i / 3)]);
  assert.deepEqual(judge('i', [[[50, 40], [50, 100]], ring], { care: 'careful' }), { ok: true, issue: null });
});
test('size and place give a tip but still count', () => {
  for (const [item, f, issue] of [
    ['a', (x, y) => [x / 2, 100 + (y - 100) / 2], 'small'],
    ['a', (x, y) => [x * 1.8, y * 1.8 - 80], 'big'],
    ['a', (x, y) => [x, y - 35], 'high'],
    ['a', (x, y) => [x, y + 35], 'low'],
    ['g', (x, y) => [x, y - 38], 'tail'],
  ]) {
    assert.deepEqual(judge(item, move(ink(item), f)), { ok: true, issue }, `${item} ${issue}`);
    assert.equal(judge(item, move(ink(item), f), { care: 'careful' }).ok, false);
  }
});
test('one hump, bump or bar too many gets a tip, and so does a letter gone over twice pass', () => {
  const m = ink('m')[0];
  const wide = m.at(-1)[0] - m[12][0];
  assert.deepEqual(judge('m', [[...m, ...m.slice(-14).map(([x, y]) => [x + wide * 0.5, y])]]), { ok: true, issue: 'many' });
  assert.deepEqual(judge('E', [...ink('E'), [[20, 75], [70, 75]]]), { ok: true, issue: 'many' });
  assert.match(tipFor('E', { issue: 'many' }), /it has three lines across/);
  assert.equal(judge('m', [[[-25, 100], [-17, 80], [-8, 60], ...m]]).issue, null, 'a line up into it is not a leg');
  for (const item of ['L', 'T', 'H', 'n', 'o']) assert.equal(judge(item, [...ink(item), ink(item)[0]]).ok, true, `${item} with one line gone over again`);
});
test('letters and numbers that look alike are kept apart', () => {
  for (const [asked, wrote] of ['5S', 'S5', '2Z', 'Z2', '6G', '8B'].map((s) => [...s])) assert.deepEqual([judge(asked, ink(wrote)).ok, judge(asked, ink(wrote)).saw], [false, wrote], `${wrote} for ${asked}`);
});
test('words are read letter by letter', () => {
  assert.deepEqual(['Zoe', 'Zoë', 'Soren', 'Søren'].map((w) => ink(w).length), [3, 5, 5, 6], 'and accents are drawn');
  for (const word of ['dog', 'fish', 'quick', 'Maya', 'Zoë', 'Søren', 'O’Neil', 'maison', 'down']) assert.equal(judge(word, shaky(ink(word), 1, 3)).ok, true, word);
  for (const [word, wrote, issue, nth, saw] of [
    ['dog', 'bog', 'letter', 0, 'b'],
    ['bed', 'deb', 'letter', 0, 'd'],
    ['jump', 'jumb', 'letter', 3, 'b'],
    ['dog', 'dg', 'missing', 1],
    ['dog', 'do', 'missing', 2],
    ['cat', 'cats', 'extra'],
  ]) {
    const r = judge(word, ink(wrote));
    assert.deepEqual([r.ok, r.issue, r.nth, r.saw], [false, issue, nth, saw], `${wrote} for ${word}`);
  }
  for (const [word, wrote] of [['cat', 'milk'], ['cat', 'act'], ['sun', 'nus'], ['hat', 'bat'], ['pig', 'qig'], ['cat', 'C'], ['fish', 'frog']]) assert.equal(judge(word, ink(wrote)).ok, false, `${wrote} for ${word}`);
  assert.equal(tipFor('dog', judge('dog', ink('bog'))), 'The first letter looks like b. Watch how dog goes.');
  // A forgotten dot is asked for, as it is in a single letter.
  const pig = layout('pig').strokes;
  const dot = pig.findIndex((s) => s.length === 2 && Math.abs(s[0][1] - s[1][1]) < 6);
  const r = judge('pig', pig.filter((_, i) => i !== dot));
  assert.deepEqual([r.issue, r.nth, tipFor('pig', r)], ['part', 1, 'Nearly. The second letter needs its dot.']);
  // One letter back to front in a word that is otherwise fine.
  for (const [word, nth] of [['cat', 0], ['bed', 1], ['dog', 2], ['fish', 2], ['sun', 0]]) {
    let x = 0;
    const strokes = [...word].flatMap((l, i) => {
      const w = layout(l).width;
      const at = x;
      x += w + 26;
      return move(ink(l), (px, py) => [at + (i === nth ? w - px : px), py]);
    });
    assert.deepEqual([judge(word, strokes).issue, judge(word, strokes).nth], ['turned', nth], word);
  }
  assert.match(tipFor('cat', { issue: 'turned', nth: 0 }), /^The first letter is facing the other way/);
});
test('long and accented names are read before anyone notices', () => {
  for (const [name, wrote] of [['Jürgen', 'Jüngre'], ['Christopher', 'Christohper']]) {
    const scrappy = ink(wrote).flatMap((s) => [s.slice(0, Math.ceil(s.length / 2) + 1), s.slice(Math.ceil(s.length / 2))]).filter((s) => s.length);
    const t = performance.now();
    judge(name, scrappy);
    assert.ok(performance.now() - t < 1500, `${name} took ${Math.round(performance.now() - t)} ms`);
  }
});
test('every tip is a whole sentence', () => {
  for (const issue of ['tiny', 'flipped', 'part', 'shape', 'extra', 'turned', 'compare', 'start', 'direction', 'round', 'stick', 'small', 'big', 'high', 'low', 'tail', null])
    for (const item of ['b', 'B', '4', '#circle', 'dog']) assert.match(tipFor(item, { issue }), /^[A-ZÀ-Ý].*[.?]$/, `${issue} ${item}`);
  assert.equal(tipFor('#circle', { issue: 'wrong', saw: '#square' }), 'That looks like a square. Watch how the circle goes.');
  // And it is the right one.
  for (const [issue, words] of Object.entries({ flipped: /facing the other way/, start: /start where the snail starts/, direction: /same way as the snail/, small: /bigger/, big: /smaller/, high: /down to the ground/, low: /on the ground/, tail: /under the ground/ })) assert.match(tipFor('b', { issue }), words);
  assert.match(tipFor('jump', { issue: 'letter', nth: 1, saw: 'n' }), /^The second letter looks like n/);
  assert.ok(Object.keys(SHAPES).length > 60);
});
