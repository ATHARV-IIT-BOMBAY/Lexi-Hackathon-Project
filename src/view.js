const LINES = { big: 1, medium: 1.45, small: 2 };
/** The part of the land to show: letters as large as fits between the words above and the buttons below. */
export function viewFor({ w, h }, [top, bottom], x0, x1, lines = 'big') {
  const free = Math.max(h - top - bottom, 90);
  const scale = Math.min(h / 262, free / 160, w / (x1 - x0 + 70)) / LINES[lines];
  return { x: (x0 + x1) / 2 - w / scale / 2, y: -14 - (top + (free - 160 * scale) / 2) / scale, w: w / scale, h: h / scale };
}
