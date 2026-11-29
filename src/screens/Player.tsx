import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Figure } from '../figures/Figure';
import { MediaView } from '../ui/Media';
import { addSession, getDay, getMoves, getRoutine, getSettings, uid } from '../db/db';
import { contextFor } from '../lib/plan';
import { dateKey, formatClock } from '../lib/date';
import { buzz, chime, keepAwake, unlockAudio, type Cue } from '../lib/feedback';
import { buildTimeline, doseLabel, resolveStep, workSeconds, type PlanContext, type Segment } from '../lib/timeline';
import type { Move, Routine, Settings } from '../types';
import { Backdrop, moodRoot } from '../ui/Backdrop';
import { Icon } from '../ui/Icon';
import { Ring } from '../ui/Ring';

type Phase = 'intro' | 'running' | 'paused' | 'done';

interface Loaded {
  ctx: PlanContext;
  routine: Routine;
  moves: Map<string, Move>;
  settings: Settings;
  segs: Segment[];
}

export function Player({ routineId }: { routineId: string }) {
  const [data, setData] = useState<Loaded | null | undefined>();
  useEffect(() => {
    (async () => {
      const [routine, moves, settings, day] = await Promise.all([getRoutine(routineId), getMoves(), getSettings(), getDay(dateKey())]);
      if (!routine) return setData(null);
      const ctx = contextFor(settings, day.recovery);
      setData({ routine, moves, settings, ctx, segs: buildTimeline(routine, moves, ctx) });
    })();
  }, [routineId]);

  if (data === undefined) return <div className="player" />;
  if (data === null) {
    return (
      <div className="player center-col">
        <p>That routine no longer exists.</p>
        <a className="pill-btn" href="#/">Back to today</a>
      </div>
    );
  }
  return <Session {...data} />;
}

function pnfCue(seg: Segment) {
  switch (seg.pnf?.phase) {
    case 'stretch': return seg.pnf.round === 1 ? `${seg.move.cues[0]} Ease into the stretch.` : 'Ease back into the stretch.';
    case 'contract': return `${seg.move.contractCue ?? 'Push gently against the stretch.'} About 30% effort, no movement.`;
    case 'relax': return 'Breathe out, let go, and sink a little deeper.';
    default: return '';
  }
}

function breathAt(p: { inhale: number; exhale: number }, sec: number) {
  const cyc = p.inhale + p.exhale;
  const t = sec % cyc;
  const inhale = t < p.inhale;
  const k = inhale ? t / p.inhale : 1 - (t - p.inhale) / p.exhale;
  return { scale: 0.55 + 0.45 * (0.5 - 0.5 * Math.cos(Math.PI * k)), label: inhale ? `INHALE ${p.inhale}` : `EXHALE ${p.exhale}` };
}

function Session({ routine, settings, segs, moves, ctx }: Loaded) {
  const [phase, setPhase] = useState<Phase>('intro');
  const [, setFrame] = useState(0);
  const [confirmEnd, setConfirmEnd] = useState(false);

  // Engine state lives in a ref so the animation loop never sees stale values.
  const eng = useRef({
    idx: 0,
    endAt: 0,
    remainingMs: 0,
    startedAt: 0,
    workDone: new Map<number, number>(),
    lastTick: -1,
    logged: false,
    renderKey: '',
  });
  const ringCtl = useRef<((p: number) => void) | null>(null);
  const pacerEl = useRef<HTMLSpanElement>(null);

  const planned = useMemo(() => workSeconds(segs), [segs]);
  const steps = routine.steps.length;

  const cue = useCallback((c: Cue) => {
    if (settings.sound) chime(c);
    if (settings.haptics) buzz(c === 'finish' ? [60, 80, 60] : c === 'tick' ? 10 : 40);
  }, [settings.sound, settings.haptics]);

  const completedSec = () => {
    let ms = 0;
    eng.current.workDone.forEach((v) => (ms += v));
    return Math.round(ms / 1000);
  };

  const log = useCallback(async (finished: boolean) => {
    const e = eng.current;
    if (e.logged) return;
    const done = completedSec();
    if (!finished && done < 10) return; // nothing meaningful to save
    e.logged = true;
    const movesDone = new Set<string>();
    const byMove = new Map<string, { need: number; got: number }>();
    segs.forEach((s, i) => {
      if (s.kind !== 'work') return;
      const v = byMove.get(s.move.id) ?? { need: 0, got: 0 };
      v.need += s.durationSec * 1000;
      v.got += e.workDone.get(i) ?? 0;
      byMove.set(s.move.id, v);
    });
    byMove.forEach((v, id) => v.got >= v.need * 0.8 && movesDone.add(id));
    await addSession({
      id: uid(),
      date: dateKey(new Date(e.startedAt)),
      routineId: routine.id,
      routineName: routine.name,
      kind: routine.kind,
      startedAt: e.startedAt,
      endedAt: Date.now(),
      plannedSec: planned,
      completedSec: done,
      completed: finished && done >= planned * 0.5,
      movesDone: [...movesDone],
    });
  }, [segs, routine, planned]);

  const finish = useCallback(() => {
    keepAwake(false);
    cue('finish');
    setPhase('done');
    void log(true);
  }, [cue, log]);

  /** Jump to segment i, starting at time t. `quiet` suppresses cues (catch-up after backgrounding). */
  const goTo = useCallback((i: number, t = performance.now(), quiet = false) => {
    const e = eng.current;
    if (i >= segs.length) return finish();
    const seg = segs[i];
    e.idx = i;
    e.endAt = t + seg.durationSec * 1000;
    e.remainingMs = seg.durationSec * 1000;
    e.lastTick = -1;
    if (!quiet) {
      if (seg.pnf?.phase === 'contract') cue('contract');
      else if (seg.pnf?.phase === 'relax') cue('relax');
      else if (seg.kind === 'work') cue('go');
      else if (seg.prepLabel === 'SWITCH SIDES') cue('side');
      else cue('move');
    }
    setFrame((f) => f + 1);
  }, [segs, cue, finish]);

  // Animation loop
  useEffect(() => {
    if (phase !== 'running') return;
    let raf = 0;
    const loop = () => {
      const e = eng.current;
      let now = performance.now();
      // Catch up if the app was in the background.
      let guard = 0;
      while (now >= e.endAt && guard++ < 500) {
        const seg = segs[e.idx];
        if (seg.kind === 'work') e.workDone.set(e.idx, seg.durationSec * 1000);
        const behind = now - e.endAt > 1500;
        if (e.idx + 1 >= segs.length) return finish();
        goTo(e.idx + 1, e.endAt, behind);
        now = performance.now();
      }
      const seg = segs[e.idx];
      e.remainingMs = e.endAt - now;
      const elapsed = seg.durationSec * 1000 - e.remainingMs;
      if (seg.kind === 'work') e.workDone.set(e.idx, Math.max(e.workDone.get(e.idx) ?? 0, elapsed));
      const secLeft = Math.ceil(e.remainingMs / 1000);
      if (seg.kind === 'prep' && secLeft <= 3 && secLeft >= 1 && secLeft !== e.lastTick) {
        e.lastTick = secLeft;
        if (settings.sound) chime('tick');
      }
      // Smooth parts are written straight to the DOM; React only re-renders
      // when the number, label or move changes (a few times a second at most).
      ringCtl.current?.(e.remainingMs / (seg.durationSec * 1000));
      let breath = '';
      if (seg.kind === 'work' && seg.pacer) {
        const b = breathAt(seg.pacer, elapsed / 1000);
        breath = b.label;
        if (pacerEl.current) pacerEl.current.style.transform = `scale(${b.scale.toFixed(3)})`;
      }
      const key = `${e.idx}|${secLeft}|${breath}`;
      if (key !== e.renderKey) {
        e.renderKey = key;
        setFrame((f) => (f + 1) % 1e6);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase, segs, goTo, finish, settings.sound]);

  // Save partial progress if the app is closed mid-session.
  useEffect(() => {
    const onHide = () => {
      if (phase === 'running' || phase === 'paused') void log(false);
    };
    window.addEventListener('pagehide', onHide);
    return () => window.removeEventListener('pagehide', onHide);
  }, [phase, log]);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add('lock');
    root.style.setProperty('--session-root', moodRoot(routine.backdrop));
    // If iOS already keeps the page above the home-indicator strip, don't add
    // the safe-area padding a second time (it pushed the controls up).
    const standalone = matchMedia('(display-mode: standalone)').matches;
    if (standalone && screen.height - window.innerHeight > 20) root.style.setProperty('--player-pb', '16px');
    const meta = document.querySelector('meta[name="theme-color"]');
    const prevTheme = meta?.getAttribute('content');
    meta?.setAttribute('content', moodRoot(routine.backdrop));
    return () => {
      root.classList.remove('lock');
      root.style.removeProperty('--session-root');
      root.style.removeProperty('--player-pb');
      if (meta && prevTheme) meta.setAttribute('content', prevTheme);
      keepAwake(false);
    };
  }, []);

  const begin = () => {
    unlockAudio();
    keepAwake(true);
    eng.current.startedAt = Date.now();
    setPhase('running');
    goTo(0);
  };
  const pause = () => {
    const e = eng.current;
    e.remainingMs = Math.max(0, e.endAt - performance.now());
    setPhase('paused');
  };
  const resume = () => {
    unlockAudio();
    keepAwake(true);
    const e = eng.current;
    e.endAt = performance.now() + e.remainingMs;
    setPhase('running');
  };
  const skip = () => {
    const e = eng.current;
    const wasPaused = phase === 'paused';
    goTo(e.idx + 1);
    if (wasPaused) eng.current.remainingMs = segs[eng.current.idx]?.durationSec * 1000;
  };
  const unitStart = (i: number) => (segs[i].kind === 'work' && i > 0 && segs[i - 1].kind === 'prep' && segs[i - 1].move === segs[i].move && segs[i - 1].side === segs[i].side ? i - 1 : i);
  const back = () => {
    const e = eng.current;
    const seg = segs[e.idx];
    const elapsed = seg.durationSec * 1000 - (phase === 'paused' ? e.remainingMs : e.endAt - performance.now());
    const u = unitStart(e.idx);
    const target = e.idx > u || elapsed > 3000 || u === 0 ? u : unitStart(u - 1);
    goTo(target);
    if (phase === 'paused') eng.current.remainingMs = segs[target].durationSec * 1000;
  };
  const endEarly = async () => {
    keepAwake(false);
    await log(false);
    location.hash = '#/';
  };

  // ---- Views ---------------------------------------------------------------

  if (phase === 'intro') {
    const mins = Math.round(segs.reduce((a, s) => a + s.durationSec, 0) / 60);
    return (
      <div className="player">
        <Backdrop mood={routine.backdrop} seed={5} shade="full" />
        <div className="player-top">
          <span className="label light">{routine.kind === 'custom' ? 'Routine' : routine.kind.toUpperCase()}</span>
          <a className="glass-btn" href="#/" aria-label="Close"><Icon name="close" /></a>
        </div>
        <div className="intro">
          <h1 className="display">{routine.name}</h1>
          <p className="intro-blurb">{routine.blurb}</p>
          <div className="label light">{mins} min · {steps} moves</div>
          {ctx.gentle && <div className="intro-note">Red recovery: gentle version, no hard contractions, shorter holds.</div>}
          <ol className="intro-list">
            {routine.steps.map((st, i) => {
              const r = resolveStep(st, moves, ctx);
              if (!r) return null;
              return (
                <li key={i}>
                  <span className="intro-num">{String(i + 1).padStart(2, '0')}</span>
                  <span className="intro-name">
                    {r.move.name}
                    {r.original && (
                      <span className="swap-tag">
                        {r.reason === 'recovery' ? 'gentle' : `${r.original.joints.filter((j) => ctx.sensitiveJoints?.includes(j)).join(' + ')}-friendly`} · instead of {r.original.name}
                      </span>
                    )}
                  </span>
                  <span className="intro-dose">{doseLabel(r.dose)}{r.move.sides === 'each' ? ' / side' : ''}</span>
                </li>
              );
            })}
          </ol>
        </div>
        <div className="player-bottom">
          <button className="pill-btn lime wide" onClick={begin}>Begin</button>
        </div>
      </div>
    );
  }

  if (phase === 'done') {
    const done = completedSec();
    return (
      <div className="player">
        <Backdrop mood={routine.backdrop} seed={5} shade="full" />
        <div className="player-top"><span /><a className="glass-btn" href="#/" aria-label="Close"><Icon name="close" /></a></div>
        <div className="center-col grow">
          <Ring size={240} progress={1}>
            <div className="label light">Complete</div>
            <div className="big-num">{Math.max(1, Math.round(done / 60))}</div>
            <div className="sub">minutes</div>
          </Ring>
          <h2 className="display sm">{routine.name}</h2>
          <p className="muted">Logged. Nice work.</p>
        </div>
        <div className="player-bottom"><a className="pill-btn lime wide" href="#/">Back to today</a></div>
      </div>
    );
  }

  // running / paused
  const e = eng.current;
  const seg = segs[e.idx];
  const remaining = phase === 'paused' ? e.remainingMs : Math.max(0, e.endAt - performance.now());
  const frac = seg.durationSec ? remaining / (seg.durationSec * 1000) : 0;
  const elapsedSec = seg.durationSec - remaining / 1000;

  // Step progress bars
  const stepFill = routine.steps.map((_, si) => {
    let total = 0, got = 0;
    segs.forEach((s, i) => {
      if (s.stepIndex !== si) return;
      total += s.durationSec;
      if (i < e.idx) got += s.durationSec;
      else if (i === e.idx) got += s.durationSec - remaining / 1000;
    });
    return total ? got / total : 0;
  });

  // Next up: the next work segment that isn't this one
  const curWork = seg.kind === 'work' ? e.idx : e.idx + 1;
  const nextWork = segs.slice(curWork + 1).find((s) => s.kind === 'work' && !(s.move === seg.move && s.side === seg.side && s.pnf));
  const totalLeft = segs.slice(e.idx + 1).reduce((a, s) => a + s.durationSec, 0) + remaining / 1000;

  let label: string;
  let pacerScale = 1;
  if (seg.kind === 'prep') label = seg.prepLabel ?? 'GET READY';
  else if (seg.pacer) {
    const b = breathAt(seg.pacer, elapsedSec);
    pacerScale = b.scale;
    label = b.label;
  } else if (seg.pnf) label = seg.pnf.phase === 'stretch' ? 'STRETCH' : seg.pnf.phase === 'contract' ? 'CONTRACT' : 'RELAX DEEPER';
  else label = seg.reps ? 'REPS' : seg.flow ? 'FLOW' : 'HOLD';
  if (seg.sideLabel) label += ` · ${seg.sideLabel}`;


  return (
    <div className={`player${seg.kind === 'prep' ? ' is-prep' : ''}`}>
      <Backdrop mood={routine.backdrop} seed={5} shade="full" />
      <div className="story-bars">
        {stepFill.map((f, i) => <span key={i} className="story-bar"><span style={{ width: `${f * 100}%` }} /></span>)}
      </div>
      <div className="player-top">
        <span className="label light">
          {String(seg.stepIndex + 1).padStart(2, '0')}/{String(steps).padStart(2, '0')} · {formatClock(totalLeft)} left
        </span>
        <button className="glass-btn" onClick={() => { if (phase === 'running') pause(); setConfirmEnd(true); }} aria-label="End session">
          <Icon name="close" />
        </button>
      </div>

      <div className="stage">
        <Ring size={Math.min(272, Math.round(window.innerHeight * 0.33))} progress={frac} stroke={3} control={ringCtl} animate={false}
          color={seg.kind === 'prep' ? 'rgba(255,255,255,0.85)' : seg.pnf?.phase === 'contract' ? 'var(--yellow)' : 'var(--lime)'}>
          {seg.pacer && seg.kind === 'work' && (
            <span ref={pacerEl} className="pacer" style={{ transform: `scale(${pacerScale})` }} />
          )}
          <div className={`ring-figure${seg.kind === 'prep' ? ' preview' : ''}`} key={seg.move.id}>
            {seg.move.mediaId ? <MediaView id={seg.move.mediaId} className="ring-media" /> : <Figure id={seg.move.figure ?? seg.move.id} still={phase === 'paused'} />}
          </div>
          <div className="label light phase-label">{label}</div>
          {seg.kind === 'work' && seg.reps ? (
            <div className="mid-num">{seg.reps}<span className="mid-unit">reps</span></div>
          ) : (
            <div className="mid-num">{formatClock(remaining / 1000)}</div>
          )}
        </Ring>

        <div className="move-text" key={`${seg.move.id}-${seg.kind === 'prep' ? 'p' : 'w'}-${seg.pnf?.phase ?? ''}`}>
          <h2 className="move-name">{seg.move.name}</h2>
          {seg.pnf ? (
            <>
              <p className={`pnf-cue pnf-${seg.pnf.phase}`}>{pnfCue(seg)}</p>
              <div className="label light pnf-round">Round {seg.pnf.round} of {seg.pnf.rounds}</div>
            </>
          ) : (
            <ul className="cues">
              {seg.move.cues.map((c, i) => <li key={i}>{c}</li>)}
            </ul>
          )}
        </div>
      </div>

      <div className="player-bottom">
        {nextWork ? (
          <div className="next-up">
            <span className="label light">Next</span>
            <span className="next-name">{nextWork.move.name}{nextWork.sideLabel ? ` · ${nextWork.sideLabel}` : ''}</span>
            <span className="label light">{nextWork.reps ? `${nextWork.reps} reps` : nextWork.pnf ? 'PNF' : `${nextWork.durationSec} s`}</span>
          </div>
        ) : (
          <div className="next-up"><span className="label light">Last move</span></div>
        )}
        <div className="controls">
          <button className="glass-btn lg" onClick={back} aria-label="Back"><Icon name="prev" size={22} /></button>
          {phase === 'running' ? (
            <button className="round-btn xl" onClick={pause} aria-label="Pause"><Icon name="pause" size={26} stroke={2.4} /></button>
          ) : (
            <button className="round-btn xl" onClick={resume} aria-label="Resume"><Icon name="play" size={26} fill /></button>
          )}
          <button className="glass-btn lg" onClick={skip} aria-label="Skip"><Icon name="next" size={22} /></button>
        </div>
      </div>

      {confirmEnd && (
        <div className="sheet-backdrop" onClick={() => setConfirmEnd(false)}>
          <div className="sheet" onClick={(ev) => ev.stopPropagation()}>
            <div className="label">End session</div>
            <p className="sheet-text">{Math.round(completedSec() / 60)} of {Math.round(planned / 60)} min done. Progress so far is saved as a partial session.</p>
            <button className="pill-btn lime wide" onClick={() => { setConfirmEnd(false); resume(); }}>Keep going</button>
            <button className="pill-btn ghost wide" onClick={endEarly}>End and save</button>
            <button className="text-btn" onClick={() => { eng.current.logged = true; keepAwake(false); location.hash = '#/'; }}>Discard</button>
          </div>
        </div>
      )}
    </div>
  );
}
