// Everything Lexi remembers lives in this one entry on this device. Nothing is sent anywhere.
import { useSyncExternalStore } from 'react';
import { SETS, SHAPES, STYLES, TEACHING_ORDER, canWrite, layout, resample, setOf } from './letters.js';
import { WORDS, dayOf, planWalk } from './plan.js';

const KEY = 'lexi.v2';
export const MAX_DRAWINGS = 24;
export const MAX_WORD = 14;
export const SHELLS = { raspberry: '#C42B5E', tangerine: '#B5470D', plum: '#7A3FA0', ocean: '#1F6FA8', moss: '#2F7A45' };
const CARE = ['gentle', 'usual', 'careful'];
const LINES = ['big', 'medium', 'small'];

export const newId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random()}`;

// --- Reading saved data. Backup files and older versions come through here too, so nothing in them is trusted. ---

const list = (v) => (Array.isArray(v) ? v : []);
const isInk = (ink) => Array.isArray(ink) && ink.length > 0 && ink.every((s) => Array.isArray(s) && s.length > 0 && s.every((p) => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1])));
const isDay = (d) => /^\d{4}-\d\d-\d\d$/.test(d);
const sample = (s) => (isInk(s?.ink) && Number.isFinite(s.at) ? { at: s.at, ink: s.ink } : undefined);
const isItem = (item) => Boolean(SHAPES[item]) || canWrite(item);

function cleanEntry(e) {
  const tries = list(e.tries)
    .filter((t) => t && Number.isFinite(t.at) && typeof t.ok === 'boolean' && typeof t.step === 'string')
    .slice(-60);
  const kept = { first: sample(e.first), good: sample(e.good), miss: sample(e.miss) };
  // A letter only stands in the garden with the writing that put it there.
  const level = !tries.length || ![1, 2, 3].includes(e.level) ? 0 : e.level === 3 && !kept.good ? 2 : e.level;
  return { level, tries, ...Object.fromEntries(Object.entries(kept).filter(([, s]) => s)) };
}
/** The first alphabet check is what all later ones are compared with, so it always stays. */
const firstAndLast = (checks) => (checks.length > 4 ? [checks[0], ...checks.slice(-3)] : checks);

/** @returns {object|null} a child every screen can rely on, or null when there is nothing to save */
export function cleanChild(c) {
  try {
    if (typeof c?.name !== 'string' || !c.name.trim()) return null;
    const items = Object.entries(c.items ?? {}).filter(([item, e]) => e && typeof e === 'object' && isItem(item));
    const walk = c.walk;
    return {
      id: typeof c.id === 'string' ? c.id : newId(),
      name: c.name.trim().slice(0, MAX_WORD),
      shell: Object.hasOwn(SHELLS, c.shell) ? c.shell : 'raspberry',
      lefty: c.lefty === true,
      lang: Object.hasOwn(WORDS, c.lang) ? c.lang : 'en',
      care: CARE.includes(c.care) ? c.care : 'usual',
      lines: LINES.includes(c.lines) ? c.lines : 'big',
      plain: c.plain === true,
      forms: Object.fromEntries(Object.entries(c.forms ?? {}).filter(([l, n]) => (l === 'flick' && n === true) || STYLES[l]?.[n - 1])),
      words: list(c.words).filter((w) => typeof w === 'string' && w.length <= MAX_WORD && canWrite(w)),
      focus: list(c.focus).filter((l) => typeof l === 'string' && setOf(l) !== 'shape' && isItem(l)).slice(0, 5),
      days: list(c.days).filter(isDay),
      drawings: list(c.drawings)
        .filter((d) => typeof d?.id === 'string' && isInk(list(d.lines).map((l) => l?.ink)))
        .slice(-MAX_DRAWINGS),
      checks: firstAndLast(
        list(c.checks)
          .filter((k) => Number.isFinite(k?.at) && k.ink && typeof k.ink === 'object')
          .map((k) => ({ at: k.at, right: list(k.right).filter((l) => SETS.small.includes(l)), ink: Object.fromEntries(Object.entries(k.ink).filter(([l, ink]) => SETS.small.includes(l) && isInk(ink))) })),
      ),
      items: Object.fromEntries(items.map(([item, e]) => [item, cleanEntry(e)])),
      ...(isDay(walk?.day) && list(walk.items).length > 0 && list(walk.items).every(isItem) && list(walk.left).every(isItem) && { walk: { day: walk.day, items: list(walk.items), left: list(walk.left) } }),
      ...(Number.isFinite(c.copiedAt) && { copiedAt: c.copiedAt }),
      ...(c.example === true && { example: true }),
    };
  } catch {
    return null; // One damaged child must not take the others along.
  }
}

/** The active child, or the first one when that child has been erased, perhaps in another tab. */
const present = (children, id) => (children.some((c) => c.id === id) ? id : (children[0]?.id ?? null));

let lastSaved = null;
function load() {
  try {
    lastSaved = localStorage.getItem(KEY);
    if (lastSaved === null) return { children: [], activeId: null, sound: true };
    const s = JSON.parse(lastSaved);
    const children = list(s?.children).map(cleanChild).filter(Boolean);
    return { children, activeId: present(children, s?.activeId), sound: s?.sound !== false };
  } catch {
    // Unreadable: put it aside, so a new child doesn't write over it. Blocked: carry on for this visit.
    try {
      if (lastSaved) localStorage.setItem(`${KEY}.unreadable`, lastSaved);
    } catch {
      // Nothing more to do.
    }
    return { children: [], activeId: null, sound: true };
  }
}
/** Safari halves the space it gives a page as soon as one letter like Ł is in it, so those are written as \u0141. */
function plain(json) {
  const text = json.replace(/[^\x20-\x7e]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, '0')}`);
  return text === json ? json : new TextDecoder().decode(new TextEncoder().encode(text)); // a fresh string, or Safari still counts double
}
let state = load();
const listeners = new Set();
const tell = () => listeners.forEach((l) => l());
function set(next) {
  const { children, activeId, sound } = next;
  let unsaved = false;
  try {
    const text = plain(JSON.stringify({ children, activeId, sound }));
    localStorage.setItem(KEY, text);
    lastSaved = text;
  } catch {
    unsaved = true; // Full or blocked. The visit goes on, and the screens say so.
  }
  state = { children, activeId, sound, unsaved };
  tell();
}
let today = dayOf();
/** Lexi may be open twice. Take over what the other one saved, but keep the child who is using this one. */
function catchUp() {
  let kept;
  try {
    kept = localStorage.getItem(KEY);
  } catch {
    return;
  }
  // Wiped by the browser while Lexi was open: what is still here goes back.
  if (kept === null && lastSaved !== null) return set(state);
  if (kept === lastSaved) {
    // Left open overnight: a new day, a new walk.
    if (dayOf() !== today) {
      today = dayOf();
      state = { ...state };
      tell();
    }
    return;
  }
  const now = load();
  state = { ...now, activeId: present(now.children, state.activeId) };
  tell();
}
globalThis.addEventListener?.('storage', (e) => (e.key === KEY || e.key === null) && catchUp());
globalThis.document?.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && catchUp());

const subscribe = (l) => (listeners.add(l), () => listeners.delete(l));
export const getState = () => state;
export const useStore = () => useSyncExternalStore(subscribe, getState);

// --- Changing things ---

const join = (child) => set({ ...state, children: [...state.children, child], activeId: child.id });
export const addChild = (child) => join(cleanChild(child));
export const chooseChild = (id) => set({ ...state, activeId: id });
export const setSound = (sound) => {
  set({ ...state, sound });
  if (!sound) globalThis.speechSynthesis?.cancel();
};
const childOf = (id) => state.children.find((c) => c.id === id);
export const updateChild = (id, patch) => set({ ...state, children: state.children.map((c) => (c.id === id ? { ...c, ...patch } : c)) });
export function removeChild(id) {
  const children = state.children.filter((c) => c.id !== id);
  set({ ...state, children, activeId: present(children) });
}
/** What a grown-up chooses starts a new walk, unless today's is already done. */
export function setFocus(id, focus) {
  const { walk } = childOf(id);
  updateChild(id, { focus: focus.slice(-5), walk: walk?.left.length ? undefined : walk });
}

/** Enough points to draw it again, few enough for a whole class to fit on one tablet. */
function thin(ink, most) {
  let step = 6;
  let out = ink.map((s) => resample(s, step));
  // A line can't get thinner than its two ends, so hundreds of dots stay as they are.
  while (out.flat().length > Math.max(most, ink.length * 2)) out = ink.map((s) => resample(s, (step *= 1.5)));
  return out;
}
function slim(ink) {
  const x0 = Math.min(...ink.flat().map((p) => p[0]));
  return thin(ink, 1500).map((s) => s.map(([x, y]) => [+(x - x0).toFixed(1), +y.toFixed(1)]));
}

/** The first tries show where a child began, the last ones where they are now. */
const firstAndLatest = (tries) => (tries.length > 30 ? [...tries.slice(0, 5), ...tries.slice(-25)] : tries);
const LEVEL = { trace: 1, copy: 2, memory: 3, listen: 3, check: 3 };
export function record(childId, item, step, result, ink, at = Date.now()) {
  const child = childOf(childId);
  if (!child) return;
  const was = Object.hasOwn(child.items, item) ? child.items[item] : { level: 0, tries: [] };
  const { ok, issue, saw } = result;
  const now = { ...was, tries: firstAndLatest([...was.tries, { at, step, ok, ...(issue && { issue }), ...(saw && { saw }) }]) };
  // When Lexi couldn't tell and the child said "they match", that is worth something, but not the garden.
  if (ok) now.level = Math.max(was.level, issue === 'compare' ? Math.min(2, LEVEL[step]) : LEVEL[step]);
  if (ink?.length) {
    const kept = { at, ink: slim(ink) };
    now.first ??= kept;
    now[ok ? 'good' : 'miss'] = kept;
  }
  updateChild(childId, { items: { ...child.items, [item]: now }, days: [...new Set([...child.days, dayOf(at)])] });
}

/** Today's walk: the one already begun, or a new one. */
export function walkOf(child) {
  if (child.walk?.day === dayOf()) return child.walk;
  const items = planWalk(child);
  return { day: dayOf(), items, left: items };
}
export function beginWalk(id, again = false) {
  const child = childOf(id);
  const items = again ? planWalk(child) : null;
  const walk = items ? { day: dayOf(), items, left: items } : walkOf(child);
  updateChild(id, { walk });
  return walk.left;
}
export function walked(id, item) {
  const { walk } = childOf(id) ?? {};
  if (walk?.left.includes(item)) updateChild(id, { walk: { ...walk, left: walk.left.filter((i) => i !== item) } });
}

/** One letter of an alphabet check, saved as soon as it is written. There is one check a day: a second go that day carries on with it. */
export function saveCheck(id, letter, result, ink, at = Date.now()) {
  record(id, letter, 'check', result, ink, at);
  const { checks, walk } = childOf(id) ?? {};
  if (!checks) return;
  const now = checks.find((k) => dayOf(k.at) === dayOf(at)) ?? { at, right: [], ink: {} };
  const right = now.right.filter((l) => l !== letter).concat(result.ok ? letter : []);
  const next = { at: now.at, right, ink: { ...now.ink, [letter]: slim(ink) } };
  // What it shows decides what to practise, so a walk that was planned before it is planned again.
  updateChild(id, { checks: firstAndLast([...checks.filter((k) => k !== now), next]), walk: walk?.left.length ? undefined : walk });
}

/** `key` stays the same while a drawing is being made, so it is saved again and again in one place. */
export function saveDrawing(id, key, lines, note) {
  const ink = thin(lines.map((l) => l.ink), 800);
  const drawing = { id: key, ...(note && { note }), lines: lines.map(({ colour }, i) => ({ colour, ink: ink[i].map((p) => p.map(Math.round)) })) };
  updateChild(id, { drawings: [...childOf(id).drawings.filter((d) => d.id !== key), drawing].slice(-MAX_DRAWINGS) });
}

// --- Copies ---

export const backupOf = (children) => JSON.stringify({ app: 'lexi', children });
/** The children in a saved copy, or null when it isn't one. */
export function readBackup(text) {
  try {
    const { children, child } = JSON.parse(text);
    const found = list(children ?? [child]).map(cleanChild).filter(Boolean);
    return found.length ? found : null;
  } catch {
    return null;
  }
}
export const isHere = (child) => state.children.some((c) => c.id === child.id);
/** Puts children from a copy on this tablet. Ones that are already here are replaced, or kept beside the old one. */
export function restore(children, replace) {
  const fresh = children.map((c) => (isHere(c) && !replace ? { ...c, id: newId() } : c));
  const ids = fresh.map((c) => c.id);
  set({ ...state, children: [...state.children.filter((c) => !ids.includes(c.id)), ...fresh], activeId: ids[0] });
}

/** A made-up child, always labelled as one, so a visitor can see a few weeks of use at once. */
export function makeExample(now = Date.now()) {
  const DAY = 86400000;
  const shaky = (item, amount, seed) => layout(item).strokes.map((s) => resample(s, 4).map(([x, y], i) => [+(x + amount * Math.sin(i * 0.21 + seed)).toFixed(1), +(y + amount * Math.cos(i * 0.16 + seed * 2)).toFixed(1)]));
  const ago = [27, 26, 24, 22, 21, 19, 17, 15, 13, 12, 10, 8, 6, 5, 3, 1];
  const at = (d) => now - d * DAY;
  const items = {};
  const put = (item, level, d, tries, seed) => {
    items[item] = { level, tries, first: { at: at(d), ink: shaky(item, 6, seed) }, good: { at: tries.at(-1).at, ink: shaky(item, 2.2, seed + 1) } };
  };
  const yes = (d, step, issue = null) => ({ at: at(d), step, ok: true, issue });
  TEACHING_ORDER.slice(0, 19).forEach((l, i) => {
    const d = ago[Math.min(i, 13)];
    const tries = [yes(d, 'trace')];
    if (i < 17) tries.push(i % 4 === 1 ? { at: at(d), step: 'copy', ok: false, issue: 'shape' } : yes(d, 'copy', i % 3 === 0 ? 'high' : null), yes(d, 'copy', i % 5 === 2 ? 'start' : null));
    if (i < 15) [0, 4, 9].filter((k) => d - k > 0).forEach((k) => tries.push(yes(d - k, k ? 'listen' : 'memory')));
    put(l, i < 15 ? 3 : i < 17 ? 2 : 1, d, tries, i);
    if (i >= 17) delete items[l].good;
  });
  // The reason Sam is here: b keeps coming out as d.
  const slip = (d) => ({ at: at(d), step: 'memory', ok: false, issue: 'wrong', saw: 'd' });
  items.b = { level: 2, tries: [yes(9, 'trace'), yes(9, 'copy'), slip(8), yes(6, 'copy'), slip(5), slip(3), slip(1)], first: { at: at(9), ink: shaky('b', 6, 3) }, good: { at: at(6), ink: shaky('b', 3, 5) }, miss: { at: at(1), ink: shaky('d', 4, 3) } };
  put('dog', 3, 12, [yes(12, 'copy'), yes(12, 'memory'), yes(6, 'listen')], 4);
  put('cat', 2, 5, [yes(5, 'copy')], 7);
  // Each letter of a check is one more try, just as when a real child does one.
  const check = (d, right, shake) => {
    const ink = Object.fromEntries([...right, 'b'].map((l, i) => [l, shaky(l === 'b' ? 'd' : l, shake, i)]));
    for (const [l, k] of Object.entries(ink)) {
      const e = items[l];
      const now = l === 'b' ? { at: at(d), step: 'check', ok: false, issue: 'wrong', saw: 'd' } : yes(d, 'check');
      e.tries = [...e.tries, now].sort((a, b) => a.at - b.at);
      if (at(d) < e.first.at) e.first = { at: at(d), ink: k };
    }
    return { at: at(d), right: [...right], ink };
  };
  const line = (item, colour, dx, dy, k) => layout(item).strokes.map((s) => ({ colour, ink: s.map(([x, y]) => [x * k + dx, y * k + dy]) }));
  return cleanChild({
    name: 'Sam',
    shell: 'ocean',
    example: true,
    items,
    days: ago.map((d) => dayOf(at(d))),
    checks: [check(27, 'coliat', 7), check(1, 'coadgqlituhnmr', 2.5)],
    drawings: [{ id: 'house', lines: [...line('#square', '#B5470D', 0, 0, 1), ...line('#triangle', '#C42B5E', -8, -70, 1.14), ...line('#circle', '#1F6FA8', 26, 34, 0.35)] }],
  });
}
export const addExample = () => join(makeExample());
