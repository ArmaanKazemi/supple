import type { ReactNode } from 'react';

interface Props {
  size: number;
  progress: number; // 0–1
  stroke?: number;
  color?: string;
  /** Start the arc at the bottom-left like a gauge, or at 12 o'clock. */
  from?: 'top';
  children?: ReactNode;
  glow?: boolean;
  animate?: boolean;
}

/** Thin glowing progress ring over a fine dotted track. */
export function Ring({ size, progress, stroke = 3, color = 'var(--lime)', children, glow = true, animate = true }: Props) {
  const r = size / 2 - stroke * 3;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));
  return (
    <div className="ring" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2} cy={size / 2} r={r + stroke * 2.2}
          fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth={1}
          strokeDasharray="1 3.2"
        />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r}
          fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - p)}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{
            filter: glow && p > 0 ? `drop-shadow(0 0 ${stroke * 2}px ${color})` : undefined,
            transition: animate ? 'stroke-dashoffset 0.8s cubic-bezier(.2,.8,.2,1)' : undefined,
          }}
        />
      </svg>
      <div className="ring-center">{children}</div>
    </div>
  );
}
