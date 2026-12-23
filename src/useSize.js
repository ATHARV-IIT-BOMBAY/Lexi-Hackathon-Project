import { useEffect, useRef, useState } from 'react';

/** Element size, so the drawing can fill any tablet without distorting the letters. */
export function useSize(first = { w: window.innerWidth, h: window.innerHeight }) {
  const ref = useRef(null);
  const [size, setSize] = useState(first);
  useEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width || first.w, h: e.contentRect.height || first.h }));
    ro.observe(ref.current);
    return () => ro.disconnect();
    // The first size is only a guess until the real one arrives.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return [ref, size];
}
export const wantsStill = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** After a change of screen or step, puts the keyboard and the screen reader at the top of the new one. */
export function useFreshFocus(key) {
  const ref = useRef(null);
  useEffect(() => {
    if (document.activeElement === document.body) ref.current?.focus({ preventScroll: true });
  }, [key]);
  return ref;
}
