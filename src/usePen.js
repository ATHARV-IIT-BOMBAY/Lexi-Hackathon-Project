import { useCallback, useEffect, useRef } from 'react';

const STILL = 6; // a hand at rest moves less than this, in letter units
const PEN_RULES = 10000; // after a pen, touches are taken for a palm for this many milliseconds
let lastPen = -Infinity; // kept between letters, so a palm is still a palm on the next one

/**
 * Turns touches into strokes, in letter units.
 * A pen always wins over fingers and palms. Without one, a finger that writes wins over a hand that only rests.
 * onCancel: forget the stroke just begun. onPen: a pen has arrived, so everything before it came from a hand.
 */
export function usePen({ onStart, onMove, onEnd, onCancel = onEnd, onPen }) {
  const svg = useRef(null);
  const active = useRef(null);
  const touches = useRef(new Map()); // every finger or palm that is down: its points so far
  const sawPen = useRef(false);

  // Without this, a long press selects text and Scribble may swallow quick strokes on an iPad.
  const ref = useCallback((el) => {
    svg.current = el;
    const stop = (e) => e.preventDefault();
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
  const travelled = (points) => Math.max(...points.map((p) => Math.hypot(p[0] - points[0][0], p[1] - points[0][1])));
  const drop = () => {
    if (active.current !== null) onCancel?.();
    active.current = null;
  };

  return {
    ref,
    onPointerDown(e) {
      if (e.button > 0) return;
      const pen = e.pointerType === 'pen';
      if (pen) {
        drop();
        if (!sawPen.current) onPen?.();
        sawPen.current = true;
        lastPen = performance.now();
      } else if (e.pointerType === 'touch') {
        if (performance.now() - lastPen < PEN_RULES) return;
        touches.current.set(e.pointerId, [toUnits(e)]);
      }
      try {
        svg.current.setPointerCapture(e.pointerId);
      } catch {
        // The touch has already ended.
      }
      if (active.current !== null) return;
      active.current = e.pointerId;
      onStart(toUnits(e));
    },
    onPointerMove(e) {
      if (e.pointerType === 'pen') lastPen = performance.now();
      const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
      const points = (all.length ? all : [e]).map(toUnits);
      const mine = touches.current.get(e.pointerId);
      mine?.push(...points);
      if (active.current === e.pointerId) return onMove(points);
      // Another touch is writing while the first one only rests: that first one is a palm.
      const resting = touches.current.get(active.current);
      if (mine && resting && travelled(resting) < STILL && travelled(mine) > STILL) {
        drop();
        active.current = e.pointerId;
        onStart(mine[0]);
        onMove(mine.slice(1));
      }
    },
    onPointerUp(e) {
      touches.current.delete(e.pointerId);
      if (active.current !== e.pointerId) return;
      active.current = null;
      onEnd?.();
    },
    onPointerCancel(e) {
      touches.current.delete(e.pointerId);
      if (active.current === e.pointerId) drop();
    },
  };
}
