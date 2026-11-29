import { useState } from 'react';
import { getMoves, getRoutines, getSettings } from '../db/db';
import { useLive } from '../lib/useLive';
import { BODY_AREAS, JOINTS, nice, scheduleText } from '../lib/labels';
import { buildTimeline, doseLabel, totalSeconds } from '../lib/timeline';
import type { BodyArea, Joint, Move } from '../types';
import { Backdrop } from '../ui/Backdrop';
import { Figure } from '../figures/Figure';
import { Icon } from '../ui/Icon';
import { MediaThumb } from '../ui/Media';

type Tab = 'routines' | 'moves';

const loadTab = (): Tab => {
  try { return (localStorage.getItem('libTab') as Tab) || 'routines'; } catch { return 'routines'; }
};

export function Library() {
  const [tab, setTabState] = useState<Tab>(loadTab);
  const setTab = (t: Tab) => { setTabState(t); try { localStorage.setItem('libTab', t); } catch { /* */ } };
  const data = useLive(async () => {
    const [routines, moves, settings] = await Promise.all([getRoutines(), getMoves(), getSettings()]);
    return { routines, moves, settings };
  });

  return (
    <div className="screen">
      <header className="top">
        <div>
          <div className="label">Library</div>
          <h1 className="title">{tab === 'routines' ? 'Routines' : 'Moves'}</h1>
        </div>
        <a className="glass-btn" href={tab === 'routines' ? '#/library/routine/new' : '#/library/move/new'} aria-label="New">
          <Icon name="plus" />
        </a>
      </header>

      <div className="segmented">
        <button className={tab === 'routines' ? 'on' : ''} onClick={() => setTab('routines')}>Routines</button>
        <button className={tab === 'moves' ? 'on' : ''} onClick={() => setTab('moves')}>Moves</button>
      </div>

      {data && tab === 'routines' && <RoutineList {...data} />}
      {data && tab === 'moves' && <MoveList moves={data.moves} />}
    </div>
  );
}

function RoutineList({ routines, moves, settings }: { routines: import('../types').Routine[]; moves: Map<string, Move>; settings: import('../types').Settings }) {
  const anchors = { wake: settings.wakeTime, bed: settings.bedTime, training: settings.trainingTime };
  const order = ['balance', 'warmup', 'pnf', 'evening', 'prebed', 'long', 'custom'];
  const sorted = [...routines].sort((a, b) => order.indexOf(a.kind) - order.indexOf(b.kind) || a.name.localeCompare(b.name));
  return (
    <div className="sessions fade-up">
      {sorted.map((r) => {
        const mins = Math.max(1, Math.round(totalSeconds(buildTimeline(r, moves)) / 60));
        const first = moves.get(r.steps[0]?.moveId ?? '');
        return (
          <a key={r.id} className="session" href={`#/library/routine/${r.id}`}>
            <div className="session-thumb">
              <Backdrop mood={r.backdrop} seed={2} shade="none" />
              {first && <div className="thumb-fig"><Figure id={first.figure ?? first.id} still /></div>}
            </div>
            <div className="session-body">
              <div className="label">{scheduleText(r, anchors)}</div>
              <div className="session-title">{r.name}</div>
              <div className="session-meta">{mins} min · {r.steps.length} moves{r.custom ? ' · yours' : r.edited ? ' · edited' : ''}</div>
            </div>
            <Icon name="arrow" size={18} />
          </a>
        );
      })}
    </div>
  );
}

function MoveList({ moves }: { moves: Map<string, Move> }) {
  const [q, setQ] = useState('');
  const [area, setArea] = useState<BodyArea | null>(null);
  const [joint, setJoint] = useState<Joint | null>(null);
  const list = [...moves.values()]
    .filter((m) => !q || m.name.toLowerCase().includes(q.toLowerCase()))
    .filter((m) => !area || m.bodyAreas.includes(area))
    .filter((m) => !joint || m.joints.includes(joint))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <input className="search" placeholder="Search moves" value={q} onChange={(e) => setQ(e.target.value)} />
      <div className="filter-row">
        <span className="label">Area</span>
        <div className="chips scroll">
          {BODY_AREAS.map((a) => (
            <button key={a} className={`chip${area === a ? ' on' : ''}`} onClick={() => setArea(area === a ? null : a)}>{nice(a)}</button>
          ))}
        </div>
      </div>
      <div className="filter-row">
        <span className="label">Loads</span>
        <div className="chips scroll">
          {JOINTS.map((j) => (
            <button key={j} className={`chip${joint === j ? ' on' : ''}`} onClick={() => setJoint(joint === j ? null : j)}>{nice(j)}</button>
          ))}
        </div>
      </div>
      <div className="label count">{list.length} moves</div>
      <div className="move-grid">
        {list.map((m) => (
          <a key={m.id} className="move-card" href={`#/library/move/${m.id}`}>
            <div className="move-card-fig">
              {m.mediaId ? <MediaThumb id={m.mediaId} /> : <Figure id={m.figure ?? m.id} still />}
            </div>
            <div className="move-card-name">{m.name}</div>
            <div className="move-card-meta">
              {doseLabel(m.dose)}{m.sides === 'each' ? ' / side' : ''}
              {m.joints.length > 0 && <span className="joint-dots">{m.joints.map((j) => nice(j)).join(' · ')}</span>}
            </div>
          </a>
        ))}
      </div>
    </>
  );
}
