// A tiny 2D rig for drawing move diagrams.
//
// Angles are in degrees measured from straight DOWN, positive toward screen-right
// (so 0 = down, 90 = right, 180 = up, -90 / 270 = left). Every limb segment has
// an absolute angle, which keeps poses easy to author and to animate.

export type View = 'side' | 'front' | 'top';

export interface Pose {
  view?: View;
  /** Pelvis position in the 200 × 150 canvas. */
  x: number;
  y: number;
  /** Torso direction measured from straight UP, positive leans right. */
  torso: number;
  /** Spine bend: negative arches up (cat), positive sags (cow). */
  curve?: number;
  /** Head angle relative to the torso line. */
  head?: number;
  /** Near (n) and far (f) limbs: [upper, lower] and [thigh, shin, foot]. */
  armN: [number, number];
  armF: [number, number];
  legN: [number, number, number];
  legF: [number, number, number];
  /** Foreshortening (0–1) for limbs pointing at the camera. */
  armNLen?: number;
  armFLen?: number;
  legNLen?: number;
  legFLen?: number;
  eyes?: 'closed';
}

export type Joint =
  | 'pelvis' | 'neck' | 'head' | 'chest'
  | 'shoulderN' | 'elbowN' | 'wristN' | 'shoulderF' | 'elbowF' | 'wristF'
  | 'hipN' | 'kneeN' | 'ankleN' | 'toeN' | 'hipF' | 'kneeF' | 'ankleF' | 'toeF';

export type Segment =
  | 'torso' | 'armN-upper' | 'armN-fore' | 'armF-upper' | 'armF-fore'
  | 'legN-thigh' | 'legN-shin' | 'legF-thigh' | 'legF-shin';

export type Prop =
  | { type: 'wall'; x: number }
  | { type: 'door'; x: number }
  | { type: 'block'; x: number; y: number; w: number; h: number; r?: number }
  | { type: 'strap'; from: Joint; to: Joint }
  | { type: 'mat' };

export interface Guide {
  /** Dotted arc showing a path of motion. */
  at: Joint;
  r: number;
  from: number;
  to: number;
}

export interface FigureDef {
  frames: Pose[];
  /** Seconds per full loop (only used with 2+ frames). */
  period?: number;
  /** 'pingpong' eases back and forth; 'loop' runs linearly (circles). */
  mode?: 'pingpong' | 'loop';
  glow?: Joint[];
  highlight?: Segment[];
  props?: Prop[];
  guides?: Guide[];
  /** Pulse the glow (breathing). */
  breathe?: boolean;
}

export const L = { torso: 40, neck: 6, headR: 7.5, upper: 23, fore: 21, thigh: 34, shin: 33, foot: 9 };
export const FLOOR = 138;

type P = [number, number];
const rad = (d: number) => (d * Math.PI) / 180;
const step = (p: P, angle: number, len: number): P => [p[0] + Math.sin(rad(angle)) * len, p[1] + Math.cos(rad(angle)) * len];

export interface Solved {
  j: Record<Joint, P>;
  spineCtrl: P;
  headR: number;
  view: View;
  eyes?: 'closed';
  faceDir: number;
}

export function solve(p: Pose): Solved {
  const view = p.view ?? 'side';
  const pelvis: P = [p.x, p.y];
  const torsoAngle = 180 - p.torso; // convert "from up" to "from down"
  const neck = step(pelvis, torsoAngle, L.torso);
  const head = step(neck, torsoAngle + (p.head ?? 0), L.neck + L.headR);
  const chest = step(pelvis, torsoAngle, L.torso * 0.72);

  // Perpendicular for spine curve and for left/right offsets.
  const nx = Math.cos(rad(torsoAngle));
  const ny = -Math.sin(rad(torsoAngle));
  const mid = step(pelvis, torsoAngle, L.torso / 2);
  const c = p.curve ?? 0;
  const spineCtrl: P = [mid[0] + nx * c * 2, mid[1] + ny * c * 2];

  // Shoulder / hip attachment. Front view spreads them sideways; side & top
  // views give the far side a small offset to suggest depth.
  const sh = step(pelvis, torsoAngle, L.torso - 4);
  let shoulderN: P, shoulderF: P, hipN: P, hipF: P;
  if (view === 'front') {
    shoulderN = [sh[0] + nx * 12, sh[1] + ny * 12];
    shoulderF = [sh[0] - nx * 12, sh[1] - ny * 12];
    hipN = [pelvis[0] + nx * 6.5, pelvis[1] + ny * 6.5];
    hipF = [pelvis[0] - nx * 6.5, pelvis[1] - ny * 6.5];
  } else {
    shoulderN = sh;
    shoulderF = [sh[0] - 1.5, sh[1] - 2];
    hipN = pelvis;
    hipF = [pelvis[0] - 1.5, pelvis[1] - 2];
  }

  const an = p.armNLen ?? 1, af = p.armFLen ?? 1, ln = p.legNLen ?? 1, lf = p.legFLen ?? 1;
  const elbowN = step(shoulderN, p.armN[0], L.upper * an);
  const wristN = step(elbowN, p.armN[1], L.fore * an);
  const elbowF = step(shoulderF, p.armF[0], L.upper * af);
  const wristF = step(elbowF, p.armF[1], L.fore * af);
  const kneeN = step(hipN, p.legN[0], L.thigh * ln);
  const ankleN = step(kneeN, p.legN[1], L.shin * ln);
  const toeN = step(ankleN, p.legN[2], L.foot * (view === 'front' ? 0.45 : 1));
  const kneeF = step(hipF, p.legF[0], L.thigh * lf);
  const ankleF = step(kneeF, p.legF[1], L.shin * lf);
  const toeF = step(ankleF, p.legF[2], L.foot * (view === 'front' ? 0.45 : 1));

  return {
    j: {
      pelvis, neck, head, chest, shoulderN, elbowN, wristN, shoulderF, elbowF, wristF,
      hipN, kneeN, ankleN, toeN, hipF, kneeF, ankleF, toeF,
    },
    spineCtrl,
    headR: L.headR,
    view,
    eyes: p.eyes,
    faceDir: torsoAngle + (p.head ?? 0) - 90,
  };
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const lerpArr = <T extends number[]>(a: T, b: T, t: number) => a.map((v, i) => lerp(v, b[i], t)) as T;

export function interpolate(a: Pose, b: Pose, t: number): Pose {
  return {
    ...a,
    x: lerp(a.x, b.x, t),
    y: lerp(a.y, b.y, t),
    torso: lerp(a.torso, b.torso, t),
    curve: lerp(a.curve ?? 0, b.curve ?? 0, t),
    head: lerp(a.head ?? 0, b.head ?? 0, t),
    armN: lerpArr(a.armN, b.armN, t),
    armF: lerpArr(a.armF, b.armF, t),
    legN: lerpArr(a.legN, b.legN, t),
    legF: lerpArr(a.legF, b.legF, t),
    armNLen: lerp(a.armNLen ?? 1, b.armNLen ?? 1, t),
    armFLen: lerp(a.armFLen ?? 1, b.armFLen ?? 1, t),
    legNLen: lerp(a.legNLen ?? 1, b.legNLen ?? 1, t),
    legFLen: lerp(a.legFLen ?? 1, b.legFLen ?? 1, t),
  };
}

/** Pose at time `sec` for an animated figure. */
export function poseAt(def: FigureDef, rawSec: number): Pose {
  const f = def.frames;
  const sec = Math.max(0, rawSec);
  if (f.length < 2) return f[0];
  const period = def.period ?? 3;
  if (def.mode === 'loop') {
    const u = ((sec % period) / period) * f.length;
    const i = Math.floor(u);
    return interpolate(f[i % f.length], f[(i + 1) % f.length], u - i);
  }
  // ping-pong through the frames with an ease
  const segs = f.length - 1;
  const u = (sec % period) / period; // 0..1
  const tri = u < 0.5 ? u * 2 : 2 - u * 2; // 0→1→0
  const pos = tri * segs;
  const i = Math.max(0, Math.min(segs - 1, Math.floor(pos)));
  const t = pos - i;
  const e = 0.5 - 0.5 * Math.cos(Math.PI * t);
  return interpolate(f[i], f[i + 1], e);
}
