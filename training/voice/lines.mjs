// Every English sentence Lexi can say, one per line, for record.py. What isn't here is said by the tablet's own voice.
import { NAMES, SETS, STYLES, TEACHING_ORDER, cueFor, nameOf, saysOf, setOf } from '../../src/letters.js';
import { tipFor } from '../../src/judge.js';
import { WORDS } from '../../src/plan.js';

const said = new Set();
const add = (...texts) => texts.forEach((t) => t.split(/(?<=[.?!])\s+/).forEach((s) => said.add(s)));
const signs = [...SETS.small, ...SETS.capital, ...SETS.number];
const items = [...signs, ...SETS.shape, ...WORDS.en];

// What a child hears first comes first, because the app plays each line as soon as it has arrived.
add('Hello.', 'Tap the snail to go for a walk.', 'Take the snail for a walk along the letter.', 'You got the snail home.', 'Put your finger on the snail.');
for (const l of TEACHING_ORDER.filter((l) => SETS.small.includes(l))) {
  add(`${saysOf(l)}.`, cueFor(l), cueFor(l, { flick: true }), `Now you write ${l}.`, tipFor(l, { issue: null }), `Write ${l}.`);
}
for (const item of items) {
  const name = nameOf(item);
  const set = setOf(item);
  const make = set === 'shape' ? 'draw' : 'write';
  add({ small: `${saysOf(item)}.`, capital: `This is a big ${item}.`, number: `This is ${item}.`, shape: `This is ${name}.`, word: `This word is ${item}.` }[set]);
  add(`Now you ${make} ${name}.`, `Look at ${name}. When you’re ready, hide it and write it.`, `That’s ${name}. We did it together.`, `Good try. We’ll meet ${name} again another day.`);
  add(set === 'shape' ? `Draw ${name}.` : set === 'word' ? `Write this word: ${item}.` : `Write ${name}.`);
  for (const flick of [false, true]) for (const n of [0, ...(STYLES[item] ?? []).map((_, i) => i + 1)]) add(cueFor(item, { [item]: n, flick }));
  for (const issue of ['tiny', 'flipped', 'shape', 'extra', 'compare', 'start', 'direction', 'round', 'stick', 'small', 'big', 'high', 'low', 'tail', null]) for (const turn of [0, 1, 2]) add(tipFor(item, { issue }, { turn }));
  if (set !== 'word') add(tipFor(item, { issue: 'part', nth: 0 }));
  if ('mwEF'.includes(item)) add(tipFor(item, { issue: 'many' }));
  for (const saw of signs) if (set !== 'word' && set !== 'shape') add(tipFor(item, { issue: 'wrong', saw }));
  if (set === 'word') [...item].forEach((l, nth) => {
    add(tipFor(item, { issue: 'turned', nth }), tipFor(item, { issue: 'part', nth }), tipFor(item, { issue: 'missing', nth }));
    for (const saw of SETS.small) add(tipFor(item, { issue: 'letter', nth, saw }));
  });
}
for (const l of SETS.small) add(`That’s ${l}. A flower grew next to your ${NAMES[l]}.`, `A butterfly came to your ${NAMES[l]}.`, `You found every ${l}.`, `That one is ${l}. Look for ${l}.`, `Find every ${l}.`);
for (const s of [...said]) if (s.includes('ladybird')) add(s.replace('ladybird', 'ladybug'));
for (const kind of ['letter', 'number', 'line', 'word']) add(`Take the snail for a walk along the ${kind}.`);
add('It’s in your garden now.', 'Thanks for checking.', 'You got the snail home.', 'Put your finger on the snail.', 'Let’s do this one together. Write over the dots.');
add('Something is in your garden now.', 'A flower is in your garden now.', 'A butterfly is in your garden now.', 'You found them all. Well spotted.');
add('Now you write it.', 'Now you draw it.', 'Write the word for this.', 'Write the letter this starts with.', 'Write the letter at the end of this.');
// Without the name: a recording can't know it.
add('Hello.', 'Thank you.', 'You wrote this.', 'Good walk.', 'Now Lexi knows which letters to practise with you.', 'Which one do you like best? Tap it.', 'Rest your hand.', 'Good choice. Now write that one on paper.');
add('Something new is growing in your garden.');
for (const n of ['Two', 'Three', 'Four', 'Five', 'Six']) add(`${n} new things are growing in your garden.`);
add('Everything has grown. Tap to say hello.', 'Tap a letter to write it. When you can write it on your own, something grows.', 'Tap what has grown, or tap a letter to grow the next one.', 'Look, new things are growing.', 'Look, something new is growing.');
add('Your garden is full of drawings. Take one away first.');
add('The snail is asleep. Play in the garden, or walk again.', 'Your walk is waiting for you.', 'Tap the snail to go for a walk.', 'Your whole garden has grown.', 'Copy three letters first. Then you can listen and write.');
for (let n = 1; n < 26; n++) add(`${n} of 26 letters have grown in your garden.`);
for (const c of ['raspberry', 'tangerine', 'plum', 'ocean', 'moss', 'sunshine', 'black', 'white']) add(c);
console.log([...said].join('\n'));
