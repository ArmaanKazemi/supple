import { useState, type PointerEvent } from 'react';
import { fromKey } from '../lib/date';

// Hand-built SVG charts. Thin 2px lines, 8px markers with a surface ring,
// recessive grid, tap/hover tooltips. Validated series colours for L / R:
export const SERIES = { left: '#8FAA28', right: '#5591E6', single: 'var(--lime)' };

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const shortDay = (key: string) => { const d = fromKey(key); return `${d.getDate()} ${MONTHS[d.getMonth()]}`; };

function niceRange(min: number, max: number): [number, number] {
  if (min === max) return [min - 1, max + 1];
  const pad = (max - min) * 0.15;
  return [Math.floor(min - pad), Math.ceil(max + pad)];
}
const fmt = (v: number) => (Math.abs(v) >= 10 || Number.isInteger(v) ? String(Math.round(v)) : v.toFixed(1));

// ---------------------------------------------------------------- line chart

export interface LineSeries { name: string; color: string; points: { date: string; value: number }[] }

export function LineChart({ series, unit, height = 190 }: { series: LineSeries[]; unit: string; height?: number }) {
  const W = 340, H = height, L = 30, R = series.length > 1 ? 26 : 12, T = 14, B = 24;
  const dates = [...new Set(series.flatMap((s) => s.points.map((p) => p.date)))].sort();
  const values = series.flatMap((s) => s.points.map((p) => p.value));
  const [active, setActive] = useState<number | null>(null);
  if (!dates.length) return <div className="chart-empty">No results yet</div>;

  const [y0, y1] = niceRange(Math.min(...values), Math.max(...values));
  const t = (d: string) => fromKey(d).getTime();
  const t0 = t(dates[0]), t1 = t(dates[dates.length - 1]);
  const x = (d: string) => (t1 === t0 ? (L + W - R) / 2 : L + ((t(d) - t0) / (t1 - t0)) * (W - L - R));
  const y = (v: number) => T + (1 - (v - y0) / (y1 - y0)) * (H - T - B);
  const ticks = [y0, (y0 + y1) / 2, y1];

  const onPointer = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    let best = 0;
    dates.forEach((d, i) => { if (Math.abs(x(d) - px) < Math.abs(x(dates[best]) - px)) best = i; });
    setActive(best);
  };
  const ad = active !== null ? dates[active] : null;

  return (
    <div className="chart">
      {series.length > 1 && (
        <div className="legend">
          {series.map((s) => <span key={s.name}><i style={{ background: s.color }} />{s.name}</span>)}
        </div>
      )}
      <div className="chart-plot">
        <svg viewBox={`0 0 ${W} ${H}`} onPointerDown={onPointer} onPointerMove={onPointer} onPointerLeave={() => setActive(null)} role="img"
          aria-label={`${series.map((s) => s.name).join(' and ')} over time`}>
          {ticks.map((v, i) => (
            <g key={i}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke="rgba(255,255,255,0.07)" />
              <text x={L - 6} y={y(v) + 3.5} textAnchor="end" className="axis">{fmt(v)}</text>
            </g>
          ))}
          <text x={L} y={H - 6} className="axis">{shortDay(dates[0])}</text>
          {dates.length > 1 && <text x={W - R} y={H - 6} textAnchor="end" className="axis">{shortDay(dates[dates.length - 1])}</text>}
          {ad && <line x1={x(ad)} x2={x(ad)} y1={T - 4} y2={H - B} stroke="rgba(255,255,255,0.25)" strokeDasharray="2 3" />}
          {series.map((s) => (
            <g key={s.name}>
              {s.points.length > 1 && (
                <path d={s.points.map((p, i) => `${i ? 'L' : 'M'}${x(p.date).toFixed(1)} ${y(p.value).toFixed(1)}`).join('')}
                  fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
              )}
              {s.points.map((p) => (
                <circle key={p.date} cx={x(p.date)} cy={y(p.value)} r={p.date === ad ? 5.5 : 4}
                  fill={s.color} stroke="var(--card)" strokeWidth={2} />
              ))}
              {series.length > 1 && s.points.length > 0 && (() => {
                const last = s.points[s.points.length - 1];
                return <text x={x(last.date) + 8} y={y(last.value) + 3.5} className="axis strong">{s.name}</text>;
              })()}
            </g>
          ))}
        </svg>
        {ad && (
          <div className="tip" style={{ left: `${(x(ad) / W) * 100}%` }}>
            <div className="tip-date">{shortDay(ad)}</div>
            {series.map((s) => {
              const p = s.points.find((q) => q.date === ad);
              return p ? <div key={s.name} className="tip-row"><i style={{ background: s.color }} />{series.length > 1 ? `${s.name} ` : ''}<b>{fmt(p.value)} {unit}</b></div> : null;
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/** Tiny trend line for list cards (no axes). */
export function Spark({ series }: { series: LineSeries[] }) {
  const W = 96, H = 30;
  const dates = [...new Set(series.flatMap((s) => s.points.map((p) => p.date)))].sort();
  const values = series.flatMap((s) => s.points.map((p) => p.value));
  if (dates.length < 2) return <svg className="spark" viewBox={`0 0 ${W} ${H}`} />;
  const [y0, y1] = niceRange(Math.min(...values), Math.max(...values));
  const x = (d: string) => 3 + (dates.indexOf(d) / (dates.length - 1)) * (W - 6);
  const y = (v: number) => 3 + (1 - (v - y0) / (y1 - y0)) * (H - 6);
  return (
    <svg className="spark" viewBox={`0 0 ${W} ${H}`} aria-hidden>
      {series.map((s) => (
        <g key={s.name}>
          <path d={s.points.map((p, i) => `${i ? 'L' : 'M'}${x(p.date)} ${y(p.value)}`).join('')} fill="none" stroke={s.color} strokeWidth={1.6} strokeLinejoin="round" strokeLinecap="round" />
          {(() => { const l = s.points[s.points.length - 1]; return <circle cx={x(l.date)} cy={y(l.value)} r={2.4} fill={s.color} />; })()}
        </g>
      ))}
    </svg>
  );
}

// ---------------------------------------------------------------- bar chart

export interface Bar { key: string; label: string; value: number; detail?: string; current?: boolean }

export function BarChart({ bars, unit, height = 170 }: { bars: Bar[]; unit: string; height?: number }) {
  const W = 340, H = height, L = 28, R = 6, T = 12, B = 22;
  const [active, setActive] = useState<number | null>(null);
  const max = Math.max(10, ...bars.map((b) => b.value));
  const top = Math.ceil(max / 10) * 10;
  const slot = (W - L - R) / bars.length;
  const bw = Math.max(6, slot - 6);
  const y = (v: number) => T + (1 - v / top) * (H - T - B);
  const onPointer = (e: PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    setActive(Math.max(0, Math.min(bars.length - 1, Math.floor((px - L) / slot))));
  };
  const a = active !== null ? bars[active] : null;
  return (
    <div className="chart">
      <div className="chart-plot">
        <svg viewBox={`0 0 ${W} ${H}`} onPointerDown={onPointer} onPointerMove={onPointer} onPointerLeave={() => setActive(null)} role="img" aria-label={`Bar chart in ${unit}`}>
          {[0, top / 2, top].map((v) => (
            <g key={v}>
              <line x1={L} x2={W - R} y1={y(v)} y2={y(v)} stroke={v === 0 ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.07)'} />
              <text x={L - 6} y={y(v) + 3.5} textAnchor="end" className="axis">{v}</text>
            </g>
          ))}
          {bars.map((b, i) => {
            const x0 = L + i * slot + (slot - bw) / 2;
            const h = Math.max(0, y(0) - y(b.value));
            const r = Math.min(4, bw / 2, h);
            const d = h <= 0 ? '' : `M${x0} ${y(0)}V${y(b.value) + r}Q${x0} ${y(b.value)} ${x0 + r} ${y(b.value)}H${x0 + bw - r}Q${x0 + bw} ${y(b.value)} ${x0 + bw} ${y(b.value) + r}V${y(0)}Z`;
            return (
              <g key={b.key}>
                {d && <path d={d} fill="var(--lime)" opacity={b.current || active === i ? 1 : 0.55} />}
                {(i % 3 === bars.length % 3 || b.current) && <text x={x0 + bw / 2} y={H - 6} textAnchor="middle" className={`axis${b.current ? ' strong' : ''}`}>{b.label}</text>}
              </g>
            );
          })}
        </svg>
        {a && (
          <div className="tip" style={{ left: `${((L + (active! + 0.5) * slot) / W) * 100}%` }}>
            <div className="tip-date">{a.detail ?? a.label}</div>
            <div className="tip-row"><b>{a.value} {unit}</b></div>
          </div>
        )}
      </div>
    </div>
  );
}
