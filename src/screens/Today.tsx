import { useEffect, useState } from 'react';
import {
  getAllSessions, getDay, getMoves, getRoutines, getSettings, getSessionsBetween, putDay,
} from '../db/db';
import { useLive } from '../lib/useLive';
import { dateKey, formatHM, minutesNow, shortDate, weekStart } from '../lib/date';
import { completion, contextFor, planDay, type PlannedSession } from '../lib/plan';
import { minutes, streak } from '../lib/stats';
import type { DayType, Move, Recovery } from '../types';
import { Backdrop } from '../ui/Backdrop';
import { Ring } from '../ui/Ring';
import { Icon } from '../ui/Icon';
import { Figure } from '../figures/Figure';

const DAY_LABEL: Record<DayType, string> = {
  pull: 'Pull day', legs: 'Leg day', push: 'Push day', rest: 'Rest day', vo2: 'VO2 max intervals', bjj: 'BJJ', run: 'Run',
};

const RECOVERY: { id: Recovery; label: string }[] = [
  { id: 'green', label: 'Green' },
  { id: 'yellow', label: 'Yellow' },
  { id: 'red', label: 'Red' },
];

function useMinuteClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const tick = () => setNow(new Date());
    const t = setInterval(tick, 30_000);
    const onVis = () => document.visibilityState === 'visible' && tick();
    document.addEventListener('visibilitychange', onVis);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', onVis); };
  }, []);
  return now;
}

export function Today() {
  const now = useMinuteClock();
  const today = dateKey(now);
  const data = useLive(async () => {
    const [settings, routines, moves, day, todayLogs, weekLogs, all] = await Promise.all([
      getSettings(), getRoutines(), getMoves(), getDay(today),
      getSessionsBetween(today, today),
      getSessionsBetween(dateKey(weekStart(now)), today),
      getAllSessions(),
    ]);
    const plan = planDay(now, settings, routines, moves, todayLogs, contextFor(settings, day.recovery));
    return {
      settings, routines, day, plan, moves,
      pct: completion(plan),
      streak: streak(all, now),
      weekMin: minutes(weekLogs),
    };
  }, [today]);

  if (!data) return <div className="screen" />;
  const { settings, day, plan, pct, routines } = data;
  const dayType = settings.week[now.getDay()];
  const nowMin = minutesNow(now);
  const next = plan.find((p) => !p.done && !p.routine.optional && p.at + 60 > nowMin) ?? plan.find((p) => !p.done);
  const planned = new Set(plan.map((p) => p.routine.id));
  // A session is "due" from 15 min before its time until 90 min after.
  const due = plan.find((p) => !p.done && nowMin >= p.at - 15 && nowMin < p.at + 90);
  const others = routines.filter((r) => !planned.has(r.id));

  const setRecovery = (r: Recovery) => putDay({ ...day, recovery: day.recovery === r ? undefined : r });

  return (
    <div className="screen today">
      <header className="top">
        <div>
          <div className="label">{shortDate(now)}</div>
          <h1 className="title">{DAY_LABEL[dayType]}</h1>
        </div>
        <a className="glass-btn" href="#/settings" aria-label="Settings"><Icon name="settings" /></a>
      </header>

      {due && <DueBanner p={due} nowMin={nowMin} />}

      {/* Hero */}
      <section className="hero card-photo fade-up">
        <Backdrop mood="moss" seed={3} />
        <div className="hero-ring">
          <Ring size={232} progress={pct} stroke={3}>
            <div className="label light">Mobility today</div>
            <div className="big-num">{Math.round(pct * 100)}<span className="pct">%</span></div>
            <div className="sub">{plan.filter((p) => p.done && !p.routine.optional).length} of {plan.filter((p) => !p.routine.optional).length} sessions</div>
          </Ring>
        </div>
        {next && (
          <a className="glass-row" href={`#/play/${next.routine.id}`}>
            <div className="glass-row-text">
              <div className="label light">Next up · {formatHM(next.at)}</div>
              <div className="glass-row-title">{next.routine.name}</div>
            </div>
            <span className="round-btn"><Icon name="arrow" /></span>
          </a>
        )}
      </section>

      {/* Recovery */}
      <section className="card cream fade-up" style={{ animationDelay: '60ms' }}>
        <div className="row-between">
          <span className="label dark">Recovery</span>
          <span className="muted-dark small">
            {day.recovery === 'red' ? 'Gentle versions today' : day.recovery ? 'Tapped from WHOOP' : 'Tap this morning'}
          </span>
        </div>
        <div className="marker-bar">
          {RECOVERY.map((r) => (
            <span key={r.id} className={`marker-seg rec-${r.id}${day.recovery === r.id ? ' on' : ''}`} />
          ))}
        </div>
        <div className="rec-pills">
          {RECOVERY.map((r) => (
            <button key={r.id} className={`rec-pill${day.recovery === r.id ? ' on' : ''}`} onClick={() => setRecovery(r.id)}>
              <span className={`dot rec-${r.id}`} />
              {r.label}
            </button>
          ))}
        </div>
      </section>

      {/* Stats */}
      <section className="stats fade-up" style={{ animationDelay: '120ms' }}>
        <div className="card lime">
          <div className="label dark">Streak</div>
          <div className="stat-row"><span className="stat-num">{data.streak}</span><span className="stat-unit">{data.streak === 1 ? 'day' : 'days'}</span></div>
        </div>
        <div className="card dark">
          <div className="label">This week</div>
          <div className="stat-row"><span className="stat-num">{data.weekMin}</span><span className="stat-unit">min</span></div>
        </div>
      </section>

      {/* Sessions */}
      <section className="fade-up" style={{ animationDelay: '180ms' }}>
        <div className="section-head"><span className="label">Today's sessions</span><span className="label">{plan.length}</span></div>
        <div className="sessions">
          {plan.map((p) => <SessionCard key={p.routine.id} p={p} nowMin={nowMin} figure={figureOf(data.moves, p.routine.steps[0]?.moveId)} />)}
        </div>
      </section>

      {others.length > 0 && (
        <section className="fade-up" style={{ animationDelay: '240ms' }}>
          <div className="section-head"><span className="label">Any time</span></div>
          <div className="sessions">
            {others.map((r) => (
              <a key={r.id} className="mini-row" href={`#/play/${r.id}`}>
                <span>{r.name}</span>
                <Icon name="arrow" size={18} />
              </a>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function DueBanner({ p, nowMin }: { p: PlannedSession; nowMin: number }) {
  const until = p.at - nowMin;
  return (
    <a className="due-banner fade-up" href={`#/play/${p.routine.id}`}>
      <span className="due-dot" />
      <div className="due-text">
        <div className="label dark">{until > 0 ? `Starts in ${until} min` : 'Due now'}</div>
        <div className="due-title">{p.routine.name} · {Math.round(p.totalSec / 60)} min</div>
      </div>
      <span className="round-btn sm dark"><Icon name="arrow" size={18} /></span>
    </a>
  );
}

function figureOf(moves: Map<string, Move>, id?: string) {
  if (!id) return undefined;
  const m = moves.get(id);
  return m?.figure ?? id;
}

function SessionCard({ p, nowMin, figure }: { p: PlannedSession; nowMin: number; figure?: string }) {
  const mins = Math.round(p.totalSec / 60);
  const partial = !p.done && p.doneSec > 0 ? Math.round((p.doneSec / p.workSec) * 100) : 0;
  const due = !p.done && nowMin >= p.at && nowMin < p.at + 60;
  return (
    <a className={`session${p.done ? ' done' : ''}`} href={`#/play/${p.routine.id}`}>
      <div className="session-thumb">
        <Backdrop mood={p.routine.backdrop} seed={2} shade="none" />
        {!p.done && figure && <div className="thumb-fig"><Figure id={figure} still /></div>}
        {p.done && <span className="thumb-check"><Icon name="check" size={18} stroke={2.2} /></span>}
      </div>
      <div className="session-body">
        <div className="label">
          {formatHM(p.at)}
          {due && <span className="due"> · due now</span>}
          {p.routine.optional && ' · optional'}
        </div>
        <div className="session-title">{p.routine.name}</div>
        <div className="session-meta">
          {mins} min · {p.moveCount} moves{partial ? ` · ${partial}% done` : ''}{p.done ? ' · done' : ''}
        </div>
      </div>
      <span className={`round-btn sm${p.done ? ' ghost' : ''}`}><Icon name={p.done ? 'check' : 'arrow'} size={18} /></span>
    </a>
  );
}
