/** "3 Dec", in the words and order this tablet uses. */
export const shortDate = (at) => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
export const fullDate = (at = Date.now()) => new Date(at).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
/** The last n days, oldest first and today last, each at noon so a clock change can't skip one. */
export const lastDays = (n) => Array.from({ length: n }, (_, i) => new Date(new Date().setHours(12, 0, 0, 0) - (n - 1 - i) * 86400000));
/** "today", "yesterday" or "5 days ago". */
export function ago(at) {
  const midnight = (t) => new Date(t).setHours(0, 0, 0, 0);
  const days = Math.round((midnight(Date.now()) - midnight(at)) / 86400000);
  return days < 1 ? 'today' : days === 1 ? 'yesterday' : `${days} days ago`;
}
