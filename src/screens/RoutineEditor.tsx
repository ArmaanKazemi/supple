import { useEffect, useState } from 'react';
import { deleteRoutine, getMoves, getRoutines, getSettings, putRoutine, resetRoutine, seedRoutine, uid } from '../db/db';
import { BODY_AREAS, DAY_TYPES, WEEKDAYS, WEEK_ORDER, nice } from '../lib/labels';
import { buildTimeline, doseLabel, totalSeconds } from '../lib/timeline';
import type { Backdrop as Mood, BodyArea, Dose, Move, Routine, RoutineStep, ScheduleDays, Settings } from '../types';
import { Backdrop } from '../ui/Backdrop';
import { Figure } from '../figures/Figure';
import { Icon } from '../ui/Icon';

const MOODS: Mood[] = ['moss', 'dusk', 'sand', 'sea', 'ember', 'fog'];

const blank = (): Routine => ({
  id: `r-${uid()}`, name: '', kind: 'custom', blurb: '', steps: [], transitionSec: 8,
  days: { on: 'never' }, time: { anchor: 'bed', offsetMin: -60 }, backdrop: 'moss', custom: true,
});

export function RoutineEditor({ id }: { id: string }) {
  const [draft, setDraft] = useState<Routine | null>(null);
  const [moves, setMoves] = useState<Map<string, Move>>(new Map());
  const [settings, setSettings] = useState<Settings>();
  const [adding, setAdding] = useState(false);
  const [editStep, setEditStep] = useState<number | null>(null);
  const isNew = id === 'new';
  const dupOf = id.startsWith('copy:') ? id.slice(5) : null;

  useEffect(() => {
    (async () => {
      const [m, routines, s] = await Promise.all([getMoves(), getRoutines(), getSettings()]);
      setMoves(m);
      setSettings(s);
      let r: Routine | undefined;
      if (isNew) r = blank();
      else if (dupOf) {
        const src = routines.find((x) => x.id === dupOf);
        if (src) r = { ...structuredClone(src), id: `r-${uid()}`, name: `${src.name} (copy)`, kind: 'custom', custom: true, edited: undefined, days: { on: 'never' } };
      } else r = routines.find((x) => x.id === id);
      setDraft(r ? structuredClone(r) : null);
    })();
  }, [id, isNew, dupOf]);

  if (draft === null || !settings) {
    return <div className="screen"><header className="top"><div><div className="label">Routine</div><h1 className="title">{draft === null ? 'Not found' : ''}</h1></div>
      <a className="glass-btn" href="#/library"><Icon name="close" /></a></header></div>;
  }

  const set = (patch: Partial<Routine>) => setDraft({ ...draft, ...patch });
  const setSteps = (steps: RoutineStep[]) => set({ steps });
  const move = (i: number, dir: -1 | 1) => {
    const s = [...draft.steps];
    const j = i + dir;
    if (j < 0 || j >= s.length) return;
    [s[i], s[j]] = [s[j], s[i]];
    setSteps(s);
  };
  const seeded = !!seedRoutine(draft.id);
  const mins = Math.round(totalSeconds(buildTimeline(draft, moves)) / 60);
  const canSave = draft.name.trim().length > 0 && draft.steps.length > 0;

  const save = async () => {
    if (!canSave) return;
    await putRoutine({ ...draft, name: draft.name.trim() });
    location.hash = '#/library';
  };
  const remove = async () => {
    if (!confirm(`Delete “${draft.name}”?`)) return;
    await deleteRoutine(draft.id);
    location.hash = '#/library';
  };
  const reset = async () => {
    if (!confirm('Put this routine back to the original version?')) return;
    await resetRoutine(draft.id);
    location.hash = '#/library';
  };

  const days = draft.days;
  const setDays = (d: ScheduleDays) => set({ days: d });

  return (
    <div className="screen editor">
      <header className="top">
        <div>
          <div className="label">{isNew || dupOf ? 'New routine' : seeded ? 'Built-in routine' : 'Your routine'} · {mins} min</div>
          <h1 className="title">{draft.name || 'Untitled'}</h1>
        </div>
        <a className="glass-btn" href="#/library" aria-label="Close"><Icon name="close" /></a>
      </header>

      <section className="card dark">
        <div className="label">Name</div>
        <input className="field" value={draft.name} placeholder="e.g. Pre-BJJ hips" onChange={(e) => set({ name: e.target.value })} />
        <div className="label spaced">Description</div>
        <input className="field" value={draft.blurb} placeholder="Optional" onChange={(e) => set({ blurb: e.target.value })} />
        <div className="label spaced">Background</div>
        <div className="mood-row">
          {MOODS.map((m) => (
            <button key={m} className={`mood${draft.backdrop === m ? ' on' : ''}`} onClick={() => set({ backdrop: m })} aria-label={m}>
              <Backdrop mood={m} seed={2} shade="none" />
            </button>
          ))}
        </div>
      </section>

      {/* Steps */}
      <section className="card dark">
        <div className="row-between"><span className="label">Moves · {draft.steps.length}</span>
          <span className="label">{draft.transitionSec}s between</span></div>
        <div className="steps">
          {draft.steps.map((st, i) => {
            const m = moves.get(st.moveId);
            const dose = st.dose ?? m?.dose;
            return (
              <div key={`${st.moveId}-${i}`} className="step">
                <div className="step-fig">{m && <Figure id={m.figure ?? m.id} still />}</div>
                <button className="step-body" onClick={() => setEditStep(i)}>
                  <span className="step-name">{m?.name ?? 'Missing move'}</span>
                  <span className="step-dose">{dose ? doseLabel(dose) : ''}{m?.sides === 'each' ? ' / side' : ''}{st.dose ? ' · custom time' : ''}</span>
                </button>
                <div className="step-ctl">
                  <button onClick={() => move(i, -1)} disabled={i === 0} aria-label="Move up">↑</button>
                  <button onClick={() => move(i, 1)} disabled={i === draft.steps.length - 1} aria-label="Move down">↓</button>
                  <button onClick={() => setSteps(draft.steps.filter((_, j) => j !== i))} aria-label="Remove">×</button>
                </div>
              </div>
            );
          })}
        </div>
        <button className="pill-btn ghost wide" onClick={() => setAdding(true)}>Add move</button>
        <label className="field-row">
          <span>Pause between moves (s)</span>
          <input className="num" type="number" inputMode="numeric" value={draft.transitionSec}
            onChange={(e) => set({ transitionSec: Math.max(0, Math.min(30, Math.round(Number(e.target.value) || 0))) })} />
        </label>
      </section>

      {/* Schedule */}
      <section className="card dark">
        <div className="label">When</div>
        <div className="segmented small">
          {([['never', 'Any time'], ['daily', 'Daily'], ['day-types', 'Day type'], ['weekdays', 'Weekdays']] as const).map(([k, l]) => (
            <button key={k} className={days.on === k ? 'on' : ''} onClick={() => setDays(
              k === 'day-types' ? { on: k, types: days.on === 'day-types' ? days.types : ['pull'] }
              : k === 'weekdays' ? { on: k, weekdays: days.on === 'weekdays' ? days.weekdays : [1] }
              : { on: k },
            )}>{l}</button>
          ))}
        </div>
        {days.on === 'day-types' && (
          <div className="chips">
            {DAY_TYPES.map((t) => (
              <button key={t.id} className={`chip${days.types.includes(t.id) ? ' on' : ''}`}
                onClick={() => setDays({ on: 'day-types', types: days.types.includes(t.id) ? days.types.filter((x) => x !== t.id) : [...days.types, t.id] })}>{t.label}</button>
            ))}
          </div>
        )}
        {days.on === 'weekdays' && (
          <div className="chips">
            {WEEK_ORDER.map((w) => (
              <button key={w} className={`chip${days.weekdays.includes(w) ? ' on' : ''}`}
                onClick={() => setDays({ on: 'weekdays', weekdays: days.weekdays.includes(w) ? days.weekdays.filter((x) => x !== w) : [...days.weekdays, w] })}>{WEEKDAYS[w]}</button>
            ))}
          </div>
        )}
        {days.on !== 'never' && (
          <>
            <div className="field-row">
              <span>Relative to</span>
              <select value={draft.time.anchor} onChange={(e) => set({ time: { ...draft.time, anchor: e.target.value as Routine['time']['anchor'] } })}>
                <option value="wake">Wake ({settings.wakeTime})</option>
                <option value="training">Training ({settings.trainingTime})</option>
                <option value="bed">Bedtime ({settings.bedTime})</option>
              </select>
            </div>
            <label className="field-row">
              <span>Minutes {draft.time.offsetMin < 0 ? 'before' : 'after'}</span>
              <span className="offset">
                <button className="chip" onClick={() => set({ time: { ...draft.time, offsetMin: -draft.time.offsetMin } })}>±</button>
                <input className="num" type="number" inputMode="numeric" value={Math.abs(draft.time.offsetMin)}
                  onChange={(e) => {
                    const v = Math.max(0, Math.min(720, Math.round(Number(e.target.value) || 0)));
                    set({ time: { ...draft.time, offsetMin: draft.time.offsetMin < 0 ? -v : v } });
                  }} />
              </span>
            </label>
            <label className="field-row">
              <span>Optional (doesn't count towards today's %)</span>
              <input type="checkbox" className="switch" checked={!!draft.optional} onChange={(e) => set({ optional: e.target.checked || undefined })} />
            </label>
          </>
        )}
      </section>

      <div className="editor-actions">
        <button className="pill-btn lime wide" disabled={!canSave} onClick={save}>Save</button>
        {!isNew && !dupOf && <a className="pill-btn ghost wide" href={`#/library/routine/copy:${draft.id}`}>Duplicate</a>}
        {!isNew && !dupOf && !seeded && <button className="pill-btn ghost wide danger" onClick={remove}>Delete routine</button>}
        {seeded && draft.edited && <button className="text-btn" onClick={reset}>Reset to original</button>}
      </div>

      {adding && (
        <MovePicker moves={moves} onClose={() => setAdding(false)}
          onPick={(mid) => { setSteps([...draft.steps, { moveId: mid }]); setAdding(false); }} />
      )}
      {editStep !== null && draft.steps[editStep] && (
        <StepSheet step={draft.steps[editStep]} move={moves.get(draft.steps[editStep].moveId)}
          onClose={() => setEditStep(null)}
          onSave={(dose) => { const s = [...draft.steps]; s[editStep] = { ...s[editStep], dose }; setSteps(s); setEditStep(null); }} />
      )}
    </div>
  );
}

function MovePicker({ moves, onPick, onClose }: { moves: Map<string, Move>; onPick: (id: string) => void; onClose: () => void }) {
  const [q, setQ] = useState('');
  const [area, setArea] = useState<BodyArea | null>(null);
  const list = [...moves.values()]
    .filter((m) => !q || m.name.toLowerCase().includes(q.toLowerCase()))
    .filter((m) => !area || m.bodyAreas.includes(area))
    .sort((a, b) => a.name.localeCompare(b.name));
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet tall" onClick={(e) => e.stopPropagation()}>
        <div className="row-between"><span className="label">Add a move</span><button className="text-btn" onClick={onClose}>Close</button></div>
        <input className="search" placeholder="Search" value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="chips scroll">
          {BODY_AREAS.map((a) => (
            <button key={a} className={`chip${area === a ? ' on' : ''}`} onClick={() => setArea(area === a ? null : a)}>{nice(a)}</button>
          ))}
        </div>
        <div className="pick-list">
          {list.map((m) => (
            <button key={m.id} className="pick-row" onClick={() => onPick(m.id)}>
              <span className="step-fig"><Figure id={m.figure ?? m.id} still /></span>
              <span className="step-body"><span className="step-name">{m.name}</span>
                <span className="step-dose">{doseLabel(m.dose)}{m.sides === 'each' ? ' / side' : ''}</span></span>
              <Icon name="plus" size={18} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

/** Change how long a move runs in this routine only. */
function StepSheet({ step, move, onSave, onClose }: { step: RoutineStep; move?: Move; onSave: (d?: Dose) => void; onClose: () => void }) {
  const base = move?.dose;
  const [dose, setDose] = useState<Dose | undefined>(step.dose ?? base);
  if (!base || !dose) return null;
  const n = (v: string, min = 1) => Math.max(min, Math.round(Number(v) || 0));
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()}>
        <div className="label">{move?.name} · in this routine</div>
        {(dose.kind === 'hold' || dose.kind === 'flow') && (
          <label className="field-row"><span>Seconds</span>
            <input className="num" type="number" inputMode="numeric" value={dose.seconds} onChange={(e) => setDose({ ...dose, seconds: n(e.target.value, 5) })} /></label>
        )}
        {dose.kind === 'reps' && (
          <label className="field-row"><span>Reps</span>
            <input className="num" type="number" inputMode="numeric" value={dose.reps} onChange={(e) => setDose({ ...dose, reps: n(e.target.value) })} /></label>
        )}
        {dose.kind === 'pnf' && (
          <label className="field-row"><span>Rounds</span>
            <input className="num" type="number" inputMode="numeric" value={dose.rounds} onChange={(e) => setDose({ ...dose, rounds: Math.min(5, n(e.target.value)) })} /></label>
        )}
        <button className="pill-btn lime wide" onClick={() => onSave(JSON.stringify(dose) === JSON.stringify(base) ? undefined : dose)}>Done</button>
        {step.dose && <button className="text-btn" onClick={() => onSave(undefined)}>Use the move's default ({doseLabel(base)})</button>}
      </div>
    </div>
  );
}
