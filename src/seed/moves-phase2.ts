import type { Move } from '../types';

const hold = (seconds: number) => ({ kind: 'hold' as const, seconds });
const flow = (seconds: number) => ({ kind: 'flow' as const, seconds });
/** Stretch 15 s → contract 5 s → relax deeper 20 s, × 2 rounds per side. */
const pnf = { kind: 'pnf' as const, stretch: 15, contract: 5, relax: 20, rounds: 2 };

export const PHASE2_MOVES: Move[] = [
  // ======================================================== PNF · pull
  {
    id: 'pnf-lats', name: 'Lat stretch', figure: 'lat-stretch',
    cues: ['Kneel facing a bench, elbows or hands on it.', 'Sit your hips back and let your chest sink between your arms.'],
    contractCue: 'Press your hands down into the bench.',
    dose: pnf, sides: 'none', bodyAreas: ['lats', 'shoulders'], joints: ['shoulder'], gentleAltId: 'pnf-lats-wall',
  },
  {
    id: 'pnf-lats-wall', name: 'Wall lat lean', figure: 'lat-wall-lean',
    cues: ['Hands on a wall at chest height.', 'Walk back and hinge until your back is flat and arms are long.'],
    contractCue: 'Press your hands lightly into the wall.',
    dose: pnf, sides: 'none', bodyAreas: ['lats'], joints: [],
  },
  {
    id: 'pnf-biceps', name: 'Wall biceps stretch', figure: 'biceps-wall',
    cues: ['Palm flat on a wall behind you at shoulder height, thumb up.', 'Turn your chest away until the front of the arm opens.'],
    contractCue: 'Press your palm into the wall.',
    dose: pnf, sides: 'each', bodyAreas: ['arms'], joints: ['shoulder'],
  },
  {
    id: 'pnf-upper-back', name: 'Upper back round', figure: 'upper-back-round',
    cues: ['Clasp your hands in front at chest height.', 'Push them away and round your upper back, chin tucked.'],
    contractCue: 'Squeeze your shoulder blades back against the reach.',
    dose: pnf, sides: 'none', bodyAreas: ['spine', 'shoulders'], joints: [],
  },

  // ======================================================== PNF · legs
  {
    id: 'pnf-hamstring', name: 'Strap hamstring PNF', figure: 'strap-hamstring',
    cues: ['On your back, strap around one foot, leg straight up.', 'Draw it in until the back of the thigh pulls.'],
    contractCue: 'Push your heel away into the strap.',
    dose: pnf, sides: 'each', bodyAreas: ['hamstrings'], joints: [],
  },
  {
    id: 'pnf-quad', name: 'Standing quad stretch', figure: 'quad-standing',
    cues: ['Hold a wall, bend one knee and take the ankle behind you.', 'Knees together, tuck the pelvis.'],
    contractCue: 'Press your foot back into your hand.',
    dose: pnf, sides: 'each', bodyAreas: ['quads'], joints: ['knee'], gentleAltId: 'pnf-quad-gentle',
  },
  {
    id: 'pnf-quad-gentle', name: 'Strap quad stretch', figure: 'quad-strap',
    cues: ['Loop a strap round the ankle so the knee bends only partway.', 'Tuck the pelvis to feel the front of the thigh.'],
    contractCue: 'Press your foot gently back into the strap.',
    dose: pnf, sides: 'each', bodyAreas: ['quads'], joints: [],
  },
  {
    id: 'pnf-hip-flexor', name: 'Kneeling hip flexor PNF', figure: 'kneeling-hip-flexor',
    cues: ['Half-kneel, back knee on a pad.', 'Tuck the tailbone and shift forward.'],
    contractCue: 'Press the back knee down into the floor.',
    dose: pnf, sides: 'each', bodyAreas: ['hips', 'quads'], joints: ['knee', 'hip'], gentleAltId: 'pnf-hip-flexor-standing',
  },
  {
    id: 'pnf-hip-flexor-standing', name: 'Standing hip flexor PNF', figure: 'standing-hip-flexor',
    cues: ['Split stance, back heel lifted.', 'Tuck the pelvis and squeeze the back glute.'],
    contractCue: 'Pull the back foot forward into the floor without moving.',
    dose: pnf, sides: 'each', bodyAreas: ['hips'], joints: [],
  },
  {
    id: 'pnf-calf', name: 'Wall calf stretch', figure: 'calf-wall',
    cues: ['Hands on a wall, one leg back, heel down.', 'Keep the back knee straight and lean in.'],
    contractCue: 'Press the ball of the back foot into the floor.',
    dose: pnf, sides: 'each', bodyAreas: ['calves'], joints: ['ankle'],
  },
  {
    id: 'pnf-glute', name: 'Figure-4 glute PNF', figure: 'figure-four',
    cues: ['On your back, cross one ankle over the other knee.', 'Draw the bottom thigh in.'],
    contractCue: 'Press the crossed knee away into your hand.',
    dose: pnf, sides: 'each', bodyAreas: ['glutes', 'hips'], joints: ['hip'], gentleAltId: 'pnf-glute-wall',
  },
  {
    id: 'pnf-glute-wall', name: 'Figure-4 on the wall PNF', figure: 'figure-four-wall',
    cues: ['Bottom foot on a wall, ankle crossed over the knee.', 'Scoot closer only as far as it stays easy.'],
    contractCue: 'Press the crossed knee gently away.',
    dose: pnf, sides: 'each', bodyAreas: ['glutes'], joints: [],
  },

  // ======================================================== PNF · push
  {
    id: 'pnf-chest', name: 'Doorway chest PNF', figure: 'doorway-chest',
    cues: ['Forearm on the frame, elbow at shoulder height.', 'Step through until the chest opens.'],
    contractCue: 'Press your forearm into the frame.',
    dose: pnf, sides: 'each', bodyAreas: ['chest'], joints: ['shoulder'], gentleAltId: 'pnf-chest-low',
  },
  {
    id: 'pnf-chest-low', name: 'Low doorway chest PNF', figure: 'doorway-chest-low',
    cues: ['Hand on the frame below shoulder height.', 'Turn away gently; stop before any pinch.'],
    contractCue: 'Press your hand lightly into the frame.',
    dose: pnf, sides: 'each', bodyAreas: ['chest'], joints: [],
  },
  {
    id: 'pnf-front-shoulder', name: 'Clasped-hands shoulder stretch', figure: 'front-shoulder',
    cues: ['Clasp your hands behind your back, arms straight.', 'Lift them away from you and open the chest.'],
    contractCue: 'Press your hands down towards the floor.',
    dose: pnf, sides: 'none', bodyAreas: ['shoulders', 'chest'], joints: ['shoulder'], gentleAltId: 'pnf-front-shoulder-bench',
  },
  {
    id: 'pnf-front-shoulder-bench', name: 'Bench shoulder stretch', figure: 'front-shoulder-bench',
    cues: ['Hands on a bench behind you, fingers forward.', 'Bend the knees a little until the front of the shoulders open.'],
    contractCue: 'Press your hands down into the bench.',
    dose: pnf, sides: 'none', bodyAreas: ['shoulders'], joints: [],
  },
  {
    id: 'pnf-triceps', name: 'Overhead triceps stretch', figure: 'triceps-overhead',
    cues: ['Reach one arm up, bend the elbow and drop the hand behind your head.', 'Use the other hand to ease the elbow back.'],
    contractCue: 'Press your elbow back into your hand.',
    dose: pnf, sides: 'each', bodyAreas: ['arms'], joints: ['shoulder'], gentleAltId: 'pnf-cross-body',
  },
  {
    id: 'pnf-cross-body', name: 'Cross-body arm stretch', figure: 'cross-body',
    cues: ['Bring one arm across your chest below shoulder height.', 'Hug it in with the other forearm.'],
    contractCue: 'Press the arm gently into your forearm.',
    dose: pnf, sides: 'each', bodyAreas: ['arms', 'shoulders'], joints: [],
  },

  // ======================================================== Weekly long session
  {
    id: 'down-dog', name: 'Downward dog',
    cues: ['From hands and knees, lift the hips up and back.', 'Bend the knees as much as you need to keep the back long.', 'Pedal the heels slowly.'],
    dose: hold(60), sides: 'none', bodyAreas: ['hamstrings', 'calves', 'shoulders'], joints: ['wrist', 'shoulder'], gentleAltId: 'wall-dog',
  },
  {
    id: 'wall-dog', name: 'Wall dog', figure: 'lat-wall-lean',
    cues: ['Hands on a wall, walk back and hinge forward.', 'Long arms, flat back, soft knees.'],
    dose: hold(60), sides: 'none', bodyAreas: ['hamstrings', 'lats'], joints: [],
  },
  {
    id: 'low-lunge', name: 'Low lunge', figure: 'kneeling-hip-flexor',
    cues: ['Back knee down on a pad, front knee over the ankle.', 'Sink the hips forward, arms up.'],
    dose: hold(75), sides: 'each', bodyAreas: ['hips', 'quads'], joints: ['knee', 'hip'], gentleAltId: 'standing-hip-flexor',
  },
  {
    id: 'half-split', name: 'Half split',
    cues: ['From a low lunge, shift the hips back over the back knee.', 'Straighten the front leg, toes up, and fold over it.'],
    dose: hold(75), sides: 'each', bodyAreas: ['hamstrings'], joints: ['knee'], gentleAltId: 'strap-hamstring',
  },
  {
    id: 'thread-needle', name: 'Thread the needle',
    cues: ['From hands and knees, slide one arm under the other, palm up.', 'Rest the shoulder and temple down; breathe into the upper back.'],
    dose: hold(60), sides: 'each', bodyAreas: ['spine', 'shoulders'], joints: ['shoulder'], gentleAltId: 'open-book',
  },
  {
    id: 'puppy', name: 'Puppy pose',
    cues: ['Hips over knees, walk the hands forward.', 'Let the chest melt towards the floor, forehead down.'],
    dose: hold(60), sides: 'none', bodyAreas: ['shoulders', 'spine', 'lats'], joints: ['shoulder', 'knee'], gentleAltId: 'childs-pose-supported',
  },
  {
    id: 'sphinx', name: 'Sphinx',
    cues: ['Lie on your front, elbows under shoulders.', 'Lift the chest gently and let the belly stay heavy.'],
    dose: hold(60), sides: 'none', bodyAreas: ['spine'], joints: ['lower-back'], gentleAltId: 'knees-to-chest',
  },
  {
    id: 'seated-fold', name: 'Seated forward fold',
    cues: ['Sit tall with legs long; bend the knees if you need.', 'Hinge from the hips and let the spine round last.'],
    dose: hold(120), sides: 'none', bodyAreas: ['hamstrings', 'spine'], joints: ['lower-back'], gentleAltId: 'strap-hamstring',
  },
  {
    id: 'seated-butterfly', name: 'Butterfly',
    cues: ['Soles of the feet together, knees falling out.', 'Hold the feet and fold forward slowly.'],
    dose: hold(120), sides: 'none', bodyAreas: ['hips'], joints: ['hip', 'knee'], gentleAltId: 'reclined-butterfly',
  },
  {
    id: 'happy-baby', name: 'Happy baby',
    cues: ['On your back, take the outsides of the feet, knees wide.', 'Draw the knees towards the armpits and rock gently.'],
    dose: hold(60), sides: 'none', bodyAreas: ['hips'], joints: ['hip'], gentleAltId: 'knees-to-chest',
  },
  {
    id: 'cat-cow-slow', name: 'Slow cat-cow', figure: 'cat-cow',
    cues: ['Move with the breath, slower than feels natural.', 'Inhale to open, exhale to round.'],
    dose: flow(90), sides: 'none', bodyAreas: ['spine'], joints: ['wrist'],
  },
];
