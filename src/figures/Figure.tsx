import { memo, useEffect, useId, useState } from 'react';
import { FLOOR, poseAt, solve, type FigureDef, type Joint, type Segment, type Solved } from './rig';
import { FIGURES, FALLBACK } from './poses';

/**
 * Static "workout diagram" illustration of a move.
 *
 * The body is built from solid tapered shapes with soft shading: near-side
 * limbs light, far-side limbs darker, which gives a sense of depth. Moves with
 * motion show the start position as a faint ghost plus a dotted arrow, like a
 * printed exercise card. The muscle being stretched glows lime.
 */

type P = [number, number];

// ---------------------------------------------------------------- shapes

/** A tapered limb: two end circles joined by a quad, as one path. */
function capsule(a: P, b: P, ra: number, rb: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 0.001;
  const nx = -dy / len, ny = dx / len;
  const f = (v: number) => v.toFixed(2);
  const quad = `M${f(a[0] + nx * ra)} ${f(a[1] + ny * ra)}L${f(b[0] + nx * rb)} ${f(b[1] + ny * rb)}L${f(b[0] - nx * rb)} ${f(b[1] - ny * rb)}L${f(a[0] - nx * ra)} ${f(a[1] - ny * ra)}Z`;
  const circ = (c: P, r: number) => `M${f(c[0] - r)} ${f(c[1])}a${f(r)} ${f(r)} 0 1 0 ${f(r * 2)} 0a${f(r)} ${f(r)} 0 1 0 ${f(-r * 2)} 0Z`;
  return quad + circ(a, ra) + circ(b, rb);
}

const along = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const quadPoint = (p0: P, c: P, p2: P, t: number): P => [
  (1 - t) ** 2 * p0[0] + 2 * (1 - t) * t * c[0] + t * t * p2[0],
  (1 - t) ** 2 * p0[1] + 2 * (1 - t) * t * c[1] + t * t * p2[1],
];

// Limb thickness (canvas units).
const R = {
  thigh: [6.4, 4.4], shin: [4.3, 2.9], foot: [2.8, 2],
  upper: [3.9, 3], fore: [3, 2.3], hand: 2.5,
  neck: 2.7, headX: 6.6, headY: 7.4,
};

interface Shapes {
  legF: string; armF: string; torso: string; head: { c: P; rot: number }; legN: string; armN: string;
  seg: Record<Segment, string>;
}

function build(s: Solved): Shapes {
  const j = s.j;
  const front = s.view === 'front';
  const tw = front ? 1.45 : 1;

  const leg = (hip: Joint, knee: Joint, ankle: Joint, toe: Joint) =>
    capsule(j[hip], j[knee], R.thigh[0], R.thigh[1]) +
    capsule(j[knee], j[ankle], R.shin[0], R.shin[1]) +
    capsule(j[ankle], j[toe], R.foot[0], R.foot[1]);
  const arm = (sh: Joint, el: Joint, wr: Joint) => {
    const handEnd = along(j[el], j[wr], 1.12);
    return capsule(j[sh], j[el], R.upper[0], R.upper[1]) +
      capsule(j[el], j[wr], R.fore[0], R.fore[1]) +
      capsule(j[wr], handEnd, R.hand, R.hand * 0.8);
  };

  const mid = quadPoint(j.pelvis, s.spineCtrl, j.neck, 0.5);
  const chest = quadPoint(j.pelvis, s.spineCtrl, j.neck, 0.84);
  const torso =
    capsule(j.pelvis, mid, 7.6 * tw, 6.6 * tw) +
    capsule(mid, chest, 6.6 * tw, 8.2 * tw) +
    capsule(chest, j.neck, 7 * tw, R.neck) +
    capsule(j.neck, along(j.neck, j.head, 0.6), R.neck, R.neck);

  const dx = j.head[0] - j.neck[0], dy = j.head[1] - j.neck[1];
  const rot = (Math.atan2(dy, dx) * 180) / Math.PI + 90;

  return {
    legF: leg('hipF', 'kneeF', 'ankleF', 'toeF'),
    armF: arm('shoulderF', 'elbowF', 'wristF'),
    torso,
    head: { c: j.head, rot },
    legN: leg('hipN', 'kneeN', 'ankleN', 'toeN'),
    armN: arm('shoulderN', 'elbowN', 'wristN'),
    seg: {
      torso: capsule(j.pelvis, mid, 6, 5.2) + capsule(mid, chest, 5.2, 6.4),
      'armN-upper': capsule(j.shoulderN, j.elbowN, R.upper[0] * 0.8, R.upper[1] * 0.75),
      'armN-fore': capsule(j.elbowN, j.wristN, R.fore[0] * 0.8, R.fore[1] * 0.75),
      'armF-upper': capsule(j.shoulderF, j.elbowF, R.upper[0] * 0.8, R.upper[1] * 0.75),
      'armF-fore': capsule(j.elbowF, j.wristF, R.fore[0] * 0.8, R.fore[1] * 0.75),
      'legN-thigh': capsule(along(j.hipN, j.kneeN, 0.08), along(j.hipN, j.kneeN, 0.9), R.thigh[0] * 0.78, R.thigh[1] * 0.7),
      'legN-shin': capsule(along(j.kneeN, j.ankleN, 0.1), along(j.kneeN, j.ankleN, 0.85), R.shin[0] * 0.75, R.shin[1] * 0.7),
      'legF-thigh': capsule(along(j.hipF, j.kneeF, 0.08), along(j.hipF, j.kneeF, 0.9), R.thigh[0] * 0.78, R.thigh[1] * 0.7),
      'legF-shin': capsule(along(j.kneeF, j.ankleF, 0.1), along(j.kneeF, j.ankleF, 0.85), R.shin[0] * 0.75, R.shin[1] * 0.7),
    },
  };
}

// ---------------------------------------------------------------- pieces

function BodyShapes({ sh, ids }: { sh: Shapes; ids: Ids }) {
  return (
    <>
      <path d={sh.legF} fill={`url(#${ids.far})`} />
      <path d={sh.armF} fill={`url(#${ids.far})`} />
      <path d={sh.torso} fill={`url(#${ids.near})`} />
      <ellipse cx={sh.head.c[0]} cy={sh.head.c[1]} rx={R.headX} ry={R.headY}
        transform={`rotate(${sh.head.rot.toFixed(1)} ${sh.head.c[0]} ${sh.head.c[1]})`} fill={`url(#${ids.near})`} />
      <path d={sh.legN} fill={`url(#${ids.near})`} />
      <path d={sh.armN} fill={`url(#${ids.near})`} />
    </>
  );
}

function Arrow({ s, g }: { s: Solved; g: NonNullable<FigureDef['guides']>[number] }) {
  const c = s.j[g.at];
  const rad = (d: number) => (d * Math.PI) / 180;
  const pt = (a: number): P => [c[0] + Math.sin(rad(a)) * g.r, c[1] + Math.cos(rad(a)) * g.r];
  const p0 = pt(g.from), p1 = pt(g.to);
  const span = Math.abs(g.to - g.from);
  const full = span >= 359;
  const d = full
    ? `M${c[0] - g.r} ${c[1]} a${g.r} ${g.r} 0 1 0 ${g.r * 2} 0 a${g.r} ${g.r} 0 1 0 ${-g.r * 2} 0`
    : `M${p0[0].toFixed(1)} ${p0[1].toFixed(1)} A${g.r} ${g.r} 0 ${span > 180 ? 1 : 0} ${g.to > g.from ? 0 : 1} ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`;
  // arrowhead tangent at the end of the arc
  const end = full ? pt(g.from) : p1;
  const sign = g.to > g.from ? 1 : -1;
  const a = rad(full ? g.from : g.to);
  const tx = Math.cos(a) * sign, ty = -Math.sin(a) * sign;
  const nx = -ty, ny = tx;
  const head = `M${(end[0] + tx * 4).toFixed(1)} ${(end[1] + ty * 4).toFixed(1)}L${(end[0] + nx * 2.6).toFixed(1)} ${(end[1] + ny * 2.6).toFixed(1)}L${(end[0] - nx * 2.6).toFixed(1)} ${(end[1] - ny * 2.6).toFixed(1)}Z`;
  return (
    <g>
      <path d={d} fill="none" stroke="var(--lime)" strokeWidth={1.3} strokeDasharray="0.5 3.5" strokeLinecap="round" />
      <path d={head} fill="var(--lime)" />
    </g>
  );
}

function PropShapes({ s, def }: { s: Solved; def: FigureDef }) {
  return (
    <>
      {def.props?.map((p, i) => {
        switch (p.type) {
          case 'wall':
            return <rect key={i} x={p.x} y={6} width={5} height={FLOOR - 4} rx={1.5} fill="rgba(255,255,255,0.1)" />;
          case 'door':
            return (
              <g key={i} fill="rgba(255,255,255,0.12)">
                <rect x={p.x} y={8} width={4} height={FLOOR - 6} rx={1.5} />
                <rect x={p.x - 36} y={8} width={40} height={3.5} rx={1.5} />
              </g>
            );
          case 'block':
            return <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} rx={p.r ?? 5} fill="rgba(255,255,255,0.13)" />;
          case 'strap': {
            const a = s.j[p.from], b = s.j[p.to];
            return <path key={i} d={`M${a[0]} ${a[1]} L${b[0]} ${b[1]}`} stroke="var(--lime)" strokeWidth={1.4} strokeLinecap="round" />;
          }
          case 'mat':
            return <rect key={i} x={12} y={20} width={176} height={116} rx={16} fill="rgba(255,255,255,0.05)" />;
        }
      })}
    </>
  );
}

interface Ids { near: string; far: string; ghost: string; lime: string; shadow: string; soft: string }

interface Props {
  id: string;
  className?: string;
  /** Show a still picture (start position as a ghost) instead of moving. */
  still?: boolean;
}

export const Figure = memo(function Figure({ id, className, still }: Props) {
  const def: FigureDef = FIGURES[id] ?? FALLBACK;
  const u = useId().replace(/[^a-zA-Z0-9]/g, '');
  const ids: Ids = { near: `n${u}`, far: `f${u}`, ghost: `g${u}`, lime: `l${u}`, shadow: `s${u}`, soft: `b${u}` };

  // Moves with motion play a slow, eased loop between their key positions.
  const moving = def.frames.length > 1 && !still;
  const [t, setT] = useState(0);
  useEffect(() => {
    if (!moving || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0, last = 0;
    const start = performance.now();
    const loop = (now: number) => {
      if (now - last > 33) {
        last = now;
        setT(Math.max(0, now - start) / 1000);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [moving, id]);

  const main = solve(moving ? poseAt(def, t) : def.frames[def.frames.length - 1]);
  const ghost = def.frames.length > 1 && !moving ? solve(def.frames[0]) : null;
  const sh = build(main);
  const gh = ghost ? build(ghost) : null;
  const top = main.view === 'top';

  // contact shadow under the body
  const xs = Object.values(main.j).map((p) => p[0]);
  const minX = Math.min(...xs), maxX = Math.max(...xs);

  return (
    <svg className={`figure ${className ?? ''}`} viewBox="0 0 200 150" role="img" aria-label="Move diagram">
      <defs>
        <linearGradient id={ids.near} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="40" y2="150">
          <stop offset="0" stopColor="#ffffff" />
          <stop offset="1" stopColor="#d9d6cd" />
        </linearGradient>
        <linearGradient id={ids.far} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="40" y2="150">
          <stop offset="0" stopColor="#a9a69d" />
          <stop offset="1" stopColor="#7f7c74" />
        </linearGradient>
        <linearGradient id={ids.lime} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#f2fbb8" />
          <stop offset="1" stopColor="#cfe85a" />
        </linearGradient>
        <filter id={ids.shadow} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="1.6" stdDeviation="1.6" floodColor="#000" floodOpacity="0.28" />
        </filter>
        <filter id={ids.soft} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3" />
        </filter>
      </defs>

      {!top && (
        <>
          <ellipse cx={(minX + maxX) / 2} cy={FLOOR + 2} rx={(maxX - minX) / 2 + 8} ry={3.2} fill="#000" opacity={0.22} filter={`url(#${ids.soft})`} />
          <line x1={10} x2={190} y1={FLOOR + 2.5} y2={FLOOR + 2.5} stroke="rgba(255,255,255,0.22)" strokeWidth={0.8} />
        </>
      )}
      <PropShapes s={main} def={def} />

      {gh && (
        <g opacity={0.2}>
          <path d={gh.legF + gh.armF + gh.torso + gh.legN + gh.armN} fill="#fff" />
          <ellipse cx={gh.head.c[0]} cy={gh.head.c[1]} rx={R.headX} ry={R.headY} fill="#fff" />
        </g>
      )}

      {def.glow?.map((g, i) => (
        <circle key={i} cx={main.j[g][0]} cy={main.j[g][1]} r={13} fill="var(--lime)" opacity={0.35} filter={moving ? undefined : `url(#${ids.soft})`} />
      ))}

      <g filter={`url(#${ids.shadow})`}>
        <BodyShapes sh={sh} ids={ids} />
      </g>

      {def.highlight?.map((h) => (
        <g key={h}>
          <path d={sh.seg[h]} fill="var(--lime)" opacity={0.55} filter={`url(#${ids.soft})`} />
          <path d={sh.seg[h]} fill={`url(#${ids.lime})`} />
        </g>
      ))}

      {main.eyes === 'closed' && (() => {
        const c = main.j.head;
        const a = ((main.faceDir) * Math.PI) / 180;
        const ex = c[0] + Math.sin(a + Math.PI / 2) * 3;
        const ey = c[1] + Math.cos(a + Math.PI / 2) * 3;
        return <path d={`M${ex - 2} ${ey}q2 1.6 4 0`} stroke="#5b5850" strokeWidth={0.9} fill="none" strokeLinecap="round" />;
      })()}

      {def.guides?.map((g, i) => <Arrow key={i} s={main} g={g} />)}
    </svg>
  );
});
