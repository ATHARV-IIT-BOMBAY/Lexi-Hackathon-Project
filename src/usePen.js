import { useCallback, useEffect, useRef } from 'react';

// In screen pixels, so it is the same for big and small writing. Ten are about 2 mm on a tablet.
const STILL = 10; // less than this is a hand that trembles, not one that moves
const SMUDGE = 40; // a hand that settles leaves a mark no longer than this
const PAUSE = 250; // a touch that hasn't moved for this many milliseconds is resting
const PEN_RULES = 4000; // after a pen, touches are taken for a palm for this many milliseconds
let lastPen = -Infinity; // kept between letters, so a palm is still a palm on the next one

const now = () => performance.now();
const spot = (e) => [e.clientX, e.clientY];
const apart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
/** Measures how far a touch moves from here on. */
function measureAgain(touch) {
  touch.from = touch.still;
  touch.points = touch.points.slice(-1);
  touch.far = 0;
}
/** Is `mine` writing, and `first` only a hand? Either `first` rests, or `mine` has gone much further. */
const writes = (mine, first) =>
  mine.far > STILL && ((!mine.isHand && now() - first.since > (first.far < SMUDGE ? PAUSE : 3 * PAUSE)) || mine.far > 2 * Math.max(first.far, STILL));

/**
 * Turns touches into strokes, in letter units.
 * A pen always wins over fingers and palms. Without one, a finger that writes wins over a hand that rests.
 * onCancel: forget the stroke just begun, it was a hand. onBreak: the tablet took the touch away halfway.
 */
export function usePen({ onStart, onMove, onEnd, onCancel = onEnd, onBreak = onCancel, onPen }) {
  const svg = useRef(null);
  const active = useRef(null);
  const sawPen = useRef(false);
  const touches = useRef(new Map()); // every finger or palm that is down

  // Without this, a long press selects text and Scribble may swallow quick strokes on an iPad.
  const ref = useCallback((el) => {
    svg.current = el;
    // Except for two fingers on a page that is still zoomed in: that is the way out.
    const stop = (e) => (e.touches.length > 1 && document.documentElement.classList.contains('zoomed')) || (e.cancelable && e.preventDefault());
    el?.addEventListener('touchstart', stop, { passive: false });
    el?.addEventListener('touchmove', stop, { passive: false });
  }, []);
  useEffect(() => {
    const down = touches.current;
    return () => down.clear();
  }, []);

  const toUnits = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current.getScreenCTM().inverse());
    return [p.x, p.y];
  };
  const drop = () => {
    if (active.current !== null) onCancel?.();
    active.current = null;
  };
  /** From here on this touch writes. How far the others move is measured from now, so a palm that slides along a word stays a palm. */
  const begin = (id, points) => {
    active.current = id;
    touches.current.forEach((touch, other) => other !== id && measureAgain(touch));
    onStart(points[0]);
    if (points.length > 1) onMove(points.slice(1));
  };
  /** The first touch turned out to be a hand, and this one is writing. Nothing it wrote so far is lost. */
  const takeOver = (id, mine, hand) => {
    if (hand.far < SMUDGE || hand.tookOver) drop();
    else onEnd?.();
    [hand.isHand, mine.isHand, mine.tookOver] = [true, false, true];
    begin(id, mine.points);
  };

  return {
    ref,
    onPointerDown(e) {
      if (e.button > 0) return;
      if (e.pointerType === 'pen') {
        drop(); // What was down before the pen is a hand.
        if (!sawPen.current) onPen?.(); // And so are small marks it left on this page. Whole letters stay.
        sawPen.current = true;
        lastPen = now();
      } else if (e.pointerType === 'touch') {
        if (now() - lastPen < PEN_RULES) return;
        touches.current.set(e.pointerId, { points: [toUnits(e)], from: spot(e), still: spot(e), since: now(), far: 0 });
      }
      try {
        svg.current.setPointerCapture(e.pointerId);
      } catch {
        // The touch has already ended.
      }
      if (active.current === null) begin(e.pointerId, [toUnits(e)]);
    },
    onPointerMove(e) {
      if (e.pointerType === 'pen') lastPen = now();
      const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
      const points = (all.length ? all : [e]).map(toUnits);
      const mine = touches.current.get(e.pointerId);
      if (mine) {
        mine.points.push(...points);
        mine.far = Math.max(mine.far, apart(mine.from, spot(e)));
        if (apart(mine.still, spot(e)) > STILL) [mine.still, mine.since] = [spot(e), now()];
      }
      if (active.current === e.pointerId) return onMove(points);
      const first = touches.current.get(active.current);
      if (mine && first && writes(mine, first)) takeOver(e.pointerId, mine, first);
    },
    onPointerUp(e) {
      const mine = touches.current.get(e.pointerId);
      const first = touches.current.get(active.current);
      touches.current.delete(e.pointerId);
      if (active.current !== e.pointerId) {
        // A quick stroke beside a hand that has only just settled.
        if (!mine || !first || mine.isHand || mine.far < SMUDGE || first.far >= SMUDGE) return;
        takeOver(e.pointerId, mine, first);
      }
      active.current = null;
      onEnd?.();
    },
    onPointerCancel(e) {
      touches.current.delete(e.pointerId);
      if (active.current !== e.pointerId) return;
      active.current = null;
      onBreak?.();
    },
  };
}
