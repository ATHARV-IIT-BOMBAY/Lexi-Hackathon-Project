import { getState } from './store.js';
import pack from './voice.bin?url';

const synth = globalThis.speechSynthesis;
synth?.getVoices(); // The list arrives late on some tablets, so ask early.

const REGION = { es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT' };
const GOOD = /Samantha|Daniel|Serena|Karen|Moira|Kate|Ava|Allison|Thomas|Audrey|Anna|Petra|Mónica|Monica|Alice|Federica|Zira|Hazel|David/;
const regionOf = (lang) => REGION[lang] ?? (/^en-/.test(navigator.language) ? navigator.language : 'en-GB');
const langOf = (voice) => voice.lang.replace('_', '-');
/** Only voices that live on this device. Some browsers also offer ones that send every word to a server, children's names included. */
const voicesFor = (lang) => (synth?.getVoices() ?? []).filter((v) => v.localService && langOf(v).startsWith(lang));
const onDevice = (lang) => Boolean(synth) && (voicesFor(lang).length > 0 || (!synth.getVoices().length && performance.now() < 5000)); // the list may still be on its way

// Every English sentence was recorded beforehand (see training/voice), so Lexi sounds the same on every tablet and needs no internet.
let index; // {sentence: [start, length]}
let file = new Uint8Array(1 << 20);
let here = 0; // how many bytes have arrived
let loading = true;
export const recordings = (async () => {
  try {
    const answer = await fetch(pack);
    if (!answer.ok) throw new Error(answer.status);
    const reader = answer.body.getReader();
    let start;
    // The lines a child hears first are at the front, so each one can play as soon as it is here.
    for (let part; !(part = await reader.read()).done; ) {
      const end = here + part.value.length;
      if (end > file.length) {
        const bigger = new Uint8Array(Math.max(end, file.length * 2));
        bigger.set(file);
        file = bigger;
      }
      file.set(part.value, here);
      here = end;
      if (!start && here > 4) start = 4 + new DataView(file.buffer).getUint32(0, true);
      if (!index && here >= start) {
        index = JSON.parse(new TextDecoder().decode(file.subarray(4, start)));
        for (const place of Object.values(index)) place[0] += start;
      }
    }
  } catch {
    index = undefined; // The tablet's own voice does it all.
  }
  loading = false;
})();
const american = /^en-(US|PH)/.test(navigator.language);
const placeOf = (sentence) => (!american && index[`zed ${sentence}`]) || index[sentence];
/** The recordings of a text, false while they are still on their way, or null when it wasn't recorded. */
function clipsFor(text) {
  if (!index) return loading ? false : null;
  const places = text.split(/(?<=[.?!])\s+/).map(placeOf);
  if (places.includes(undefined)) return null;
  if (places.some(([start, length]) => start + length > here)) return loading ? false : null;
  return places.map(([start, length]) => file.slice(start, start + length).buffer);
}

/** False when nothing here can speak a language without the internet. */
export const canSay = (lang = 'en') => (lang === 'en' && Boolean(loading || index)) || onDevice(lang);

let turn = 0; // a new sentence, or hush, makes the one before it stop
let playing = [];
function stop() {
  turn++;
  playing.forEach((s) => s.stop());
  playing = [];
  synth?.cancel();
}

let line; // what is being said, so that the next part can wait for it
export function say(text, lang = 'en', after = false) {
  if (!getState().sound) return;
  if (!after) stop();
  const mine = turn;
  line = Promise.resolve(after && line).then(() => mine === turn && (lang === 'en' && !after ? perform(text, mine) : speak(text, lang)));
}
async function perform(text, mine) {
  // On a very slow connection the tablet's own voice helps out until they are here.
  let found = clipsFor(text);
  for (const late = performance.now() + 2500; found === false && performance.now() < late; found = clipsFor(text)) {
    await new Promise((done) => setTimeout(done, 50));
    if (mine !== turn) return;
  }
  // A child's own name or word can't be recorded beforehand. Then the tablet's voice says all of it, not half.
  if (!found) return speak(text, 'en');
  await awake;
  try {
    const sounds = await Promise.all(found.map((clip) => ctx.decodeAudioData(clip)));
    if (mine !== turn) return;
    let at = ctx.currentTime + 0.03;
    playing = sounds.map((buffer) => {
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(at);
      at += buffer.duration + 0.22;
      return source;
    });
  } catch {
    if (mine === turn) speak(text, 'en');
  }
}
function speak(text, lang) {
  if (!onDevice(lang)) return;
  // Voices read a lone "a" as "uh". Here it is nearly always the letter's name.
  const u = new SpeechSynthesisUtterance(lang === 'en' ? text.replace(/\ba(?=[.,?!]| goes\b| is for\b)/g, 'A') : text);
  const here = voicesFor(lang);
  const near = here.filter((v) => langOf(v) === regionOf(lang));
  const pool = near.length ? near : here;
  u.voice = pool.find((v) => v.default) ?? pool.find((v) => GOOD.test(v.name)) ?? pool[0] ?? null;
  u.lang = u.voice?.lang ?? regionOf(lang);
  u.rate = 0.85;
  synth.speak(u);
}
export const hush = stop;

let ctx;
let woken = false;
let wake;
const awake = new Promise((done) => (wake = done));
// Tablets only let a page make sound after a real tap, and take it away again when the screen has been off.
function wakeUp() {
  if (!woken) synth?.speak(new SpeechSynthesisUtterance(''));
  woken = true;
  try {
    // Without this, an iPad set to silent would play none of it.
    if (navigator.audioSession) navigator.audioSession.type = 'playback';
    ctx ??= new AudioContext();
    if (ctx.state !== 'running') ctx.resume();
    wake();
  } catch {
    // No audio on this device; the screen says the same thing.
  }
}
for (const tap of ['pointerup', 'keydown']) addEventListener(tap, wakeUp, true);
/** A few soft notes, only when a child finishes something. */
function play(notes) {
  if (!getState().sound || ctx?.state !== 'running') return;
  notes.forEach((f, i) => {
    const at = ctx.currentTime + i * 0.13;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = f;
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(0.16, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, at + 0.5);
    osc.connect(gain).connect(ctx.destination);
    osc.start(at);
    osc.stop(at + 0.5);
  });
}
export const chime = () => play([523.25, 783.99]);
export const grow = () => play([392, 523.25, 659.25, 783.99]);
export const pop = () => play([659.25]);
