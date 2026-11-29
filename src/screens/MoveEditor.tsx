import { useEffect, useRef, useState } from 'react';
import { deleteMedia, deleteMove, getMoves, getRoutines, putMedia, putMove, resetMove, seedMove, uid } from '../db/db';
import { BODY_AREAS, JOINTS, nice } from '../lib/labels';
import type { BodyArea, Dose, Joint, Move } from '../types';
import { Figure } from '../figures/Figure';
import { FIGURES } from '../figures/poses';
import { Icon } from '../ui/Icon';
import { MediaView } from '../ui/Media';

const blank = (): Move => ({
  id: `m-${uid()}`, name: '', cues: [''], dose: { kind: 'hold', seconds: 45 }, sides: 'none',
  bodyAreas: [], joints: [], figure: 'single-leg-open', custom: true,
});

const DOSE_DEFAULTS: Record<Dose['kind'], Dose> = {
  hold: { kind: 'hold', seconds: 45 },
  flow: { kind: 'flow', seconds: 60 },
  reps: { kind: 'reps', reps: 10, secondsPerRep: 2 },
  pnf: { kind: 'pnf', stretch: 15, contract: 5, relax: 20, rounds: 2 },
};

export function MoveEditor({ id }: { id: string }) {
  const [draft, setDraft] = useState<Move | null>(null);
  const [all, setAll] = useState<Map<string, Move>>(new Map());
  const [usedIn, setUsedIn] = useState<string[]>([]);
  const [picker, setPicker] = useState(false);
  const [busy, setBusy] = useState(false);
  const [origMedia, setOrigMedia] = useState<string | undefined>();
  const fileRef = useRef<HTMLInputElement>(null);
  const isNew = id === 'new';

  useEffect(() => {
    (async () => {
      const [moves, routines] = await Promise.all([getMoves(), getRoutines()]);
      setAll(moves);
      const m = isNew ? blank() : moves.get(id);
      setDraft(m ? structuredClone(m) : null);
      setOrigMedia(m?.mediaId);
      if (m) setUsedIn(routines.filter((r) => r.steps.some((s) => s.moveId === m.id)).map((r) => r.name));
    })();
  }, [id, isNew]);

  if (draft === null) {
    return (
      <div className="screen">
        <header className="top"><div><div className="label">Move</div><h1 className="title">Not found</h1></div>
          <a className="glass-btn" href="#/library"><Icon name="close" /></a></header>
      </div>
    );
  }
  const set = (patch: Partial<Move>) => setDraft({ ...draft, ...patch });
  const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  const seeded = !!seedMove(draft.id);
  const canSave = draft.name.trim().length > 0;

  const save = async () => {
    if (!canSave) return;
    const cues = draft.cues.map((c) => c.trim()).filter(Boolean);
    if (origMedia && origMedia !== draft.mediaId) await deleteMedia(origMedia);
    await putMove({ ...draft, name: draft.name.trim(), cues: cues.length ? cues : [''] });
    location.hash = '#/library';
  };
  const remove = async () => {
    const msg = usedIn.length ? `Remove “${draft.name}”? It is used in: ${usedIn.join(', ')}. It will be skipped there.` : `Delete “${draft.name}”?`;
    if (!confirm(msg)) return;
    await deleteMove(draft.id);
    location.hash = '#/library';
  };
  const reset = async () => {
    if (!confirm('Put this move back to the original version?')) return;
    if (draft.mediaId) await deleteMedia(draft.mediaId);
    await resetMove(draft.id);
    location.hash = '#/library';
  };
  const onFile = async (f?: File) => {
    if (!f) return;
    if (f.size > 80 * 1024 * 1024) { alert('That file is over 80 MB. Try a shorter clip.'); return; }
    setBusy(true);
    if (draft.mediaId && draft.mediaId !== origMedia) await deleteMedia(draft.mediaId);
    const mediaId = await putMedia(f);
    setBusy(false);
    set({ mediaId });
  };

  const d = draft.dose;
  const num = (v: string, min = 1) => Math.max(min, Math.round(Number(v) || 0));

  return (
    <div className="screen editor">
      <header className="top">
        <div>
          <div className="label">{isNew ? 'New move' : seeded ? 'Built-in move' : 'Your move'}</div>
          <h1 className="title">{draft.name || 'Untitled'}</h1>
        </div>
        <a className="glass-btn" href="#/library" aria-label="Close"><Icon name="close" /></a>
      </header>

      {/* Picture */}
      <section className="card dark editor-visual">
        <div className="editor-fig">
          {draft.mediaId ? <MediaView id={draft.mediaId} className="editor-media" /> : <Figure id={draft.figure ?? draft.id} />}
        </div>
        <div className="row-gap">
          <button className="pill-btn ghost sm" onClick={() => setPicker(true)}>Diagram</button>
          <button className="pill-btn ghost sm" onClick={() => fileRef.current?.click()} disabled={busy}>
            {busy ? 'Saving…' : draft.mediaId ? 'Replace photo/video' : 'Add photo/video'}
          </button>
          {draft.mediaId && (
            <button className="text-btn" onClick={async () => { if (draft.mediaId !== origMedia) await deleteMedia(draft.mediaId!); set({ mediaId: undefined }); }}>Remove</button>
          )}
        </div>
        <input ref={fileRef} type="file" accept="image/*,video/*" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        {draft.mediaId && <p className="muted small">Your photo or video is shown in sessions instead of the diagram.</p>}
      </section>

      <section className="card dark">
        <div className="label">Name</div>
        <input className="field" value={draft.name} placeholder="e.g. Couch stretch" onChange={(e) => set({ name: e.target.value })} />
        <div className="label spaced">How to do it · one line each</div>
        <textarea className="field" rows={4} value={draft.cues.join('\n')} placeholder={'Set-up\nWhat to feel\nWhat to avoid'}
          onChange={(e) => set({ cues: e.target.value.split('\n').slice(0, 4) })} />
      </section>

      <section className="card dark">
        <div className="label">Timing</div>
        <div className="segmented small">
          {(['hold', 'flow', 'reps', 'pnf'] as const).map((k) => (
            <button key={k} className={d.kind === k ? 'on' : ''} onClick={() => set({ dose: d.kind === k ? d : DOSE_DEFAULTS[k] })}>
              {k === 'pnf' ? 'PNF' : k[0].toUpperCase() + k.slice(1)}
            </button>
          ))}
        </div>
        {(d.kind === 'hold' || d.kind === 'flow') && (
          <NumRow label="Seconds" value={d.seconds} onChange={(v) => set({ dose: { ...d, seconds: num(v, 5) } })} />
        )}
        {d.kind === 'reps' && (
          <>
            <NumRow label="Reps" value={d.reps} onChange={(v) => set({ dose: { ...d, reps: num(v) } })} />
            <NumRow label="Seconds per rep" value={d.secondsPerRep} step={0.5} onChange={(v) => set({ dose: { ...d, secondsPerRep: Math.max(0.5, Number(v) || 1) } })} />
          </>
        )}
        {d.kind === 'pnf' && (
          <>
            <NumRow label="Stretch (s)" value={d.stretch} onChange={(v) => set({ dose: { ...d, stretch: num(v) } })} />
            <NumRow label="Contract (s)" value={d.contract} onChange={(v) => set({ dose: { ...d, contract: num(v) } })} />
            <NumRow label="Relax deeper (s)" value={d.relax} onChange={(v) => set({ dose: { ...d, relax: num(v) } })} />
            <NumRow label="Rounds" value={d.rounds} onChange={(v) => set({ dose: { ...d, rounds: Math.min(5, num(v)) } })} />
            <div className="label spaced">During the contraction</div>
            <input className="field" value={draft.contractCue ?? ''} placeholder="e.g. Press your heel into the strap."
              onChange={(e) => set({ contractCue: e.target.value || undefined })} />
          </>
        )}
        <label className="field-row">
          <span>Each side</span>
          <input type="checkbox" className="switch" checked={draft.sides === 'each'} onChange={(e) => set({ sides: e.target.checked ? 'each' : 'none' })} />
        </label>
      </section>

      <section className="card dark">
        <div className="label">Body area</div>
        <div className="chips">
          {BODY_AREAS.map((a) => (
            <button key={a} className={`chip${draft.bodyAreas.includes(a) ? ' on' : ''}`} onClick={() => set({ bodyAreas: toggle<BodyArea>(draft.bodyAreas, a) })}>{nice(a)}</button>
          ))}
        </div>
        <div className="label spaced">Joints it loads</div>
        <div className="chips">
          {JOINTS.map((j) => (
            <button key={j} className={`chip${draft.joints.includes(j) ? ' on' : ''}`} onClick={() => set({ joints: toggle<Joint>(draft.joints, j) })}>{nice(j)}</button>
          ))}
        </div>
        <div className="label spaced">Gentle alternative</div>
        <select className="field" value={draft.gentleAltId ?? ''} onChange={(e) => set({ gentleAltId: e.target.value || undefined })}>
          <option value="">None</option>
          {[...all.values()].filter((m) => m.id !== draft.id).sort((a, b) => a.name.localeCompare(b.name)).map((m) => (
            <option key={m.id} value={m.id}>{m.name}</option>
          ))}
        </select>
        <p className="muted small">Used on red recovery days, or when this move loads a joint you marked as sensitive.</p>
      </section>

      {usedIn.length > 0 && <p className="muted small center">Used in {usedIn.join(', ')}</p>}

      <div className="editor-actions">
        <button className="pill-btn lime wide" disabled={!canSave} onClick={save}>Save</button>
        {!isNew && !seeded && <button className="pill-btn ghost wide danger" onClick={remove}>Delete move</button>}
        {seeded && draft.edited && <button className="text-btn" onClick={reset}>Reset to original</button>}
      </div>

      {picker && (
        <div className="sheet-backdrop" onClick={() => setPicker(false)}>
          <div className="sheet tall" onClick={(e) => e.stopPropagation()}>
            <div className="row-between"><span className="label">Choose a diagram</span>
              <button className="text-btn" onClick={() => setPicker(false)}>Done</button></div>
            <div className="fig-grid">
              {Object.keys(FIGURES).map((k) => (
                <button key={k} className={`fig-pick${(draft.figure ?? draft.id) === k ? ' on' : ''}`} onClick={() => { set({ figure: k }); setPicker(false); }}>
                  <Figure id={k} still />
                  <span>{nice(k).replace(/-/g, ' ')}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function NumRow({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (v: string) => void; step?: number }) {
  return (
    <label className="field-row">
      <span>{label}</span>
      <input className="num" type="number" inputMode="decimal" step={step} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}
