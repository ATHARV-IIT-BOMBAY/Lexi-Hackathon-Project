// Decides what a child practises next, and puts what happened into words for a grown-up. No storage and no screens here.
import { NAMES, SETS, TEACHING_ORDER, canWrite, lettersOf, nameOf, setOf } from './letters.js';

// Ordered so that the first ones need only the first letters taught. Many have a picture in the garden.
export const WORDS = {
  en: ['go', 'dad', 'dog', 'cat', 'dig', 'log', 'hat', 'hut', 'nut', 'sun', 'run', 'hen', 'bed', 'big', 'pig', 'bee', 'egg', 'jam', 'red', 'fox', 'van', 'yes', 'nest', 'tree', 'duck', 'fish', 'frog', 'kite', 'milk', 'jump', 'worm', 'zebra', 'quick'],
  es: ['sol', 'luna', 'gato', 'casa', 'agua', 'mano', 'flor', 'nube', 'libro', 'perro', 'niño'],
  fr: ['chat', 'lune', 'eau', 'jour', 'nuit', 'livre', 'pomme', 'bleu', 'école', 'fille', 'maison'],
  de: ['ich', 'du', 'gut', 'rot', 'Hund', 'Haus', 'Baum', 'Mond', 'Buch', 'Kind', 'Fisch', 'Auto', 'Vogel', 'grün'],
  it: ['sole', 'luna', 'cane', 'mela', 'casa', 'fiore', 'libro', 'gatto', 'acqua', 'pesce'],
};

export const dayOf = (at = Date.now()) => {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const levelOf = (child, item) => (Object.hasOwn(child.items, item) ? child.items[item].level : 0);
const entryOf = (child, item) => (Object.hasOwn(child.items, item) ? child.items[item] : undefined);
export const wordsFor = (child) => [...new Set([child.name, ...child.words, ...WORDS[child.lang]].filter(canWrite))];

const written = (entry) => entry?.tries.filter((t) => t.step !== 'trace') ?? [];
const FROM_MEMORY = ['memory', 'listen', 'check'];
/** Right, and not only because the child said that it matches. */
const sure = (t) => t.ok && t.issue !== 'compare';
/** On how many different days was it written with nothing to copy? */
export const daysRemembered = (entry) => new Set(entry?.tries.filter((t) => sure(t) && FROM_MEMORY.includes(t.step)).map((t) => dayOf(t.at))).size;
export function isTricky(entry) {
  const last = written(entry).slice(-4);
  return last.length >= 2 && last.filter((t) => !t.ok).length >= last.length / 2;
}
/** new, learning, tricky, known (written from memory once) or steady (on three different days). */
export function standing(entry) {
  if (!entry?.tries.length) return 'new';
  if (isTricky(entry)) return 'tricky';
  const days = daysRemembered(entry);
  return days >= 3 ? 'steady' : days ? 'known' : 'learning';
}

// Children mix these up most. Practising both at once makes both harder, so one waits until the other is no longer tricky.
const TWIN = { b: 'd', d: 'b', p: 'q', q: 'p' };
export const waitsFor = (child, item) => {
  const twin = TWIN[item];
  return twin && TEACHING_ORDER.indexOf(twin) < TEACHING_ORDER.indexOf(item) && isTricky(entryOf(child, twin)) ? twin : null;
};

const SAME_SHAPE = 'cjkopsuvwxyz'; // a big one is just a bigger small one
/** Has this child copied every letter in the word? */
export const canSpell = (child, word) =>
  lettersOf(word)?.every(({ letter: l }) => !l || levelOf(child, l) >= 2 || (SAME_SHAPE.includes(l.toLowerCase()) && levelOf(child, l.toLowerCase()) >= 2)) ?? false;
const timesWritten = (child, item) => written(entryOf(child, item)).length;

/** Everything that keeps going wrong, latest first. */
export const trickyOf = (child) =>
  Object.keys(child.items)
    .filter((i) => setOf(i) !== 'shape' && isTricky(child.items[i]))
    .sort((a, b) => child.items[b].tries.at(-1).at - child.items[a].tries.at(-1).at);

/**
 * Today's walk: what a grown-up chose, or else something the child knows, what keeps going wrong and the next new letters.
 * It ends with words made of letters the child has already copied.
 */
export function planWalk(child) {
  const at = (item) => entryOf(child, item)?.tries.at(-1)?.at ?? 0;
  const is = (item) => standing(entryOf(child, item));
  const met = Object.keys(child.items).filter((i) => ['small', 'capital', 'number'].includes(setOf(i)));
  const known = met.filter((i) => ['known', 'steady'].includes(is(i))).sort((a, b) => (is(a) === 'steady') - (is(b) === 'steady') || at(a) - at(b));
  const free = (i) => !waitsFor(child, i);
  const tricky = trickyOf(child).filter((i) => setOf(i) !== 'word' && free(i));
  const next = TEACHING_ORDER.filter((i) => ['new', 'learning'].includes(is(i)) && free(i));

  // With new letters to learn, one or two words are enough. After that, words take over.
  const many = known.length < 4 ? 0 : known.length < 20 ? 1 : next.length ? 2 : 3;
  const words = child.focus.some((f) => setOf(f) === 'word')
    ? []
    : wordsFor(child)
        .filter((w) => canSpell(child, w))
        .sort((a, b) => isTricky(entryOf(child, b)) - isTricky(entryOf(child, a)) || timesWritten(child, a) - timesWritten(child, b))
        .slice(0, many);
  const size = !met.length ? 3 : words.length && next.length ? 4 : 5;
  const order = child.focus.length ? [...child.focus, ...tricky.slice(0, 2)] : [...known.slice(0, 1), ...tricky.slice(0, 2)];
  // Everything known: the rest of the walk goes over the ones not seen for longest.
  return [...new Set([...order, ...next, ...known])].slice(0, Math.max(size, child.focus.length)).concat(words);
}

/** Help fades as the child gets surer, and comes back when something keeps going wrong. */
export function stepsFor(child, item) {
  const entry = entryOf(child, item);
  const level = levelOf(child, item);
  // Visitors come to see what Lexi says about a wrong letter, so the example child's b opens where there is something to write.
  if (child.example && isTricky(entry)) return ['copy', 'memory'];
  if (isTricky(entry) || !level) return setOf(item) === 'word' && canSpell(child, item) ? ['copy', 'memory'] : ['watch', 'trace', 'copy', 'memory'];
  if (level === 1) return ['trace', 'copy', 'memory'];
  if (level === 2) return ['copy', 'memory'];
  return setOf(item) === 'shape' ? ['memory'] : ['listen'];
}

/** Letters the child has copied, least sure first, and one word made of them. Null until there are three. */
export function planListen(child, words = true) {
  const ready = SETS.small.filter((l) => levelOf(child, l) >= 2);
  if (ready.length < 3) return null;
  const lastSeen = (l) => child.items[l].tries.at(-1)?.at ?? 0;
  const letters = ready.sort((a, b) => daysRemembered(child.items[a]) - daysRemembered(child.items[b]) || lastSeen(a) - lastSeen(b)).slice(0, 4);
  const spell = wordsFor(child).filter((w) => canSpell(child, w)).sort((a, b) => timesWritten(child, a) - timesWritten(child, b));
  return [...letters, ...(words ? spell.slice(0, 1) : [])];
}

const LOOKALIKES = ['bdpq', 'nhumr', 'aoce', 'gqyj', 'ftli', 'vwyx', 'sz', 'k'];
/** Three hunts. Letters this child has mixed up come first, and lookalikes only once the child has met them. */
export function planHunt(child, random = Math.random) {
  const shuffled = (xs) => xs.map((x) => [random(), x]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  const met = SETS.small.filter((l) => written(entryOf(child, l)).length);
  const mixed = met.filter((l) => written(child.items[l]).slice(-10).some((t) => t.issue === 'wrong'));
  const targets = [...new Set([...shuffled(mixed), ...shuffled(met), 'c', 'o', 'a'])].slice(0, 3);
  return targets.map((target) => {
    const family = [...LOOKALIKES.find((g) => g.includes(target))].filter((l) => l !== target);
    const near = family.filter((l) => met.includes(l));
    const far = shuffled(SETS.small.filter((l) => l !== target && !family.includes(l)));
    const others = [...shuffled(near), ...far].slice(0, 3);
    return { target, stones: shuffled([...Array(4).fill(target), ...Array.from({ length: 8 }, (_, i) => others[i % 3])]) };
  });
}

// --- For grown-ups ---

const NOTES = {
  flipped: 'faces the other way',
  shape: 'hard to read',
  compare: 'hard for Lexi to read',
  part: 'a line or dot is missing',
  tiny: 'too small to read',
  start: 'starts at the bottom',
  direction: 'goes around the other way',
  round: 'starts with the line, not the round part',
  stick: 'doesn’t start with the main line',
  small: 'too small',
  big: 'too big',
  high: 'floats above the line',
  low: 'sinks below the line',
  tail: 'tail stays above the ground',
  many: 'one hump, bump or line too many',
  missing: 'a letter is missing',
  turned: 'one letter faces the other way',
  extra: 'an extra letter',
};
const noteOf = (t) => (t.issue === 'wrong' ? `looks like ${nameOf(t.saw)}` : t.issue === 'letter' ? `one letter looks like ${nameOf(t.saw)}` : NOTES[t.issue]);

/** What a grown-up needs to know about one item, from the writing done without tracing. */
export function summary(entry) {
  const tries = written(entry);
  const last = tries.slice(-5);
  const right = (list) => ({ right: list.filter(sure).length, of: list.length });
  const counts = {};
  // What went wrong comes first, unless it was a single slip. Then what is untidy again and again says more.
  const recent = tries.slice(-10);
  const missed = recent.filter((t) => !sure(t) && noteOf(t));
  (missed.length > 1 || isTricky(entry) ? missed : recent).forEach((t) => {
    const note = noteOf(t);
    if (note) counts[note] = (counts[note] ?? 0) + 1;
  });
  const [note, times] = Object.entries(counts).sort((a, b) => b[1] - a[1])[0] ?? [];
  return {
    standing: standing(entry),
    last: right(last),
    // Only once there is enough to compare, so a "then" and a "now" never share the same tries.
    first: tries.length >= 10 ? right(tries.slice(0, 5)) : null,
    note: note ?? '',
    noteTimes: note ? `${times} of the last ${Math.min(tries.length, 10)}` : '',
  };
}

/** The letter whose picture goes with something the child is asked to write, when the child reads English. */
export const clueFor = (child, item) => (child.lang !== 'en' ? null : setOf(item) === 'small' ? item : (Object.keys(NAMES).find((l) => NAMES[l] === item) ?? null));
