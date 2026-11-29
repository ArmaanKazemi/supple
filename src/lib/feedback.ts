// Sound, haptics and screen wake lock for the session player.

let ctx: AudioContext | null = null;

/** Must be called from a tap (iOS only allows audio after a user gesture). */
export function unlockAudio() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
    // A silent blip fully unlocks iOS output.
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    g.gain.value = 0;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.01);
  } catch {
    /* no audio */
  }
}

function tone(freq: number, start: number, dur: number, peak: number) {
  if (!ctx) return;
  const t = ctx.currentTime + start;
  const o = ctx.createOscillator();
  const o2 = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = 'sine';
  o2.type = 'sine';
  o.frequency.value = freq;
  o2.frequency.value = freq * 2.01; // soft bell overtone
  const g2 = ctx.createGain();
  g2.gain.value = 0.25;
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g);
  o2.connect(g2).connect(g);
  g.connect(ctx.destination);
  o.start(t);
  o2.start(t);
  o.stop(t + dur + 0.05);
  o2.stop(t + dur + 0.05);
}

export type Cue = 'move' | 'side' | 'go' | 'finish' | 'tick' | 'contract' | 'relax';

export function chime(cue: Cue) {
  if (!ctx) return;
  if (ctx.state === 'suspended') void ctx.resume();
  switch (cue) {
    case 'move': tone(587, 0, 1.4, 0.16); tone(880, 0.12, 1.6, 0.1); break;
    case 'side': tone(659, 0, 1.0, 0.13); break;
    case 'go': tone(784, 0, 0.9, 0.12); break;
    case 'tick': tone(1046, 0, 0.25, 0.05); break;
    case 'contract': tone(440, 0, 0.6, 0.14); tone(440, 0.22, 0.6, 0.1); break;
    case 'relax': tone(698, 0, 1.6, 0.12); tone(523, 0.2, 1.8, 0.08); break;
    case 'finish': tone(523, 0, 1.6, 0.14); tone(659, 0.18, 1.6, 0.12); tone(784, 0.36, 2.2, 0.12); break;
  }
}

// iPhone Safari has no navigator.vibrate. Since iOS 18, toggling a native
// <input type="checkbox" switch> plays a system haptic, so we use that as a fallback.
let hapticLabel: HTMLLabelElement | null = null;
function tapHaptic() {
  if (!hapticLabel) {
    hapticLabel = document.createElement('label');
    hapticLabel.ariaHidden = 'true';
    hapticLabel.style.display = 'none';
    const input = document.createElement('input');
    input.type = 'checkbox';
    input.setAttribute('switch', '');
    hapticLabel.appendChild(input);
    document.head.appendChild(hapticLabel);
  }
  hapticLabel.click();
}
export function buzz(pattern: number | number[] = 40) {
  if ('vibrate' in navigator && typeof navigator.vibrate === 'function') {
    navigator.vibrate(pattern);
    return;
  }
  try {
    // Must run synchronously inside the tap for iOS to allow it.
    tapHaptic();
    if (Array.isArray(pattern) && pattern.length > 2) setTimeout(() => { try { tapHaptic(); } catch { /* */ } }, 160);
  } catch {
    /* no haptics */
  }
}

// ---- Wake lock --------------------------------------------------------------

let sentinel: WakeLockSentinel | null = null;
let wanted = false;

async function acquire() {
  try {
    if (!('wakeLock' in navigator) || document.visibilityState !== 'visible') return;
    sentinel = await navigator.wakeLock.request('screen');
    sentinel.addEventListener('release', () => { sentinel = null; });
  } catch {
    /* denied or unsupported */
  }
}
function onVisibility() {
  if (wanted && document.visibilityState === 'visible' && !sentinel) void acquire();
}

export function keepAwake(on: boolean) {
  wanted = on;
  if (on) {
    document.addEventListener('visibilitychange', onVisibility);
    void acquire();
  } else {
    document.removeEventListener('visibilitychange', onVisibility);
    void sentinel?.release();
    sentinel = null;
  }
}
export const wakeLockSupported = () => 'wakeLock' in navigator;
