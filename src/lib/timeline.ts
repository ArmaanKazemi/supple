import type { Dose, Joint, Move, Pacer, Routine } from '../types';

export type PnfPhase = 'stretch' | 'contract' | 'relax';

export interface Segment {
  kind: 'prep' | 'work';
  move: Move;
  stepIndex: number;
  side?: 0 | 1;
  sideLabel?: string;
  durationSec: number;
  /** For reps-based work. */
  reps?: number;
  /** Timed continuous movement rather than a hold. */
  flow?: boolean;
  pacer?: Pacer;
  pnf?: { phase: PnfPhase; round: number; rounds: number };
  /** Prep segments: what the pause is for. */
  prepLabel?: string;
}

export function doseSeconds(d: Dose) {
  switch (d.kind) {
    case 'hold':
    case 'flow': return d.seconds;
    case 'reps': return Math.round(d.reps * d.secondsPerRep);
    case 'pnf': return (d.stretch + d.contract + d.relax) * d.rounds;
  }
}

export function doseLabel(d: Dose) {
  switch (d.kind) {
    case 'hold':
    case 'flow': return d.seconds >= 60 && d.seconds % 60 === 0 ? `${d.seconds / 60} min` : `${d.seconds} s`;
    case 'reps': return `${d.reps} reps`;
    case 'pnf': return `PNF × ${d.rounds}`;
  }
}

// ---- Swaps ------------------------------------------------------------------

export interface PlanContext {
  /** Red recovery: every routine runs its gentle version. */
  gentle?: boolean;
  sensitiveJoints?: Joint[];
}

export type SwapReason = 'joint' | 'recovery';

export interface ResolvedStep {
  move: Move;
  dose: Dose;
  /** The move it replaced, when swapped. */
  original?: Move;
  reason?: SwapReason;
}

/** Pick the move and dose a step actually runs, given recovery and joints. */
export function resolveStep(
  step: Routine['steps'][number], moves: Map<string, Move>, ctx: PlanContext = {},
): ResolvedStep | null {
  const base = moves.get(step.moveId);
  if (!base) return null;
  let move = base;
  let reason: SwapReason | undefined;
  const alt = base.gentleAltId ? moves.get(base.gentleAltId) : undefined;
  if (alt) {
    if (ctx.gentle) reason = 'recovery';
    else if (base.joints.some((j) => ctx.sensitiveJoints?.includes(j))) reason = 'joint';
    if (reason) move = alt;
  }
  // A routine's own dose override applies to whichever move runs, unless the
  // swap changes the kind of work (e.g. reps → hold).
  // Keep the routine's timing (or the original move's) when the replacement
  // does the same kind of work, so a swap doesn't shorten the session.
  const planned = step.dose ?? base.dose;
  let dose: Dose = planned.kind === move.dose.kind ? planned : move.dose;
  if (ctx.gentle) {
    // Gentle version: no hard contractions, shorter and easier.
    if (dose.kind === 'pnf') dose = { kind: 'hold', seconds: 30 };
    else if (dose.kind === 'hold' && dose.seconds > 45 && !move.pacer) dose = { kind: 'hold', seconds: Math.round((dose.seconds * 0.75) / 5) * 5 };
    else if (dose.kind === 'reps') dose = { ...dose, reps: Math.max(5, Math.round(dose.reps * 0.7)) };
  }
  return { move, dose, original: move === base ? undefined : base, reason };
}

/** Expand a routine into a flat list of timed segments the player walks through. */
export function buildTimeline(routine: Routine, moves: Map<string, Move>, ctx: PlanContext = {}): Segment[] {
  const out: Segment[] = [];
  routine.steps.forEach((step, stepIndex) => {
    const r = resolveStep(step, moves, ctx);
    if (!r) return;
    const { move, dose } = r;
    const sides: (0 | 1 | undefined)[] = move.sides === 'each' ? [0, 1] : [undefined];
    const labels = move.sideLabels ?? ['L', 'R'];
    sides.forEach((side, i) => {
      const sideLabel = side === undefined ? undefined : labels[side];
      const prep = stepIndex === 0 && i === 0 ? 5 : i === 1 ? Math.max(3, Math.min(5, routine.transitionSec)) : routine.transitionSec;
      if (prep > 0) {
        out.push({ kind: 'prep', move, stepIndex, side, sideLabel, durationSec: prep, prepLabel: i === 1 ? 'SWITCH SIDES' : 'GET READY' });
      }
      if (dose.kind === 'pnf') {
        for (let round = 1; round <= dose.rounds; round++) {
          const phases: [PnfPhase, number][] = [['stretch', dose.stretch], ['contract', dose.contract], ['relax', dose.relax]];
          for (const [phase, sec] of phases) {
            if (sec <= 0) continue;
            out.push({ kind: 'work', move, stepIndex, side, sideLabel, durationSec: sec, pnf: { phase, round, rounds: dose.rounds } });
          }
        }
      } else {
        out.push({
          kind: 'work', move, stepIndex, side, sideLabel,
          durationSec: doseSeconds(dose),
          reps: dose.kind === 'reps' ? dose.reps : undefined,
          flow: dose.kind === 'flow',
          pacer: move.pacer,
        });
      }
    });
  });
  return out;
}

export const workSeconds = (segs: Segment[]) => segs.filter((s) => s.kind === 'work').reduce((a, s) => a + s.durationSec, 0);
export const totalSeconds = (segs: Segment[]) => segs.reduce((a, s) => a + s.durationSec, 0);
