import type { SessionLog } from '../types';
import { addDays, dateKey } from './date';

/** Consecutive days with at least one finished session, counting back from today
 *  (today not yet done doesn't break the streak). */
export function streak(logs: SessionLog[], today = new Date()) {
  const days = new Set(logs.filter((l) => l.completed).map((l) => l.date));
  let d = days.has(dateKey(today)) ? today : addDays(today, -1);
  let n = 0;
  while (days.has(dateKey(d))) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

export const minutes = (logs: SessionLog[]) => Math.round(logs.reduce((a, l) => a + l.completedSec, 0) / 60);
