import { useEffect, useRef, type MutableRefObject, type ReactNode } from 'react';

interface Props {
  size: number;
  progress: number; // 0–1
  stroke?: number;
  color?: string;
  children?: ReactNode;
  /** Smoothly animate progress changes (off when driven every frame). */
  animate?: boolean;
  /** Lets a parent drive the arc every frame without re-rendering React. */
  control?: MutableRefObject<((p: number) => void) | null>;
}

/** Thin glowing progress ring over a fine dotted track. The glow is a wide
 *  translucent stroke rather than a CSS filter, which keeps it cheap on iPhone. */
export function Ring({ size, progress, stroke = 3, color = 'var(--lime)', children, animate = true, control }: Props) {
  const r = size / 2 - stroke * 4;
  const c = 2 * Math.PI * r;
  const arc = useRef<SVGCircleElement>(null);
  const glow = useRef<SVGCircleElement>(null);

  useEffect(() => {
    if (!control) return;
    control.current = (p: number) => {
      const off = String(c * (1 - Math.max(0, Math.min(1, p))));
      arc.current?.setAttribute('stroke-dashoffset', off);
      glow.current?.setAttribute('stroke-dashoffset', off);
    };
    return () => { control.current = null; };
  }, [control, c]);

  const p = Math.max(0, Math.min(1, progress));
  const common = {
    cx: size / 2, cy: size / 2, r, fill: 'none', stroke: color, strokeLinecap: 'round' as const,
    strokeDasharray: c, strokeDashoffset: c * (1 - p),
    transform: `rotate(-90 ${size / 2} ${size / 2})`,
    style: animate ? { transition: 'stroke-dashoffset 0.8s cubic-bezier(.2,.8,.2,1)' } : undefined,
  };
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle cx={size / 2} cy={size / 2} r={r + stroke * 2.6} fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={1} strokeDasharray="1 3.2" />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
        <circle ref={glow} {...common} strokeWidth={stroke * 4} strokeOpacity={p > 0 || control ? 0.16 : 0} />
        <circle ref={arc} {...common} strokeWidth={stroke} />
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
}
