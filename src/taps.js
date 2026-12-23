// Children rest a thumb on the glass, or slide a little while they tap. Browsers make no click from either, so Lexi does.
// The other way around, a hand that only lay on a button presses nothing when it is lifted.
const TAPPED = 'button, summary, input[type=radio], input[type=checkbox]';
const down = new Map();
let unwanted = null; // a click that must not count: one Lexi has already made itself, or one from a resting hand
let pen = -Infinity; // when a stylus last touched the glass
let finger = -Infinity; // when a finger last began to write

addEventListener(
  'pointerdown',
  (e) => {
    if (e.pointerType === 'pen') pen = performance.now();
    else if (e.target.closest?.('.writing')) finger = performance.now();
    const el = e.pointerType !== 'mouse' && e.target.closest?.(TAPPED);
    if (el) down.set(e.pointerId, { el, at: performance.now() });
  },
  true,
);
addEventListener('pointercancel', (e) => down.delete(e.pointerId), true);
addEventListener(
  'pointerup',
  (e) => {
    const { el, at } = down.get(e.pointerId) ?? {};
    down.delete(e.pointerId);
    // Nobody taps for two seconds. And while somebody writes, whatever lies on a button is the other hand.
    const held = performance.now() - at;
    if (el && e.pointerType === 'touch' && (held > 2000 || pen > at || (finger > at && held > 300))) {
      unwanted = { el, at: performance.now() };
      return;
    }
    if (!el || document.elementFromPoint(e.clientX, e.clientY)?.closest(TAPPED) !== el) return;
    let came = false;
    const seen = () => (came = true);
    el.addEventListener('click', seen, { once: true });
    setTimeout(() => {
      el.removeEventListener('click', seen);
      if (came || !el.isConnected || el.disabled) return;
      el.click();
      unwanted = { el, at: performance.now() };
    }, 60);
  },
  true,
);
addEventListener(
  'click',
  (e) => {
    if (!e.isTrusted || !unwanted || unwanted.el !== e.target.closest?.(TAPPED) || performance.now() - unwanted.at > 500) return;
    e.stopPropagation();
    e.preventDefault();
  },
  true,
);
