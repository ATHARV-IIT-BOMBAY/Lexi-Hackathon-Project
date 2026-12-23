import { useMemo } from 'react';
import { resample } from './letters.js';

/** Which way the snail leans at every point of a stroke, so it always crawls along the line and never slides down it. */
function leanings(path) {
  let flip = null;
  return path.map((_, i) => {
    const a = path[Math.max(0, i - 5)];
    const b = path[Math.min(path.length - 1, i + 2)];
    const angle = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI;
    if (flip === null) flip = Math.cos((angle * Math.PI) / 180) < -0.3;
    const lean = () => (((flip ? angle - 180 : angle) + 540) % 360) - 180;
    if (Math.abs(lean()) > 115) flip = !flip;
    return [lean(), flip];
  });
}
/** Strokes cut into even steps, with the snail's lean at each one. */
export const usePaths = (strokes) =>
  useMemo(
    () =>
      strokes.map((s) => {
        const points = resample(s, 2);
        return { points, lean: leanings(points) };
      }),
    [strokes],
  );
