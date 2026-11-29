import type { FigureDef, Pose } from './rig';

// Canvas is 200 × 150, floor at y = 138. Figures face right in side view.
// In front view the near (N) limbs are on screen-left.

const STAND_Y = 70;
const SUPINE_Y = 133;

const stand: Pose = {
  x: 100, y: STAND_Y, torso: 0, armN: [6, 4], armF: [-4, -2], legN: [2, 0, 90], legF: [-2, 0, 90],
};
const standFront: Pose = {
  view: 'front', x: 100, y: STAND_Y, torso: 0, armN: [-12, -6], armF: [12, 6], legN: [-4, 0, -90], legF: [4, 0, 90],
};
/** Lying on the back, head on the left, legs to the right. */
const supine: Pose = {
  x: 112, y: SUPINE_Y, torso: -90, head: 0, armN: [30, 50], armF: [25, 45], legN: [90, 90, 180], legF: [90, 90, 180],
};
/** Hands and knees, facing right. */
const quad: Pose = {
  x: 72, y: 104, torso: 80, armN: [2, 0], armF: [-2, 0], legN: [0, -90, -90], legF: [-2, -90, -90],
};

const P = (base: Pose, patch: Partial<Pose>): Pose => ({ ...base, ...patch });

export const FIGURES: Record<string, FigureDef> = {
  // ---------------------------------------------------------------- warm-up
  'leg-swing-front': {
    frames: [
      P(stand, { x: 92, armF: [70, 80], armN: [10, 20], legN: [55, 30, 110] }),
      P(stand, { x: 92, torso: 4, armF: [70, 80], armN: [-10, -5], legN: [-35, -25, 60] }),
    ],
    period: 2.4,
    props: [{ type: 'wall', x: 146 }],
    guides: [{ at: 'hipN', r: 64, from: -38, to: 58 }],
    glow: ['hipN'],
  },
  'leg-swing-front-small': {
    frames: [
      P(stand, { x: 92, armF: [70, 80], legN: [28, 12, 100] }),
      P(stand, { x: 92, armF: [70, 80], legN: [-18, -12, 75] }),
    ],
    period: 2.6,
    props: [{ type: 'wall', x: 146 }],
    guides: [{ at: 'hipN', r: 64, from: -20, to: 30 }],
    glow: ['hipN'],
  },
  'leg-swing-side': {
    frames: [
      P(standFront, { armN: [-40, -30], armF: [40, 30], legN: [-38, -32, -90], legF: [4, 0, 90] }),
      P(standFront, { x: 98, armN: [-40, -30], armF: [40, 30], legN: [22, 22, -90], legF: [4, 0, 90] }),
    ],
    period: 2.4,
    guides: [{ at: 'hipN', r: 64, from: -40, to: 24 }],
    glow: ['hipN'],
  },
  'arm-circles': {
    frames: [0, 90, 180, 270].map((a) => P(stand, { armN: [a + 30, a + 30], armF: [a + 22, a + 22] })),
    period: 3.2,
    mode: 'loop',
    guides: [{ at: 'shoulderN', r: 47, from: 50, to: 140 }],
    glow: ['shoulderN'],
  },
  'arm-circles-low': {
    frames: [0, 90, 180, 270].map((a) => P(standFront, {
      armN: [-80 + 14 * Math.sin((a * Math.PI) / 180), -80 + 14 * Math.sin((a * Math.PI) / 180)],
      armF: [80 + 14 * Math.cos((a * Math.PI) / 180), 80 + 14 * Math.cos((a * Math.PI) / 180)],
    })),
    period: 2.4,
    mode: 'loop',
    glow: ['shoulderN', 'shoulderF'],
  },
  'hip-circles': {
    frames: [
      P(standFront, { x: 95, torso: 5, armN: [-35, 55], armF: [35, -55], legN: [-7, -2, -90], legF: [1, 3, 90] }),
      P(standFront, { x: 100, y: 68, armN: [-35, 55], armF: [35, -55] }),
      P(standFront, { x: 105, torso: -5, armN: [-35, 55], armF: [35, -55], legN: [-1, -3, -90], legF: [7, 2, 90] }),
    ],
    period: 3,
    guides: [{ at: 'pelvis', r: 16, from: 40, to: 320 }],
    glow: ['pelvis'],
  },
  'worlds-greatest': {
    frames: [
      P(stand, { x: 92, y: 98, torso: 62, head: 10, legN: [80, 2, 90], legF: [-58, -64, -20], armN: [10, 16], armF: [6, 10] }),
      P(stand, { x: 92, y: 98, torso: 58, head: -50, legN: [80, 2, 90], legF: [-58, -64, -20], armN: [8, 12], armF: [168, 172] }),
    ],
    period: 4,
    highlight: ['legF-thigh'],
    glow: ['hipF', 'chest'],
  },
  'worlds-greatest-supported': {
    frames: [
      P(stand, { x: 90, y: 102, torso: 55, legN: [78, 4, 90], legF: [-30, -88, -90], armN: [18, 18], armF: [10, 10] }),
      P(stand, { x: 90, y: 102, torso: 50, head: -40, legN: [78, 4, 90], legF: [-30, -88, -90], armN: [16, 16], armF: [160, 165] }),
    ],
    period: 4.5,
    props: [{ type: 'block', x: 128, y: 112, w: 22, h: 26 }],
    highlight: ['legF-thigh'],
    glow: ['hipF'],
  },

  // ---------------------------------------------------------------- evening
  'cat-cow': {
    frames: [
      P(quad, { curve: 8, head: 30 }),
      P(quad, { y: 101, curve: -9, head: -35 }),
    ],
    period: 6,
    highlight: ['torso'],
  },
  'childs-pose': {
    frames: [{
      x: 64, y: 114, torso: 116, curve: -4, head: 10,
      armN: [96, 92], armF: [94, 90],
      legN: [50, -90, -92], legF: [48, -90, -92],
    }],
    highlight: ['torso'],
    glow: ['pelvis'],
  },
  'childs-pose-supported': {
    frames: [{
      x: 64, y: 108, torso: 106, curve: -4, head: 8,
      armN: [100, 92], armF: [98, 90],
      legN: [56, -96, -92], legF: [54, -96, -92],
    }],
    props: [
      { type: 'block', x: 58, y: 114, w: 26, h: 10, r: 5 },
      { type: 'block', x: 92, y: 116, w: 48, h: 20, r: 10 },
    ],
    highlight: ['torso'],
  },
  'ninety-ninety': {
    frames: [
      { view: 'front', x: 100, y: 130, torso: -10, armN: [-38, -30], armF: [38, 30], legN: [-96, -112, -90], legF: [94, 62, 90], legFLen: 0.75 },
      { view: 'front', x: 100, y: 130, torso: 10, armN: [-38, -30], armF: [38, 30], legN: [-94, -62, -90], legF: [96, 112, 90], legNLen: 0.75 },
    ],
    period: 6,
    glow: ['hipN', 'hipF'],
  },
  'windscreen-wipers': {
    frames: [
      { view: 'front', x: 100, y: 130, torso: -8, armN: [-38, -30], armF: [38, 30], legN: [-150, -20, -90], legF: [-170, 10, 90] },
      { view: 'front', x: 100, y: 130, torso: 8, armN: [-38, -30], armF: [38, 30], legN: [170, -10, -90], legF: [150, 20, 90] },
    ],
    period: 6,
    glow: ['pelvis'],
  },
  'figure-four': {
    frames: [P(supine, {
      armN: [125, 105], armF: [128, 112],
      legF: [205, 95, 175], legN: [140, -95, -170],
    })],
    highlight: ['legN-thigh'],
    glow: ['hipN'],
  },
  'figure-four-wall': {
    frames: [P(supine, {
      x: 104,
      armN: [40, 60], armF: [35, 55],
      legF: [180, 90, 180], legN: [145, -82, -170],
    })],
    props: [{ type: 'wall', x: 136 }],
    highlight: ['legN-thigh'],
    glow: ['hipN'],
  },
  pigeon: {
    frames: [{
      x: 96, y: 120, torso: 12, armN: [22, 18], armF: [18, 14],
      legN: [62, -70, -100], legNLen: 0.85, legF: [-84, -88, -95],
    }],
    highlight: ['legN-thigh'],
    glow: ['hipN'],
  },
  'strap-hamstring': {
    frames: [P(supine, {
      armN: [150, 140], armF: [146, 136],
      legN: [192, 192, 100], legF: [90, 90, 180],
    })],
    props: [{ type: 'strap', from: 'wristN', to: 'toeN' }],
    highlight: ['legN-thigh', 'legN-shin'],
  },
  'kneeling-hip-flexor': {
    frames: [{
      x: 92, y: 104, torso: -6, head: 4, armN: [172, 178], armF: [12, 10],
      legN: [-18, -92, -95], legF: [88, 2, 90],
    }],
    props: [{ type: 'block', x: 46, y: 134, w: 32, h: 5, r: 2.5 }],
    highlight: ['legN-thigh'],
    glow: ['hipN'],
  },
  'standing-hip-flexor': {
    frames: [{
      x: 96, y: 72, torso: -4, armN: [8, 8], armF: [4, 4],
      legN: [-24, -14, 40], legF: [24, -2, 90],
    }],
    highlight: ['legN-thigh'],
    glow: ['hipN'],
  },
  'open-book': {
    frames: [
      { view: 'top', x: 126, y: 84, torso: -90, armN: [2, 4], armF: [0, 2], legN: [8, 90, 90], legF: [4, 88, 90] },
      { view: 'top', x: 126, y: 84, torso: -90, armN: [178, 176], armF: [0, 2], legN: [8, 90, 90], legF: [4, 88, 90] },
    ],
    period: 8,
    props: [{ type: 'mat' }],
    guides: [{ at: 'shoulderN', r: 46, from: 10, to: 170 }],
    glow: ['chest'],
  },
  'doorway-chest': {
    frames: [{
      x: 96, y: STAND_Y, torso: 6, armN: [-90, 180], armF: [6, 4],
      legN: [-10, -4, 90], legF: [16, -2, 90],
    }],
    props: [{ type: 'door', x: 70 }],
    highlight: ['armN-upper'],
    glow: ['chest'],
  },
  'doorway-chest-low': {
    frames: [{
      x: 96, y: STAND_Y, torso: 4, armN: [-60, -62], armF: [6, 4],
      legN: [-8, -4, 90], legF: [12, -2, 90],
    }],
    props: [{ type: 'door', x: 58 }],
    highlight: ['armN-upper'],
    glow: ['chest'],
  },
  'supine-twist': {
    frames: [{
      view: 'top', x: 110, y: 74, torso: -90, armN: [180, 180], armF: [0, 0],
      legN: [20, 110, 120], legF: [90, 90, 90],
    }],
    props: [{ type: 'mat' }],
    glow: ['pelvis'],
    highlight: ['torso'],
  },
  'legs-up-wall': {
    frames: [P(supine, {
      x: 140, armN: [-92, -94], armF: [-96, -98],
      legN: [180, 180, 90], legF: [178, 178, 90],
    })],
    props: [{ type: 'wall', x: 148 }],
    highlight: ['legN-thigh', 'legN-shin'],
  },
  'slow-breathing': {
    frames: [P(supine, {
      eyes: 'closed', armN: [118, 60], armF: [114, 56],
      legN: [148, 30, 90], legF: [146, 32, 90],
    })],
    glow: ['chest'],
    breathe: true,
  },

  // ---------------------------------------------------------------- before bed
  'neck-release': {
    frames: [
      P(standFront, { head: 0 }),
      P(standFront, { head: -26 }),
    ],
    period: 7,
    glow: ['neck'],
  },
  'knees-to-chest': {
    frames: [
      P(supine, { armN: [140, 170], armF: [136, 166], legN: [212, 110, 180], legF: [209, 108, 180] }),
      P(supine, { armN: [145, 175], armF: [140, 170], legN: [224, 116, 180], legF: [221, 113, 180] }),
    ],
    period: 5,
    glow: ['pelvis'],
  },
  'single-knee-hug': {
    frames: [P(supine, { armN: [140, 165], armF: [136, 160], legN: [215, 110, 180], legF: [90, 90, 180] })],
    glow: ['hipN'],
  },
  'reclined-butterfly': {
    frames: [{
      view: 'top', x: 118, y: 76, torso: -90, armN: [62, 76], armF: [118, 104],
      legN: [44, 140, 90], legF: [136, 40, 90],
    }],
    props: [{ type: 'mat' }],
    glow: ['pelvis'],
  },

  // ---------------------------------------------------------------- balance
  'single-leg-open': {
    frames: [P(stand, { armN: [18, 18], armF: [-10, -10], legN: [82, 2, 90] })],
    glow: ['ankleF'],
  },
  'single-leg-closed': {
    frames: [P(stand, { eyes: 'closed', armN: [24, 24], armF: [-16, -16], legN: [82, 2, 90] })],
    glow: ['ankleF'],
  },
  'tandem-stance': {
    frames: [P(stand, { armN: [22, 22], armF: [-18, -18], legN: [5, 5, 90], legF: [-5, -4, 90] })],
    glow: ['ankleN', 'ankleF'],
  },

  // ---------------------------------------------------------------- PNF · pull
  'lat-stretch': {
    frames: [{
      x: 60, y: 104, torso: 98, curve: 3, head: 4,
      armN: [120, 112], armF: [118, 110],
      legN: [8, -92, -95], legF: [6, -92, -95],
    }],
    props: [{ type: 'block', x: 112, y: 106, w: 54, h: 32, r: 6 }],
    highlight: ['armN-upper', 'torso'],
  },
  'lat-wall-lean': {
    frames: [P(stand, { x: 74, y: 72, torso: 84, head: 0, armN: [94, 94], armF: [92, 92], legN: [8, -6, 90], legF: [6, -6, 90] })],
    props: [{ type: 'wall', x: 166 }],
    highlight: ['armN-upper', 'torso'],
  },
  'biceps-wall': {
    frames: [P(stand, { x: 104, torso: 2, armN: [-84, -88], armF: [6, 4] })],
    props: [{ type: 'wall', x: 50 }],
    highlight: ['armN-upper', 'armN-fore'],
    glow: ['shoulderN'],
  },
  'upper-back-round': {
    frames: [P(stand, { x: 96, torso: 8, curve: -6, head: 25, armN: [86, 92], armF: [84, 90], legN: [6, -4, 90], legF: [4, -4, 90] })],
    highlight: ['torso'],
  },

  // ---------------------------------------------------------------- PNF · legs
  'quad-standing': {
    frames: [P(stand, { x: 96, armN: [-22, -8], armF: [74, 82], legN: [-6, -168, -100], legF: [0, 0, 90] })],
    props: [{ type: 'wall', x: 148 }],
    highlight: ['legN-thigh'],
  },
  'quad-strap': {
    frames: [P(stand, { x: 96, armN: [-12, -2], armF: [74, 82], legN: [-8, -110, -60], legF: [0, 0, 90] })],
    props: [{ type: 'wall', x: 148 }, { type: 'strap', from: 'wristN', to: 'ankleN' }],
    highlight: ['legN-thigh'],
  },
  'calf-wall': {
    frames: [P(stand, { x: 98, y: 74, torso: 14, armN: [76, 84], armF: [74, 82], legN: [-20, -20, 90], legF: [16, -8, 90] })],
    props: [{ type: 'wall', x: 152 }],
    highlight: ['legN-shin'],
  },

  // ---------------------------------------------------------------- PNF · push
  'front-shoulder': {
    frames: [P(stand, { x: 100, torso: 16, head: 4, armN: [-58, -58], armF: [-55, -55] })],
    highlight: ['armN-upper'],
    glow: ['shoulderN', 'chest'],
  },
  'front-shoulder-bench': {
    frames: [P(stand, { x: 104, y: 86, torso: 4, armN: [-27, -27], armF: [-25, -25], legN: [45, -35, 90], legF: [43, -35, 90] })],
    props: [{ type: 'block', x: 58, y: 91, w: 30, h: 47, r: 5 }],
    highlight: ['armN-upper'],
    glow: ['shoulderN'],
  },
  'triceps-overhead': {
    frames: [P(stand, { x: 100, y: 74, armN: [192, -14], armF: [150, 255] })],
    highlight: ['armN-upper'],
    glow: ['elbowN'],
  },
  'cross-body': {
    frames: [P(standFront, { armN: [86, 92], armF: [-15, -95] })],
    highlight: ['armN-upper'],
    glow: ['shoulderN'],
  },

  // ---------------------------------------------------------------- weekly long session
  'down-dog': {
    frames: [{
      x: 96, y: 74, torso: 132, curve: 0, head: 0,
      armN: [42, 42], armF: [40, 40], legN: [-24, -24, 80], legF: [-22, -22, 80],
    }],
    highlight: ['legN-thigh', 'legN-shin'],
    glow: ['shoulderN'],
  },
  'half-split': {
    frames: [{
      x: 76, y: 103, torso: 62, curve: -3, head: 10,
      armN: [4, 4], armF: [2, 2], legN: [60, 60, 160], legF: [0, -90, -92],
    }],
    highlight: ['legN-thigh'],
  },
  'thread-needle': {
    frames: [{
      x: 66, y: 104, torso: 110, head: 10,
      armN: [-60, -70], armNLen: 0.55, armF: [50, 80], legN: [0, -90, -90], legF: [-2, -90, -90],
    }],
    highlight: ['torso'],
    glow: ['shoulderN'],
  },
  puppy: {
    frames: [{
      x: 66, y: 103, torso: 114, head: 14,
      armN: [74, 82], armF: [72, 80], legN: [0, -90, -90], legF: [-2, -90, -90],
    }],
    highlight: ['armN-upper', 'torso'],
  },
  sphinx: {
    frames: [{
      x: 86, y: 132, torso: 60, head: -20,
      armN: [2, 90], armF: [0, 88], legN: [-90, -90, -100], legF: [-91, -91, -100],
    }],
    highlight: ['torso'],
  },
  'seated-fold': {
    frames: [{
      x: 66, y: 130, torso: 66, curve: -4, head: 10,
      armN: [76, 84], armF: [74, 82], legN: [90, 90, 175], legF: [91, 91, 175],
    }],
    highlight: ['legN-thigh', 'legN-shin'],
  },
  'seated-butterfly': {
    frames: [{
      view: 'front', x: 100, y: 130, torso: 0, head: 0,
      armN: [-10, 22], armF: [10, -22], legN: [-100, 72, 90], legF: [100, -72, -90],
    }],
    highlight: ['legN-thigh', 'legF-thigh'],
  },
  'happy-baby': {
    frames: [P(supine, { armN: [165, 165], armF: [162, 162], legN: [212, 180, 90], legF: [208, 178, 90] })],
    glow: ['pelvis'],
  },
};

export const FALLBACK: FigureDef = { frames: [stand] };
