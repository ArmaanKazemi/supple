// ---- Core vocabulary --------------------------------------------------------

export type Joint = 'knee' | 'shoulder' | 'hip' | 'lower-back' | 'neck' | 'ankle' | 'wrist';

export type BodyArea =
  | 'hips' | 'hamstrings' | 'quads' | 'calves' | 'glutes' | 'spine'
  | 'shoulders' | 'chest' | 'lats' | 'arms' | 'neck' | 'full-body'
  | 'breath' | 'balance';

/** What kind of training a day holds in the week template. */
export type DayType = 'pull' | 'legs' | 'push' | 'rest' | 'vo2' | 'bjj' | 'run';
export const LIFT_DAYS: DayType[] = ['pull', 'legs', 'push'];

export type Recovery = 'green' | 'yellow' | 'red';

/** Visual mood used for blurred backdrops. Users can also attach their own photo. */
export type Backdrop = 'moss' | 'dusk' | 'sand' | 'sea' | 'ember' | 'fog';

// ---- Moves ------------------------------------------------------------------

export type Dose =
  | { kind: 'hold'; seconds: number }
  /** Timed, continuous movement (e.g. 90/90 switches, cat-cow). */
  | { kind: 'flow'; seconds: number }
  | { kind: 'reps'; reps: number; secondsPerRep: number }
  /** PNF: stretch → contract → relax deeper, repeated for N rounds (per side). */
  | { kind: 'pnf'; stretch: number; contract: number; relax: number; rounds: number };

export interface Pacer {
  inhale: number;
  exhale: number;
}

export interface Move {
  id: string;
  name: string;
  /** 2–3 short lines on how to do it. */
  cues: string[];
  dose: Dose;
  sides: 'none' | 'each';
  /** Labels for the two sides. Defaults to L / R. */
  sideLabels?: [string, string];
  bodyAreas: BodyArea[];
  joints: Joint[];
  /** Move to use instead when a tagged joint is sensitive or recovery is red. */
  gentleAltId?: string;
  /** Breathing pacer shown during the hold. */
  pacer?: Pacer;
  /** For PNF: what to push against during the contraction. */
  contractCue?: string;
  /** Diagram to show; defaults to the move id. */
  figure?: string;
  /** id in the `media` store (user image / video). */
  mediaId?: string;
  custom?: boolean;
  /** Set once you edit a seeded move, so app updates never overwrite it. */
  edited?: boolean;
}

// ---- Routines ---------------------------------------------------------------

export type RoutineKind =
  | 'warmup' | 'pnf' | 'evening' | 'prebed' | 'balance' | 'long' | 'custom';

export interface RoutineStep {
  moveId: string;
  /** Per-routine dose override (e.g. a shorter hold before bed). */
  dose?: Dose;
}

/** Which days a routine is planned on. */
export type ScheduleDays =
  | { on: 'daily' }
  | { on: 'day-types'; types: DayType[] }
  | { on: 'weekdays'; weekdays: number[] } // 0 = Sunday
  | { on: 'never' };

/** When during the day it sits, relative to an anchor in Settings. */
export interface ScheduleTime {
  anchor: 'wake' | 'bed' | 'training';
  offsetMin: number;
}

export interface Routine {
  id: string;
  name: string;
  kind: RoutineKind;
  blurb: string;
  steps: RoutineStep[];
  /** Seconds of "get ready" between moves. */
  transitionSec: number;
  days: ScheduleDays;
  time: ScheduleTime;
  /** Optional sessions don't count towards today's completion ring. */
  optional?: boolean;
  backdrop: Backdrop;
  /** For PNF routines: the lift split it belongs to. */
  split?: DayType;
  custom?: boolean;
  edited?: boolean;
}

// ---- Settings & logs --------------------------------------------------------

export interface Settings {
  id: 'settings';
  bedTime: string; // "22:30"
  wakeTime: string; // "07:20"
  /** Rough time you usually train; anchors the warm-up and post-lift sessions. */
  trainingTime: string;
  /** Index 0 = Sunday … 6 = Saturday */
  week: DayType[];
  sensitiveJoints: Joint[];
  sound: boolean;
  haptics: boolean;
}

export interface DayLog {
  date: string; // YYYY-MM-DD
  recovery?: Recovery;
}

export interface SessionLog {
  id: string;
  date: string; // YYYY-MM-DD (local)
  routineId: string;
  routineName: string;
  kind: RoutineKind;
  startedAt: number;
  endedAt: number;
  plannedSec: number;
  completedSec: number;
  completed: boolean;
  movesDone: string[];
}

export interface Test {
  id: string;
  name: string;
  unit: string;
  sided: boolean;
  higherIsBetter: boolean;
  instructions: string;
}

export interface TestResult {
  id: string;
  testId: string;
  date: string;
  value?: number;
  left?: number;
  right?: number;
}

export interface MediaBlob {
  id: string;
  blob: Blob;
  type: string;
}
