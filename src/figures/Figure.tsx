import { memo, useEffect, useId, useState } from 'react';
import { FLOOR, poseAt, solve, type FigureDef, type Joint, type Segment, type Solved } from './rig';
import { FIGURES, FALLBACK } from './poses';

type P = [number, number];
const pt = (p: P) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`;

const SEG: Record<Segment, [Joint, Joint]> = {
  torso: ['pelvis', 'neck'],
  'armN-upper': ['shoulderN', 'elbowN'],
  'armN-fore': ['elbowN', 'wristN'],
  'armF-upper': ['shoulderF', 'elbowF'],
  'armF-fore': ['elbowF', 'wristF'],
  'legN-thigh': ['hipN', 'kneeN'],
  'legN-shin': ['kneeN', 'ankleN'],
  'legF-thigh': ['hipF', 'kneeF'],
  'legF-shin': ['kneeF', 'ankleF'],
};

function limb(s: Solved, a: Joint, b: Joint, c: Joint, d?: Joint) {
  return `M${pt(s.j[a])} L${pt(s.j[b])} L${pt(s.j[c])}${d ? ` L${pt(s.j[d])}` : ''}`;
}

function Body({ s, def, uid, t }: { s: Solved; def: FigureDef; uid: string; t: number }) {
  const j = s.j;
  const spine = `M${pt(j.pelvis)} Q${pt(s.spineCtrl)} ${pt(j.neck)}`;
  const breathe = def.breathe ? 0.75 + 0.25 * Math.sin((t / 11) * Math.PI * 2) : 1;
  const eye = s.eyes === 'closed'
    ? (() => {
        const a = (s.faceDir * Math.PI) / 180;
        const cx = j.head[0] + Math.sin(a + Math.PI / 2) * 3.2;
        const cy = j.head[1] + Math.cos(a + Math.PI / 2) * 3.2;
        return <path d={`M${cx - 2.4} ${cy} Q${cx} ${cy + 1.8} ${cx + 2.4} ${cy}`} stroke="#141414" strokeWidth={1.1} fill="none" strokeLinecap="round" />;
      })()
    : null;

  return (
    <>
      {def.glow?.map((g, i) => (
        <circle key={i} cx={j[g][0]} cy={j[g][1]} r={20 * breathe} fill={`url(#glow-${uid})`} />
      ))}

      {/* far side */}
      <g stroke="rgba(255,255,255,0.34)" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={limb(s, 'hipF', 'kneeF', 'ankleF', 'toeF')} />
        <path d={limb(s, 'shoulderF', 'elbowF', 'wristF')} />
      </g>

      {/* torso + head */}
      <path d={spine} stroke="rgba(255,255,255,0.95)" strokeWidth={11} strokeLinecap="round" fill="none" />
      <circle cx={j.head[0]} cy={j.head[1]} r={s.headR} fill="rgba(255,255,255,0.97)" />
      {eye}

      {/* near side */}
      <g stroke="rgba(255,255,255,0.95)" strokeWidth={7.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d={limb(s, 'hipN', 'kneeN', 'ankleN', 'toeN')} />
        <path d={limb(s, 'shoulderN', 'elbowN', 'wristN')} />
      </g>

      {/* target tissue */}
      {def.highlight?.map((h) => {
        const [a, b] = SEG[h];
        const d = h === 'torso' ? spine : `M${pt(j[a])} L${pt(j[b])}`;
        return (
          <g key={h} fill="none" strokeLinecap="round">
            <path d={d} stroke="var(--lime)" strokeOpacity={0.28} strokeWidth={14} />
            <path d={d} stroke="var(--lime)" strokeWidth={4} />
          </g>
        );
      })}
    </>
  );
}

function Props({ s, def }: { s: Solved; def: FigureDef }) {
  return (
    <>
      {def.props?.map((p, i) => {
        switch (p.type) {
          case 'wall':
            return <rect key={i} x={p.x} y={8} width={6} height={FLOOR - 8} rx={2} fill="rgba(255,255,255,0.12)" />;
          case 'door':
            return (
              <g key={i}>
                <rect x={p.x} y={10} width={5} height={FLOOR - 10} rx={2} fill="rgba(255,255,255,0.16)" />
                <rect x={p.x - 40} y={10} width={45} height={4} rx={2} fill="rgba(255,255,255,0.1)" />
              </g>
            );
          case 'block':
            return <rect key={i} x={p.x} y={p.y} width={p.w} height={p.h} rx={p.r ?? 5} fill="rgba(255,255,255,0.14)" stroke="rgba(255,255,255,0.22)" strokeWidth={1} />;
          case 'strap': {
            const a = s.j[p.from], b = s.j[p.to];
            return <path key={i} d={`M${pt(a)} L${pt(b)}`} stroke="var(--lime)" strokeOpacity={0.85} strokeWidth={1.6} strokeDasharray="3 3" />;
          }
          case 'mat':
            return <rect key={i} x={14} y={22} width={172} height={112} rx={14} fill="rgba(255,255,255,0.05)" stroke="rgba(255,255,255,0.18)" strokeDasharray="2 4" />;
        }
      })}
    </>
  );
}

function Guides({ s, def }: { s: Solved; def: FigureDef }) {
  return (
    <>
      {def.guides?.map((g, i) => {
        const c = s.j[g.at];
        const a0 = (g.from * Math.PI) / 180, a1 = (g.to * Math.PI) / 180;
        const p0: P = [c[0] + Math.sin(a0) * g.r, c[1] + Math.cos(a0) * g.r];
        const p1: P = [c[0] + Math.sin(a1) * g.r, c[1] + Math.cos(a1) * g.r];
        const span = Math.abs(g.to - g.from);
        const d = span >= 359
          ? `M${c[0] - g.r} ${c[1]} a${g.r} ${g.r} 0 1 0 ${g.r * 2} 0 a${g.r} ${g.r} 0 1 0 ${-g.r * 2} 0`
          : `M${pt(p0)} A${g.r} ${g.r} 0 ${span > 180 ? 1 : 0} ${g.to > g.from ? 0 : 1} ${pt(p1)}`;
        return <path key={i} d={d} fill="none" stroke="var(--lime)" strokeOpacity={0.7} strokeWidth={1.4} strokeDasharray="1.5 4" strokeLinecap="round" />;
      })}
    </>
  );
}

interface Props {
  id: string;
  /** Pause animation (e.g. while the session is paused). */
  still?: boolean;
  className?: string;
}

export const Figure = memo(function Figure({ id, still, className }: Props) {
  const def = FIGURES[id] ?? FALLBACK;
  const uid = useId().replace(/:/g, '');
  const animated = def.frames.length > 1 || def.breathe;
  const [t, setT] = useState(0);

  useEffect(() => {
    if (!animated || still) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    let last = 0;
    const start = performance.now() - t * 1000;
    const loop = (now: number) => {
      if (now - last > 33) {
        last = now;
        setT((now - start) / 1000);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [animated, still, id]);

  const s = solve(poseAt(def, t));
  const view = s.view;

  return (
    <svg className={`figure ${className ?? ''}`} viewBox="0 0 200 150" role="img" aria-label="Move diagram">
      <defs>
        <radialGradient id={`glow-${uid}`}>
          <stop offset="0%" stopColor="#e3f57a" stopOpacity="0.75" />
          <stop offset="45%" stopColor="#e3f57a" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#e3f57a" stopOpacity="0" />
        </radialGradient>
      </defs>
      {view !== 'top' && (
        <line x1={8} x2={192} y1={FLOOR + 3} y2={FLOOR + 3} stroke="rgba(255,255,255,0.3)" strokeWidth={1} strokeDasharray="1 4" strokeLinecap="round" />
      )}
      <Props s={s} def={def} />
      <Guides s={s} def={def} />
      <Body s={s} def={def} uid={uid} t={t} />
    </svg>
  );
});
