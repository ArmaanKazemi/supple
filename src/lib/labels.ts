import type { BodyArea, DayType, Joint, Routine } from '../types';
import { formatHM, parseHM } from './date';

export const BODY_AREAS: BodyArea[] = [
  'hips', 'hamstrings', 'quads', 'calves', 'glutes', 'spine', 'shoulders',
  'chest', 'lats', 'arms', 'neck', 'full-body', 'breath', 'balance',
];
export const JOINTS: Joint[] = ['knee', 'shoulder', 'hip', 'lower-back', 'neck', 'ankle', 'wrist'];
export const DAY_TYPES: { id: DayType; label: string }[] = [
  { id: 'pull', label: 'Pull' }, { id: 'legs', label: 'Legs' }, { id: 'push', label: 'Push' },
  { id: 'rest', label: 'Rest' }, { id: 'vo2', label: 'VO2' }, { id: 'bjj', label: 'BJJ' }, { id: 'run', label: 'Run' },
];
export const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

export const nice = (s: string) => s.replace('-', ' ');

export function scheduleText(r: Routine, anchors: { wake: string; bed: string; training: string }) {
  const d = r.days;
  const days =
    d.on === 'daily' ? 'Daily'
    : d.on === 'never' ? 'Not scheduled'
    : d.on === 'weekdays' ? WEEK_ORDER.filter((w) => d.weekdays.includes(w)).map((w) => WEEKDAYS[w]).join(', ') || 'No days'
    : d.types.map((t) => DAY_TYPES.find((x) => x.id === t)?.label).join(', ') + ' days';
  if (d.on === 'never') return days;
  const at = parseHM(anchors[r.time.anchor]) + r.time.offsetMin;
  return `${days} · ${formatHM(at)}`;
}
