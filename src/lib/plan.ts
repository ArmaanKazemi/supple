import type { Move, Routine, SessionLog, Settings } from '../types';
import { parseHM } from './date';
import { buildTimeline, totalSeconds, workSeconds, type PlanContext } from './timeline';

export interface PlannedSession {
  routine: Routine;
  /** Minutes after midnight. */
  at: number;
  totalSec: number;
  workSec: number;
  moveCount: number;
  doneSec: number;
  done: boolean;
}

export function isPlannedOn(r: Routine, date: Date, s: Settings) {
  const dayType = s.week[date.getDay()];
  switch (r.days.on) {
    case 'daily': return true;
    case 'day-types': return r.days.types.includes(dayType);
    case 'weekdays': return r.days.weekdays.includes(date.getDay());
    case 'never': return false;
  }
}

export function anchorMinutes(r: Routine, s: Settings) {
  const base = r.time.anchor === 'wake' ? s.wakeTime : r.time.anchor === 'bed' ? s.bedTime : s.trainingTime;
  return parseHM(base) + r.time.offsetMin;
}

export function planDay(
  date: Date, settings: Settings, routines: Routine[], moves: Map<string, Move>, logs: SessionLog[],
  ctx: PlanContext = {},
): PlannedSession[] {
  return routines
    .filter((r) => isPlannedOn(r, date, settings))
    .map((routine) => {
      const segs = buildTimeline(routine, moves, ctx);
      const workSec = workSeconds(segs);
      const mine = logs.filter((l) => l.routineId === routine.id);
      const doneSec = Math.min(workSec, mine.reduce((a, l) => a + l.completedSec, 0));
      return {
        routine,
        at: anchorMinutes(routine, settings),
        totalSec: totalSeconds(segs),
        workSec,
        moveCount: routine.steps.length,
        doneSec,
        done: mine.some((l) => l.completed),
      };
    })
    .sort((a, b) => a.at - b.at);
}

/** Share of today's non-optional mobility done, 0–1. */
export function completion(plan: PlannedSession[]) {
  const counted = plan.filter((p) => !p.routine.optional);
  const total = counted.reduce((a, p) => a + p.workSec, 0);
  if (!total) return 0;
  const done = counted.reduce((a, p) => a + (p.done ? p.workSec : p.doneSec), 0);
  return Math.min(1, done / total);
}

export const contextFor = (settings: Settings, recovery?: string): PlanContext => ({
  gentle: recovery === 'red',
  sensitiveJoints: settings.sensitiveJoints,
});
