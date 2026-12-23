import { useEffect, useMemo, useRef, useState } from 'react';
import { resample, toPoints } from './letters.js';
import Snail from './Snail.jsx';

export const Cloud = ({ x, y, s = 1 }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M-34 12 a12 12 0 0 1 3 -23 a18 18 0 0 1 33 -7 a14 14 0 0 1 22 9 a11 11 0 0 1 6 21 Z" />
);

/** Sky, grass and earth: tall letters reach the sky, small ones sit in the grass, tails go underground. */
export function Bands({ x, y, w, h, line = 1, scenic = false }) {
  const at = (f) => x + w * f;
  return (
    <g className="bands">
      <rect x={x} y={y} width={w} height={40 - y + 0.5} fill="var(--sky)" />
      {scenic && (
        <g>
          <g fill="#fff" fillOpacity=".7">
            <Cloud x={at(0.09)} y={y + h * 0.2} s={h / 300} />
            <Cloud x={at(0.9)} y={y + h * 0.17} s={h / 380} />
          </g>
          <ellipse cx={at(0.14)} cy="46" rx={w * 0.26} ry="34" fill="#bcdfd2" />
          <ellipse cx={at(0.86)} cy="48" rx={w * 0.3} ry="44" fill="#bcdfd2" />
          <ellipse cx={at(0.52)} cy="46" rx={w * 0.24} ry="20" fill="#c6e4dc" />
        </g>
      )}
      <rect x={x} y={40} width={w} height={60.5} fill="var(--grass)" />
      <rect x={x} y={100} width={w} height={y + h - 100} fill="var(--earth)" />
      <line x1={x} x2={x + w} y1={40} y2={40} stroke="var(--leaf)" strokeOpacity=".55" strokeWidth={1.2 * line} strokeDasharray={`${7 * line} ${6 * line}`} />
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
export function Starts({ strokes }) {
  return strokes.map((s, i) => {
    const [x, y] = s[0];
    const [nx, ny] = resample(s, 4)[Math.min(4, resample(s, 4).length - 1)];
    // Sit beside the stroke, not on it, and step aside when two strokes share a start.
    const d = Math.hypot(nx - x, ny - y) || 1;
    const shared = strokes.slice(0, i).filter((o) => Math.hypot(o[0][0] - x, o[0][1] - y) < 12).length;
    const side = shared ? 1 : -1;
    const cx = x + (side * Math.abs(ny - y) * 13) / d - ((nx - x) * 4) / d;
    const cy = y - (Math.abs(nx - x) * 13) / d - ((ny - y) * 4) / d;
    return (
      <g key={i}>
        <circle cx={cx} cy={cy} r="7.5" fill="var(--ink)" />
        <text x={cx} y={cy} className="start-number" textAnchor="middle" dominantBaseline="central">
          {i + 1}
        </text>
      </g>
    );
  });
}

export const SnailAt = ({ at, shell, size = 0.62, faceLeft = false, ...rest }) => (
  <g transform={`translate(${at[0]} ${at[1]}) scale(${faceLeft ? -size : size} ${size})`}>
    <Snail shell={shell} {...rest} />
  </g>
);

const LIFT = 26; // the pause between strokes, in units of trail
/** The snail crawls along the strokes and leaves its trail behind. */
export function Crawl({ strokes, shell, speed = 90, from = 0, width = 9, onEnd, happy }) {
  const paths = useMemo(() => strokes.map((s) => resample(s, 2)), [strokes]);
  const total = paths.reduce((n, p) => n + p.length * 2 + LIFT, 0);
  const [at, setAt] = useState(from);
  const end = useRef(onEnd);
  useEffect(() => {
    end.current = onEnd;
  });
  useEffect(() => {
    let raf;
    let last;
    let pos = from;
    const tick = (t) => {
      pos += last === undefined ? 0 : (Math.min(t - last, 50) / 1000) * speed;
      last = t;
      setAt(pos);
      if (pos < total) raf = requestAnimationFrame(tick);
      else end.current?.();
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [from, total, speed]);

  let left = at;
  let head = paths[0]?.[0] ?? [0, 100];
  let faceLeft = false;
  const shown = [];
  for (const p of paths) {
    if (left <= 0) break;
    const n = Math.min(p.length, Math.ceil(left / 2));
    shown.push(p.slice(0, n));
    head = p[n - 1];
    faceLeft = p[Math.max(0, n - 6)][0] - head[0] > 3;
    left -= p.length * 2 + LIFT;
  }
  return (
    <>
      <Strokes strokes={shown} stroke={shell} strokeWidth={width} />
      <SnailAt at={head} shell={shell} faceLeft={faceLeft} happy={happy} />
    </>
  );
}

/** Two slow clouds behind the menus. Never behind writing. */
export const Drift = () => (
  <svg className="drift" viewBox="0 0 1200 200" preserveAspectRatio="xMidYMid slice" aria-hidden="true" fill="#fff" fillOpacity=".75">
    <Cloud x={420} y={60} s={1.5} />
    <Cloud x={840} y={110} s={1.1} />
  </svg>
);

export const Hills = () => (
  <svg className="hills" viewBox="0 0 1200 300" preserveAspectRatio="none" aria-hidden="true">
    <ellipse cx="180" cy="320" rx="380" ry="150" fill="#bcdfd2" />
    <ellipse cx="1010" cy="330" rx="420" ry="200" fill="#bcdfd2" />
    <ellipse cx="620" cy="330" rx="360" ry="110" fill="#c6e4dc" />
  </svg>
);
