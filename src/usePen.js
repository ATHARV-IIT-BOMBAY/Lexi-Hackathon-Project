import { useRef } from 'react';

/** Pointer position in letter units. A pen, once used, takes over from fingers and palms. */
export function usePen({ onStart, onMove, onEnd }) {
  const svg = useRef(null);
  const active = useRef(null);
  const penSeen = useRef(false);
  const toUnits = (e) => {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current.getScreenCTM().inverse());
    return [p.x, p.y];
  };
  const finish = (e) => {
    if (active.current !== e.pointerId) return;
    active.current = null;
    onEnd?.();
  };
  return {
    ref: svg,
    onPointerDown(e) {
      if (e.pointerType === 'pen') {
        if (!penSeen.current && active.current !== null) onEnd?.();
        penSeen.current = true;
      } else if (penSeen.current || active.current !== null) return;
      if (e.button > 0) return;
      active.current = e.pointerId;
      svg.current.setPointerCapture?.(e.pointerId);
      onStart(toUnits(e));
    },
    onPointerMove(e) {
      if (active.current !== e.pointerId) return;
      const all = e.nativeEvent.getCoalescedEvents?.() ?? [];
      onMove((all.length ? all : [e]).map(toUnits));
    },
    onPointerUp: finish,
    onPointerCancel: finish,
  };
}
