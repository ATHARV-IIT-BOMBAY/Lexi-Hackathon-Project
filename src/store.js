// Everything Lexi remembers lives in this one entry on this device. Nothing is sent anywhere.
import { useSyncExternalStore } from 'react';
import { SETS, SHAPES, TEACHING_ORDER, canWrite, layout, resample } from './letters.js';

const KEY = 'lexi.v2';
const MAX_DRAWINGS = 7;
export const SHELLS = { raspberry: '#C92F63', tangerine: '#C9500F', plum: '#7A3FA0', ocean: '#1F6FA8', moss: '#2F7A45' };
export const WORDS = {
  en: ['cat', 'dog', 'sun', 'bed', 'hat', 'pig', 'map', 'cup', 'jam', 'box', 'fish', 'frog', 'milk', 'jump', 'quick'],
  es: ['sol', 'luna', 'gato', 'casa', 'agua', 'mano', 'flor', 'nube', 'libro', 'perro'],
  fr: ['chat', 'lune', 'eau', 'jour', 'nuit', 'livre', 'pomme', 'bleu', 'fille', 'maison'],
  de: ['Hund', 'Haus', 'Baum', 'Mond', 'Buch', 'Kind', 'Fisch', 'Auto', 'Vogel', 'Blume'],
  it: ['sole', 'luna', 'cane', 'mela', 'casa', 'fiore', 'libro', 'gatto', 'acqua', 'pesce'],
};

export const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;
export const dayOf = (at = Date.now()) => {
  const d = new Date(at);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const isInk = (ink) => Array.isArray(ink) && ink.length > 0 && ink.every((s) => Array.isArray(s) && s.length > 0 && s.every((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])));
const list = (v) => (Array.isArray(v) ? v : []);
/** Saved data and backup files both come through here, so an older or damaged one can't break the app. */
export function cleanChild(c) {
  if (typeof c?.name !== 'string' || !c.name.trim()) return null;
  const items = Object.entries(c.items ?? {})
    .filter(([item, e]) => e && (SHAPES[item] || canWrite(item)))
    .map(([item, e]) => [
      item,
      {
        level: [0, 1, 2, 3].includes(e.level) ? e.level : 0,
        tries: list(e.tries).filter((t) => t && Number.isFinite(t.at) && typeof t.ok === 'boolean').slice(-60),
        ...(isInk(e.first) && { first: e.first }),
        ...(isInk(e.ink) && { ink: e.ink }),
      },
    ]);
  return {
    id: typeof c.id === 'string' ? c.id : newId(),
    name: c.name.trim().slice(0, 14),
    shell: Object.hasOwn(SHELLS, c.shell) ? c.shell : 'raspberry',
    lefty: c.lefty === true,
    lang: Object.hasOwn(WORDS, c.lang) ? c.lang : 'en',
    words: list(c.words).filter((w) => typeof w === 'string' && w.length <= 10 && canWrite(w)),
    focus: list(c.focus).filter((l) => SETS.small.includes(l)),
    days: list(c.days).filter((d) => /^\d{4}-\d\d-\d\d$/.test(d)),
    drawings: list(c.drawings).filter((d) => typeof d?.id === 'string' && isInk(d.lines?.map((l) => l?.ink))).slice(-MAX_DRAWINGS),
    items: Object.fromEntries(items),
    ...(c.example === true && { example: true }),
  };
}

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (Array.isArray(s?.children)) {
      const children = s.children.map(cleanChild).filter(Boolean);
      return { children, activeId: s.activeId, sound: s.sound !== false };
    }
  } catch {
    // Unreadable or blocked storage: start fresh and keep working for this visit.
  }
  return { children: [], activeId: null, sound: true };
}
let state = load();
const listeners = new Set();
function set(next) {
  state = next;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Storage full or blocked. The session still works.
  }
  listeners.forEach((l) => l());
}
const subscribe = (l) => (listeners.add(l), () => listeners.delete(l));
export const getState = () => state;
export const useStore = () => useSyncExternalStore(subscribe, getState);

export function addChild(name, shell) {
  join(cleanChild({ name, shell }));
}
function join(child) {
  set({ ...state, children: [...state.children, child], activeId: child.id });
}
export const chooseChild = (id) => set({ ...state, activeId: id });
export const setSound = (sound) => set({ ...state, sound });
export const updateChild = (id, patch) => set({ ...state, children: state.children.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
export function removeChild(id) {
  const children = state.children.filter((c) => c.id !== id);
  set({ ...state, children, activeId: children[0]?.id ?? null });
}

// A point every few units: plenty to draw it again, small enough to keep.
const slim = (ink) => {
  const x0 = Math.min(...ink.flat().map((p) => p[0]));
  return ink.map((s) => resample(s, 4).map(([x, y]) => [+(x - x0).toFixed(1), +y.toFixed(1)]));
};
const LEVEL = { trace: 1, copy: 2, memory: 3, listen: 3 };
export function record(childId, item, step, result, ink) {
  const child = state.children.find((c) => c.id === childId);
  if (!child) return;
  const was = child.items[item] ?? { level: 0, tries: [] };
  const now = { ...was, tries: [...was.tries, { at: Date.now(), step, ok: result.ok, issue: result.issue, saw: result.saw }].slice(-60) };
  if (result.ok) now.level = Math.max(was.level, LEVEL[step]);
  if (ink) {
    const kept = slim(ink);
    now.first ??= kept;
    if (result.ok) now.ink = kept;
  }
  updateChild(childId, { items: { ...child.items, [item]: now }, days: [...new Set([...child.days, dayOf()])] });
}

export const levelOf = (child, item) => child.items[item]?.level ?? 0;
export const wordsFor = (child) => [...new Set([child.name, ...child.words, ...WORDS[child.lang]].filter(canWrite))];

const written = (entry) => entry?.tries.filter((t) => t.step !== 'trace') ?? [];
export function isTricky(entry) {
  const last = written(entry).slice(-4);
  return last.length >= 2 && last.filter((t) => !t.ok).length >= last.length / 2;
}

/** Five letters: any a grown-up chose, up to two that keep going wrong, then the next ones to learn, then something they know. */
export function planWalk(child) {
  const tricky = SETS.small.filter((l) => isTricky(child.items[l])).slice(0, 2);
  const learning = TEACHING_ORDER.filter((l) => levelOf(child, l) < 3 && !tricky.includes(l));
  const known = TEACHING_ORDER.filter((l) => levelOf(child, l) === 3 && !tricky.includes(l)).sort((a, b) => child.items[a].tries.at(-1).at - child.items[b].tries.at(-1).at);
  const warmUp = child.focus.length ? [] : known.slice(0, 1);
  const pick = [...new Set([...warmUp, ...child.focus, ...tricky, ...learning])].slice(0, 5);
  return [...pick, ...known.filter((l) => !pick.includes(l))].slice(0, 5);
}

/** Help fades as the child gets surer. */
export const stepsFor = (level) => (level === 0 ? ['watch', 'trace', 'copy', 'memory'] : level === 1 ? ['trace', 'copy', 'memory'] : level === 2 ? ['copy', 'memory'] : ['memory']);

/** What a grown-up needs to know about one letter, over the writing done without tracing. */
export function summary(entry) {
  const tries = written(entry);
  const counts = {};
  tries.forEach((t) => {
    if (t.ok) return;
    const k = t.issue === 'wrong' && t.saw !== 'flipped' ? `came out as ${t.saw}` : { wrong: 'facing the wrong way', shape: 'shape not clear', start: 'started in the wrong place', direction: 'went around the wrong way', order: 'parts in the wrong order' }[t.issue];
    counts[k] = (counts[k] ?? 0) + 1;
  });
  const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
  return { total: tries.length, good: tries.filter((t) => t.ok).length, note: top ? `${top[0]} ${top[1]} of ${tries.length} tries` : '' };
}

/** Letters the child has already copied, least sure first, and one word made only of those. Null until there are three. */
export function planListen(child) {
  const ready = SETS.small.filter((l) => levelOf(child, l) >= 2);
  if (ready.length < 3) return null;
  const lastSeen = (l) => child.items[l].tries.at(-1)?.at ?? 0;
  const letters = ready.sort((a, b) => levelOf(child, a) - levelOf(child, b) || lastSeen(a) - lastSeen(b)).slice(0, 4);
  const words = wordsFor(child).filter((w) => [...w].every((c) => levelOf(child, c) >= 2));
  words.sort((a, b) => (child.items[a]?.tries.length ?? 0) - (child.items[b]?.tries.length ?? 0));
  return [...letters, ...words.slice(0, 1)];
}

const LOOKALIKES = ['bdpq', 'nhum', 'aoce', 'gqyj', 'ftli', 'vwyx'];
/** Three hunts. Letters this child has mixed up come first. */
export function planHunt(child, random = Math.random) {
  const mixed = SETS.small.filter((l) => child.items[l]?.tries.some((t) => t.issue === 'wrong'));
  const shuffled = (xs) => xs.map((x) => [random(), x]).sort((a, b) => a[0] - b[0]).map((p) => p[1]);
  const spare = shuffled(LOOKALIKES.slice(1)).map((g) => g[Math.floor(random() * g.length)]);
  return [...new Set([...shuffled(mixed), 'bdpq'[Math.floor(random() * 4)], ...spare])].slice(0, 3).map((target) => {
    const others = [...LOOKALIKES.find((g) => g.includes(target)) ?? 'aeo'].filter((l) => l !== target);
    return { target, stones: shuffled([...Array(4).fill(target), ...Array.from({ length: 8 }, (_, i) => others[i % others.length])]) };
  });
}

export function addDrawing(child, lines) {
  const drawing = { id: newId(), lines: lines.map(({ colour, ink }) => ({ colour, ink: ink.map((p) => p.map((v) => +v.toFixed(1))) })) };
  updateChild(child.id, { drawings: [...child.drawings, drawing].slice(-MAX_DRAWINGS) });
}

export const backupOf = (child) => JSON.stringify({ app: 'lexi', child });
export function restore(text) {
  try {
    const child = cleanChild(JSON.parse(text).child);
    if (!child) return false;
    join({ ...child, id: newId() });
    return true;
  } catch {
    return false;
  }
}

/** A made-up child, always labelled as one, so a visitor can see a few weeks of use at once. */
export function makeExample(now = Date.now()) {
  const DAY = 86400000;
  const shaky = (item, amount, seed) => layout(item).strokes.map((s) => resample(s, 4).map(([x, y], i) => [+(x + amount * Math.sin(i * 0.21 + seed)).toFixed(1), +(y + amount * Math.cos(i * 0.16 + seed * 2)).toFixed(1)]));
  const ago = [26, 25, 23, 21, 20, 18, 16, 14, 13, 11, 9, 7, 6, 4, 2, 1];
  const items = {};
  TEACHING_ORDER.slice(0, 19).forEach((l, i) => {
    const level = i < 15 ? 3 : i < 17 ? 2 : 1;
    const at = now - ago[Math.min(i, ago.length - 1)] * DAY;
    const tries = [{ at, step: 'trace', ok: true, issue: null }];
    if (level > 1) tries.push({ at, step: 'copy', ok: i % 3 !== 1, issue: i % 3 === 1 ? 'start' : null }, { at: at + 60000, step: 'copy', ok: true, issue: null });
    if (level > 2) tries.push({ at: at + DAY, step: 'memory', ok: true, issue: null });
    items[l] = { level, tries, ...(level > 1 && { first: shaky(l, 6, i), ink: shaky(l, 2.2, i + 1) }) };
  });
  const slip = (d, ok) => ({ at: now - d * DAY, step: 'memory', ok, issue: ok ? null : 'wrong', ...(!ok && { saw: 'd' }) });
  items.b = { ...items.b, level: 2, first: shaky('d', 6, 3), tries: [slip(6, false), slip(4, true), slip(2, false), slip(1, false)] };
  const line = (item, colour, dx, dy, k) => layout(item).strokes.map((s) => ({ colour, ink: s.map(([x, y]) => [x * k + dx, y * k + dy]) }));
  return cleanChild({
    name: 'Sam',
    shell: 'ocean',
    example: true,
    items,
    days: ago.map((d) => dayOf(now - d * DAY)),
    drawings: [{ id: 'house', lines: [...line('square', '#C9500F', 0, 0, 1), ...line('triangle', '#C92F63', -8, -70, 1.14), ...line('circle', '#1F6FA8', 26, 34, 0.35)] }],
  });
}
export const addExample = () => join(makeExample());
