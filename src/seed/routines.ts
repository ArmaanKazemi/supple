import type { Routine, Settings, Test } from '../types';

const steps = (...ids: string[]) => ids.map((moveId) => ({ moveId }));

export const SEED_ROUTINES: Routine[] = [
  {
    id: 'warmup',
    name: 'Pre-lift warm-up',
    kind: 'warmup',
    blurb: 'Dynamic, no long holds. Gets hips and shoulders moving.',
    steps: steps('leg-swing-front', 'leg-swing-side', 'arm-circles', 'hip-circles', 'worlds-greatest'),
    transitionSec: 3,
    days: { on: 'day-types', types: ['pull', 'legs', 'push'] },
    time: { anchor: 'training', offsetMin: -5 },
    backdrop: 'ember',
  },
  {
    id: 'balance',
    name: 'Daily balance',
    kind: 'balance',
    blurb: 'Single-leg and tandem stance. Two to three minutes.',
    steps: steps('single-leg-open', 'single-leg-closed', 'tandem-stance'),
    transitionSec: 5,
    days: { on: 'daily' },
    time: { anchor: 'wake', offsetMin: 30 },
    backdrop: 'fog',
  },
  {
    id: 'evening',
    name: 'Evening session',
    kind: 'evening',
    blurb: 'Slow static holds, then three minutes of long exhales.',
    steps: steps(
      'cat-cow', 'childs-pose', 'ninety-ninety', 'figure-four', 'strap-hamstring',
      'kneeling-hip-flexor', 'open-book', 'doorway-chest', 'supine-twist',
      'legs-up-wall', 'slow-breathing',
    ),
    transitionSec: 10,
    days: { on: 'daily' },
    time: { anchor: 'bed', offsetMin: -90 },
    backdrop: 'moss',
  },
  {
    id: 'prebed',
    name: 'Before bed',
    kind: 'prebed',
    blurb: 'Optional. Relaxed holds, no effort.',
    steps: [
      { moveId: 'neck-release' },
      { moveId: 'knees-to-chest' },
      { moveId: 'reclined-butterfly' },
      { moveId: 'supine-twist', dose: { kind: 'hold', seconds: 20 } },
    ],
    transitionSec: 5,
    days: { on: 'daily' },
    time: { anchor: 'bed', offsetMin: -10 },
    optional: true,
    backdrop: 'dusk',
  },
];

export const DEFAULT_SETTINGS: Settings = {
  id: 'settings',
  bedTime: '22:30',
  wakeTime: '07:20',
  trainingTime: '17:30',
  //      Sun    Mon     Tue     Wed     Thu    Fri    Sat
  week: ['run', 'pull', 'legs', 'rest', 'vo2', 'bjj', 'push'],
  sensitiveJoints: ['knee', 'shoulder', 'hip'],
  sound: true,
  haptics: true,
};

export const SEED_TESTS: Test[] = [
  { id: 'sit-reach', name: 'Sit and reach', unit: 'cm', sided: false, higherIsBetter: true, instructions: 'Legs straight, reach forward slowly and hold for 2 s. Measure past the toes as positive.' },
  { id: 'knee-to-wall', name: 'Knee to wall', unit: 'cm', sided: true, higherIsBetter: true, instructions: 'Lunge facing a wall, heel down. Furthest toe-to-wall distance where the knee still touches.' },
  { id: 'back-scratch', name: 'Back scratch', unit: 'cm', sided: true, higherIsBetter: true, instructions: 'One hand over the shoulder, one up the back. Overlap is positive, gap is negative. Side = top hand.' },
  { id: 'sl-balance-closed', name: 'Single-leg balance, eyes closed', unit: 's', sided: true, higherIsBetter: true, instructions: 'Hands on hips, eyes closed. Stop when the foot moves or touches down.' },
  { id: 'deep-squat', name: 'Deep squat hold', unit: 's', sided: false, higherIsBetter: true, instructions: 'Heels down, hips below knees. Time until you need to stand.' },
];
