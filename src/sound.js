import { getState } from './store.js';

const synth = globalThis.speechSynthesis;
synth?.getVoices(); // The list arrives late on some tablets, so ask early.

const REGION = { es: 'es-ES', fr: 'fr-FR', de: 'de-DE', it: 'it-IT' };
const GOOD = /Samantha|Daniel|Serena|Karen|Moira|Kate|Ava|Allison|Thomas|Audrey|Anna|Petra|Mónica|Monica|Alice|Federica|Zira|Hazel|David/;
const regionOf = (lang) => REGION[lang] ?? (/^en-/.test(navigator.language) ? navigator.language : 'en-GB');
const langOf = (voice) => voice.lang.replace('_', '-');
/** Only voices that live on this device. Some browsers also offer ones that send every word to a server, children's names included. */
const voicesFor = (lang) => (synth?.getVoices() ?? []).filter((v) => v.localService && langOf(v).startsWith(lang));
/** False when this device can't speak a language without the internet. */
export const canSay = (lang = 'en') => Boolean(synth) && (voicesFor(lang).length > 0 || (!synth.getVoices().length && performance.now() < 5000)); // the list may still be on its way

export function say(text, lang = 'en', after = false) {
  if (!getState().sound || !canSay(lang)) return;
  if (!after) synth.cancel();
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
export const hush = () => synth?.cancel();

let ctx;
let woken = false;
// Tablets only let a page make sound after a real tap, and take it away again when the screen has been off.
globalThis.addEventListener?.(
  'pointerup',
  () => {
    if (!getState().sound) return;
    if (!woken) synth?.speak(new SpeechSynthesisUtterance(''));
    woken = true;
    try {
      ctx ??= new AudioContext();
      if (ctx.state !== 'running') ctx.resume();
    } catch {
      // No audio on this device; the screen says the same thing.
    }
  },
  true,
);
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
