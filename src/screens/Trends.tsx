import { useState } from 'react';
import { getAllSessions, getRoutines, getSettings } from '../db/db';
import { useLive } from '../lib/useLive';
import { addDays, dateKey, fromKey, weekStart } from '../lib/date';
import { isPlannedOn } from '../lib/plan';
import { minutes, streak } from '../lib/stats';
import type { RoutineKind, SessionLog } from '../types';
import { BarChart, shortDay } from '../ui/Charts';
import { Icon } from '../ui/Icon';

const KIND_LABEL: Record<RoutineKind, string> = {
  warmup: 'Warm-up', pnf: 'Post-lift PNF', evening: 'Evening', prebed: 'Before bed',
  balance: 'Balance', long: 'Long session', custom: 'Your routines',
};
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function Trends() {
  const data = useLive(async () => {
    const [sessions, routines, settings] = await Promise.all([getAllSessions(), getRoutines(), getSettings()]);
    return { sessions, routines, settings };
  });
  const [monthOffset, setMonthOffset] = useState(0);
  const [picked, setPicked] = useState<string | null>(null);
  if (!data) return <div className="screen" />;
  const { sessions, routines, settings } = data;
  const now = new Date();
  const today = dateKey(now);

  // ---- per-day totals
  const byDay = new Map<string, { min: number; done: boolean; logs: SessionLog[] }>();
  for (const s of sessions) {
    const e = byDay.get(s.date) ?? { min: 0, done: false, logs: [] };
    e.min += s.completedSec / 60;
    e.done ||= s.completed;
    e.logs.push(s);
    byDay.set(s.date, e);
  }

  // ---- tiles
  const ws = weekStart(now);
  const weekMin = minutes(sessions.filter((s) => s.date >= dateKey(ws)));
  const from30 = dateKey(addDays(now, -29));
  const last30 = sessions.filter((s) => s.date >= from30);
  const sessions30 = last30.filter((s) => s.completed).length;

  // ---- weekly minutes, last 12 weeks
  const bars = Array.from({ length: 12 }, (_, i) => {
    const start = addDays(ws, -7 * (11 - i));
    const k0 = dateKey(start), k1 = dateKey(addDays(start, 6));
    const v = minutes(sessions.filter((s) => s.date >= k0 && s.date <= k1));
    return { key: k0, label: `${start.getDate()}/${start.getMonth() + 1}`, value: v, detail: `Week of ${shortDay(k0)}`, current: i === 11 };
  });

  // ---- completion by type, last 28 days (planned vs done)
  const kinds = new Map<RoutineKind, { planned: number; done: number }>();
  for (let i = 0; i < 28; i++) {
    const d = addDays(now, -i);
    const k = dateKey(d);
    for (const r of routines) {
      if (!isPlannedOn(r, d, settings)) continue;
      const e = kinds.get(r.kind) ?? { planned: 0, done: 0 };
      e.planned++;
      if (sessions.some((s) => s.date === k && s.routineId === r.id && s.completed)) e.done++;
      kinds.set(r.kind, e);
    }
  }
  const completion = [...kinds.entries()]
    .map(([kind, v]) => ({ kind, ...v, pct: v.planned ? v.done / v.planned : 0 }))
    .sort((a, b) => b.planned - a.planned);

  // ---- calendar
  const month = new Date(now.getFullYear(), now.getMonth() + monthOffset, 1);
  const lead = (month.getDay() + 6) % 7;
  const daysIn = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells = Array.from({ length: lead + daysIn }, (_, i) => (i < lead ? null : dateKey(new Date(month.getFullYear(), month.getMonth(), i - lead + 1))));
  const level = (k: string) => {
    const e = byDay.get(k);
    if (!e) return 0;
    if (!e.done) return 'p';
    return e.min < 15 ? 1 : e.min < 35 ? 2 : 3;
  };
  const pickedLogs = picked ? byDay.get(picked)?.logs ?? [] : [];

  return (
    <div className="screen">
      <header className="top"><div><div className="label">History</div><h1 className="title">Trends</h1></div></header>

      <section className="tiles fade-up">
        <div className="card lime"><div className="label dark">This week</div><div className="stat-row"><span className="stat-num">{weekMin}</span><span className="stat-unit">min</span></div></div>
        <div className="card dark"><div className="label">Streak</div><div className="stat-row"><span className="stat-num">{streak(sessions, now)}</span><span className="stat-unit">days</span></div></div>
        <div className="card dark"><div className="label">Sessions · 30 d</div><div className="stat-row"><span className="stat-num">{sessions30}</span></div></div>
        <div className="card dark"><div className="label">Avg / day · 30 d</div><div className="stat-row"><span className="stat-num">{Math.round(minutes(last30) / 30)}</span><span className="stat-unit">min</span></div></div>
      </section>

      <section className="card dark fade-up" style={{ animationDelay: '60ms' }}>
        <div className="row-between">
          <button className="cal-nav" onClick={() => { setMonthOffset(monthOffset - 1); setPicked(null); }} aria-label="Previous month"><Icon name="prev" size={16} /></button>
          <span className="label">{MONTHS[month.getMonth()]} {month.getFullYear()}</span>
          <button className="cal-nav" disabled={monthOffset >= 0} onClick={() => { setMonthOffset(monthOffset + 1); setPicked(null); }} aria-label="Next month"><Icon name="next" size={16} /></button>
        </div>
        <div className="cal">
          {['M', 'T', 'W', 'T', 'F', 'S', 'S'].map((d, i) => <span key={i} className="cal-head">{d}</span>)}
          {cells.map((k, i) => k === null ? <span key={i} /> : (
            <button key={k} className={`cal-day l${level(k)}${k === today ? ' today' : ''}${k === picked ? ' picked' : ''}${k > today ? ' future' : ''}`}
              onClick={() => setPicked(k === picked ? null : k)} disabled={k > today}>
              {fromKey(k).getDate()}
            </button>
          ))}
        </div>
        <div className="cal-legend">
          <span>Less</span><i className="l1" /><i className="l2" /><i className="l3" /><span>More</span>
          <i className="lp" /><span>Partial</span>
        </div>
        {picked && (
          <div className="cal-detail">
            <div className="label">{shortDay(picked)}</div>
            {pickedLogs.length ? pickedLogs.map((l) => (
              <div key={l.id} className="row-between small">
                <span>{l.routineName}</span>
                <span className="muted">{Math.round(l.completedSec / 60)} min · {l.completed ? 'done' : `${Math.round((l.completedSec / Math.max(1, l.plannedSec)) * 100)}%`}</span>
              </div>
            )) : <div className="muted small">Nothing logged</div>}
          </div>
        )}
      </section>

      <section className="card dark fade-up" style={{ animationDelay: '120ms' }}>
        <div className="row-between"><span className="label">Minutes per week</span><span className="label">Last 12 weeks</span></div>
        <BarChart bars={bars} unit="min" />
      </section>

      <section className="card dark fade-up" style={{ animationDelay: '180ms' }}>
        <div className="row-between"><span className="label">Completion by session</span><span className="label">Last 4 weeks</span></div>
        <div className="hbars">
          {completion.map((c) => (
            <div key={c.kind} className="hbar">
              <div className="row-between"><span>{KIND_LABEL[c.kind]}</span><span className="muted small">{c.done} of {c.planned} · <b>{Math.round(c.pct * 100)}%</b></span></div>
              <div className="hbar-track"><div className="hbar-fill" style={{ width: `${c.pct * 100}%` }} /></div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
