import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { judge } from '../judge.js';
import { askOctober, greyLetter, onTheLines, timed } from './ask.js';

const BEFORE = 'e79cea563941ad526e24ea74913692157842c1e1';
const then = (path) => {
  try {
    return execFileSync('git', ['show', `${BEFORE}:${path}`], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch {
    return null; // a copy without the project's history
  }
};

test('October’s scoring is the real one, not changed since the last commit before the rebuild', (t) => {
  const files = { 'src/services/lexiService.js': 'lexiService.js', 'src/utils/VectorEngine.js': 'VectorEngine.js' };
  if (!then('package.json')) return t.skip('needs the git history');
  for (const [old, copy] of Object.entries(files)) assert.equal(readFileSync(new URL(copy, import.meta.url), 'utf8'), then(old));
});

test('the same d for a b: October paid 15 coins, today’s Lexi sees a d', async () => {
  for (const [asked, wrote] of ['bd', 'db', 'pq', 'qp']) {
    const strokes = greyLetter(wrote);
    const october = await askOctober(asked, timed(strokes));
    assert.ok(october.score > 90, `${wrote} for ${asked} scored ${october.score}`);
    assert.equal(october.coins, 15);
    assert.deepEqual(judge(asked, onTheLines(asked).now(strokes)), { ok: false, issue: 'wrong', saw: wrote });
    assert.ok(judge(asked, onTheLines(asked).now(greyLetter(asked))).ok, `a right ${asked} is accepted`);
  }
});
