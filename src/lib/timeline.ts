import type { Dose, Move, Pacer, Routine } from '../types';

export interface Segment {
  kind: 'prep' | 'work';
  move: Move;
  stepIndex: number;
  side?: 0 | 1;
  sideLabel?: string;
  durationSec: number;
  /** For reps-based work. */
  reps?: number;
  pacer?: Pacer;
  /** Prep segments: what the pause is for. */
  prepLabel?: string;
}

export function doseSeconds(d: Dose) {
  switch (d.kind) {
    case 'hold': return d.seconds;
    case 'reps': return Math.round(d.reps * d.secondsPerRep);
    case 'pnf': return (d.stretch + d.contract + d.relax) * d.rounds;
  }
}

export function doseLabel(d: Dose) {
  switch (d.kind) {
    case 'hold': return d.seconds >= 60 && d.seconds % 60 === 0 ? `${d.seconds / 60} min` : `${d.seconds} s`;
    case 'reps': return `${d.reps} reps`;
    case 'pnf': return `${d.rounds} rounds`;
  }
}

/** Expand a routine into a flat list of timed segments the player walks through. */
export function buildTimeline(routine: Routine, moves: Map<string, Move>): Segment[] {
  const out: Segment[] = [];
  routine.steps.forEach((step, stepIndex) => {
    const move = moves.get(step.moveId);
    if (!move) return;
    const dose = step.dose ?? move.dose;
    const work = doseSeconds(dose);
    const reps = dose.kind === 'reps' ? dose.reps : undefined;
    const sides: (0 | 1 | undefined)[] = move.sides === 'each' ? [0, 1] : [undefined];
    const labels = move.sideLabels ?? ['L', 'R'];
    sides.forEach((side, i) => {
      const prep = stepIndex === 0 && i === 0 ? 5 : i === 1 ? Math.max(3, Math.min(5, routine.transitionSec)) : routine.transitionSec;
      if (prep > 0) {
        out.push({
          kind: 'prep', move, stepIndex, side, durationSec: prep,
          sideLabel: side === undefined ? undefined : labels[side],
          prepLabel: i === 1 ? 'SWITCH SIDES' : 'GET READY',
        });
      }
      out.push({
        kind: 'work', move, stepIndex, side, durationSec: work, reps, pacer: move.pacer,
        sideLabel: side === undefined ? undefined : labels[side],
      });
    });
  });
  return out;
}

export const workSeconds = (segs: Segment[]) => segs.filter((s) => s.kind === 'work').reduce((a, s) => a + s.durationSec, 0);
export const totalSeconds = (segs: Segment[]) => segs.reduce((a, s) => a + s.durationSec, 0);
