// Children rest a thumb on the glass, or slide a little while they tap. Browsers make no click from either, so Lexi does.
const TAPPED = 'button, summary, input[type=radio], input[type=checkbox]';
const down = new Map();
let made = null; // the click Lexi made itself, in case the browser's own still turns up

addEventListener(
  'pointerdown',
  (e) => {
    const el = e.pointerType !== 'mouse' && e.target.closest?.(TAPPED);
    if (el) down.set(e.pointerId, el);
  },
  true,
);
addEventListener('pointercancel', (e) => down.delete(e.pointerId), true);
addEventListener(
  'pointerup',
  (e) => {
    const el = down.get(e.pointerId);
    down.delete(e.pointerId);
    if (!el || document.elementFromPoint(e.clientX, e.clientY)?.closest(TAPPED) !== el) return;
    let came = false;
    const seen = () => (came = true);
    el.addEventListener('click', seen, { once: true });
    setTimeout(() => {
      el.removeEventListener('click', seen);
      if (came || !el.isConnected || el.disabled) return;
      el.click();
      made = { el, at: performance.now() };
    }, 60);
  },
  true,
);
addEventListener(
  'click',
  (e) => {
    if (!e.isTrusted || made?.el !== e.target.closest?.(TAPPED) || performance.now() - made.at > 500) return;
    e.stopPropagation();
    e.preventDefault();
  },
  true,
);
