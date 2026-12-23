import { useEffect, useRef, useState } from 'react';

/** Element size, so the drawing can fill any tablet without distorting the letters. */
export function useSize() {
  const ref = useRef(null);
  const [size, setSize] = useState(() => ({ w: window.innerWidth, h: window.innerHeight }));
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setSize({ w: e.contentRect.width || 4, h: e.contentRect.height || 3 }));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, size];
}
