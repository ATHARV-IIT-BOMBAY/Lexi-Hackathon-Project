import { getState } from './store.js';

const LOCALE = { en: 'en', es: 'es', fr: 'fr', de: 'de', it: 'it' };
export function say(text, lang = 'en', after = false) {
  if (!getState().sound || !('speechSynthesis' in window)) return;
  if (!after) window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = LOCALE[lang];
  const voices = window.speechSynthesis.getVoices().filter((v) => v.lang.startsWith(u.lang));
  u.voice = voices.find((v) => /Samantha|Google|Natural|Serena|Karen/.test(v.name)) ?? voices[0] ?? null;
  u.rate = 0.85;
  window.speechSynthesis.speak(u);
}
export const hush = () => window.speechSynthesis?.cancel();

let ctx;
/** A few soft notes, only when a child finishes something. */
function play(notes) {
  if (!getState().sound) return;
  try {
    ctx ??= new AudioContext();
    ctx.resume();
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
  } catch {
    // No audio on this device; the screen says the same thing.
  }
}
export const chime = () => play([523.25, 783.99]);
export const grow = () => play([392, 523.25, 659.25, 783.99]);
export const pop = () => play([659.25]);
