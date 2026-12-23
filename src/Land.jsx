import { useEffect, useRef, useState } from 'react';
import { resample, toPoints } from './letters.js';
import { usePaths } from './usePaths.js';
import Snail from './Snail.jsx';

export const Cloud = ({ x, y, s = 1 }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M-34 12 a12 12 0 0 1 3 -23 a18 18 0 0 1 33 -7 a14 14 0 0 1 22 9 a11 11 0 0 1 6 21 Z" />
);

/** Sky, grass and earth: tall letters reach the sky, small ones sit in the grass, tails go underground. */
export function Bands({ x, y, w, h, line = 1, scenic = false, clouds = [[0.09, 0.24], [0.92, 0.19]], children }) {
  const at = (f) => x + w * f;
  return (
    <g>
      <rect x={x} y={y} width={w} height={40 - y + 0.5} fill="var(--sky)" />
      {scenic && (
        <g>
          <g fill="#fff" fillOpacity=".7">
            {clouds.map(([cx, cy], i) => (
              <Cloud key={i} x={at(cx)} y={y + h * cy} s={h / (320 + i * 80)} />
            ))}
          </g>
          <ellipse cx={at(0.14)} cy="46" rx={w * 0.26} ry="34" fill="var(--hill)" />
          <ellipse cx={at(0.86)} cy="48" rx={w * 0.3} ry="44" fill="var(--hill)" />
          <ellipse cx={at(0.52)} cy="46" rx={w * 0.24} ry="20" fill="var(--hill-far)" />
        </g>
      )}
      {children}
      <rect x={x} y={40} width={w} height={60.5} fill="var(--grass)" />
      <rect x={x} y={100} width={w} height={y + h - 100} fill="var(--earth)" />
      <line className="midline" x1={x} x2={x + w} y1={40} y2={40} stroke="var(--leaf)" strokeOpacity=".82" strokeWidth={1.3 * line} strokeDasharray={`${7 * line} ${6 * line}`} />
      <line x1={x} x2={x + w} y1={100} y2={100} stroke="var(--leaf)" strokeWidth={2.6 * line} />
      {scenic && (
        <>
          <g fill="#cba67f">
            {[[0.05, 122, 9], [0.16, 150, 6], [0.3, 158, 10], [0.7, 154, 7], [0.83, 126, 11], [0.95, 146, 7]].map(([f, cy, r]) => (
              <ellipse key={f} cx={at(f)} cy={cy} rx={r} ry={r * 0.6} />
            ))}
          </g>
          <g fill="none" stroke="var(--leaf)" strokeWidth="2.2" strokeLinecap="round">
            {[0.03, 0.09, 0.92, 0.975].map((f) => (
              <path key={f} d={`M${at(f)} 100 q-1 -8 -6 -11 M${at(f)} 100 v-14 M${at(f)} 100 q1 -8 6 -11`} />
            ))}
          </g>
        </>
      )}
    </g>
  );
}

export const Strokes = ({ strokes, ...props }) => (
  <g fill="none" strokeLinecap="round" strokeLinejoin="round" {...props}>
    {strokes.map((s, i) => (
      <polyline key={i} points={toPoints(s.length === 1 ? [s[0], s[0]] : s)} />
    ))}
  </g>
);

/** Numbered dots showing where each stroke begins. */
export function Starts({ strokes, fill = 'var(--ink)' }) {
  return strokes.map((s, i) => {
    const [x, y] = s[0];
    const ahead = resample(s, 4);
    const [nx, ny] = ahead[Math.min(4, ahead.length - 1)];
    // Sit beside the stroke, not on it, and step aside when two strokes share a start.
    const d = Math.hypot(nx - x, ny - y) || 1;
    const shared = strokes.slice(0, i).filter((o) => Math.hypot(o[0][0] - x, o[0][1] - y) < 12).length;
    const side = shared ? 1 : -1;
    const cx = x + (side * Math.abs(ny - y) * 13) / d - ((nx - x) * 4) / d;
    const cy = y - (Math.abs(nx - x) * 13) / d - ((ny - y) * 4) / d;
    return (
      <g key={i}>
        <circle cx={cx} cy={cy} r="7.5" fill={fill} />
        <text x={cx} y={cy} className="start-number" textAnchor="middle" dominantBaseline="central">
          {i + 1}
        </text>
      </g>
    );
  });
}

export const SnailAt = ({ at, shell, size = 0.62, lean = [0, false], hop, ...rest }) => (
  <g transform={`translate(${at[0]} ${at[1]}) rotate(${lean[0]}) scale(${lean[1] ? -size : size} ${size})`}>
    <g key={hop} className={hop ? 'hop' : undefined}>
      <Snail shell={shell} {...rest} />
    </g>
  </g>
);

const LIFT = 34; // the pause between strokes, in units of trail
/** The snail crawls along the strokes and leaves its trail behind. Between strokes it tucks in and pops out at the next one. `wait` is in seconds. */
export function Crawl({ strokes, shell, speed = 90, width = 9, size = 0.52, wait = 0, onEnd, happy, finished = false }) {
  const paths = usePaths(strokes);
  const total = paths.reduce((n, p) => n + p.points.length * 2 + LIFT, 0) - LIFT;
  const [at, setAt] = useState(finished ? total : 0);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    if (finished) return;
    let raf;
    let last;
    let pos = -wait * speed;
    const tick = (t) => {
      pos += last === undefined ? 0 : (Math.min(t - last, 50) / 1000) * speed;
      last = t;
      if (pos > 0) setAt(pos);
      if (pos < total) raf = requestAnimationFrame(tick);
      else end.current?.();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [total, speed, wait, finished]);

  let left = at;
  let head = paths[0]?.points[0] ?? [0, 100];
  let lean = paths[0]?.lean[0];
  let hiding = false;
  const shown = [];
  for (let i = 0; i < paths.length && left > 0; i++) {
    const { points, lean: leans } = paths[i];
    const n = Math.min(points.length, Math.ceil(left / 2));
    shown.push(points.slice(0, n));
    [head, lean] = [points[n - 1], leans[n - 1]];
    left -= points.length * 2;
    const next = paths[i + 1];
    if (next && left > 0 && left < LIFT) {
      hiding = true;
      if (left > LIFT / 2) [head, lean] = [next.points[0], next.lean[0]];
    }
    left -= LIFT;
  }
  return (
    <>
      <Strokes strokes={shown} stroke={shell} strokeWidth={width} />
      <SnailAt at={head} shell={shell} size={size} lean={lean} hiding={hiding} happy={happy} />
    </>
  );
}

/** Two clouds. Each page puts them where there are no words (see .cloud). */
export const Clouds = () =>
  [0, 1].map((i) => (
    <svg key={i} className="cloud" viewBox="-48 -34 90 48" aria-hidden="true">
      <Cloud x={0} y={0} />
    </svg>
  ));

export const Hills = () => (
  <svg className="hills" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
    <ellipse cx="180" cy="320" rx="380" ry="150" fill="var(--hill)" />
    <ellipse cx="1010" cy="330" rx="420" ry="200" fill="var(--hill)" />
    <ellipse cx="620" cy="330" rx="360" ry="110" fill="var(--hill-far)" />
  </svg>
);
