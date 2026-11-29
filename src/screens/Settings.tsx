import { useRef, useState } from 'react';
import { getRoutines, getSettings, putSettings } from '../db/db';
import { exportBackup, importBackup, parseBackup, summarize, type Backup } from '../lib/backup';
import { scheduleText } from '../lib/labels';
import { useLive } from '../lib/useLive';
import type { DayType, Joint, Settings as S } from '../types';
import { Icon } from '../ui/Icon';

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const ORDER = [1, 2, 3, 4, 5, 6, 0];
const TYPES: { id: DayType; label: string }[] = [
  { id: 'pull', label: 'Pull' }, { id: 'legs', label: 'Legs' }, { id: 'push', label: 'Push' },
  { id: 'rest', label: 'Rest' }, { id: 'vo2', label: 'VO2 max' }, { id: 'bjj', label: 'BJJ' }, { id: 'run', label: 'Run' },
];
const JOINTS: Joint[] = ['knee', 'shoulder', 'hip', 'lower-back', 'neck', 'ankle', 'wrist'];

export function Settings() {
  const s = useLive(getSettings);
  const routines = useLive(getRoutines);
  const [withMedia, setWithMedia] = useState(false);
  const [status, setStatus] = useState('');
  const [pending, setPending] = useState<Backup | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  if (!s) return <div className="screen" />;
  const anchors = { wake: s.wakeTime, bed: s.bedTime, training: s.trainingTime };
  const scheduled = (routines ?? []).filter((r) => r.days.on !== 'never');

  const doExport = async () => {
    setStatus('Preparing…');
    try {
      const r = await exportBackup(withMedia);
      setStatus(r === 'cancelled' ? '' : 'Backup ready. Save it to Files or iCloud Drive.');
    } catch (e) { setStatus(`Export failed: ${(e as Error).message}`); }
  };
  const onFile = async (f?: File) => {
    if (!f) return;
    try { setPending(parseBackup(await f.text())); setStatus(''); }
    catch (e) { setStatus((e as Error).message); }
    if (fileRef.current) fileRef.current.value = '';
  };
  const doImport = async (mode: 'merge' | 'replace') => {
    if (!pending) return;
    await importBackup(pending, mode);
    setPending(null);
    setStatus(mode === 'replace' ? 'Restored from backup.' : 'Backup merged in.');
  };
  const save = (patch: Partial<S>) => putSettings({ ...s, ...patch });

  return (
    <div className="screen">
      <header className="top">
        <div>
          <div className="label">Settings</div>
          <h1 className="title">Your setup</h1>
        </div>
        <a className="glass-btn" href="#/" aria-label="Close"><Icon name="close" /></a>
      </header>

      <section className="card dark">
        <div className="label">Sleep & training</div>
        <div className="field-row"><span>Bedtime</span><input type="time" value={s.bedTime} onChange={(e) => e.target.value && save({ bedTime: e.target.value })} /></div>
        <div className="field-row"><span>Wake</span><input type="time" value={s.wakeTime} onChange={(e) => e.target.value && save({ wakeTime: e.target.value })} /></div>
        <div className="field-row"><span>Usual training time</span><input type="time" value={s.trainingTime} onChange={(e) => e.target.value && save({ trainingTime: e.target.value })} /></div>
      </section>

      <section className="card dark">
        <div className="label">Week template</div>
        {ORDER.map((d) => (
          <div className="field-row" key={d}>
            <span>{DAYS[d]}</span>
            <select value={s.week[d]} onChange={(e) => { const week = [...s.week]; week[d] = e.target.value as DayType; save({ week }); }}>
              {TYPES.map((t) => <option key={t.id} value={t.id}>{t.label}</option>)}
            </select>
          </div>
        ))}
      </section>

      <section className="card dark">
        <div className="label">Sensitive joints</div>
        <p className="muted small">Moves that load these swap to a gentler alternative.</p>
        <div className="chips">
          {JOINTS.map((j) => {
            const on = s.sensitiveJoints.includes(j);
            return (
              <button key={j} className={`chip${on ? ' on' : ''}`}
                onClick={() => save({ sensitiveJoints: on ? s.sensitiveJoints.filter((x) => x !== j) : [...s.sensitiveJoints, j] })}>
                {j.replace('-', ' ')}
              </button>
            );
          })}
        </div>
      </section>

      <section className="card dark">
        <div className="label">Session feedback</div>
        <label className="field-row"><span>Sound at each change</span><input type="checkbox" className="switch" checked={s.sound} onChange={(e) => save({ sound: e.target.checked })} /></label>
        <label className="field-row"><span>Haptics</span><input type="checkbox" className="switch" checked={s.haptics} onChange={(e) => save({ haptics: e.target.checked })} /></label>
        <p className="muted small">On iPhone, web apps can only tap the haptic engine when you press a button (skip, back, pause). Automatic move changes use the chime.</p>
      </section>

      <section className="card dark">
        <div className="label">Reminders</div>
        <p className="muted small">
          iPhone doesn’t let an offline web app schedule its own notifications (that needs a server). Supple shows a banner on
          Today when a session is due. For a nudge when the app is closed, the simplest fix is a repeating reminder in the
          iPhone <b>Reminders</b> app:
        </p>
        <ol className="howto">
          <li>Open Reminders, tap <b>New Reminder</b>, name it e.g. “Evening mobility”.</li>
          <li>Tap <b>ⓘ</b>, turn on <b>Date</b> and <b>Time</b>, set the time below, then <b>Repeat</b> (Daily, or Custom for certain days).</li>
          <li>When it fires, open Supple from your home screen.</li>
        </ol>
        <div className="reminder-list">
          {scheduled.map((r) => (
            <div key={r.id} className="row-between small"><span>{r.name}</span><span className="muted">{scheduleText(r, anchors)}</span></div>
          ))}
        </div>
      </section>

      <section className="card dark">
        <div className="label">Backup</div>
        <p className="muted small">Everything lives on this phone. Export a backup now and then (it’s also how your data will move to Pithos later).</p>
        <label className="field-row"><span>Include photos/videos</span>
          <input type="checkbox" className="switch" checked={withMedia} onChange={(e) => setWithMedia(e.target.checked)} /></label>
        <div className="row-gap backup-btns">
          <button className="pill-btn lime sm" onClick={doExport}>Export data</button>
          <button className="pill-btn ghost sm" onClick={() => fileRef.current?.click()}>Import…</button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onFile(e.target.files?.[0])} />
        {status && <p className="small status-line">{status}</p>}
      </section>

      <p className="label build">Version {__BUILD__}</p>

      {pending && (
        <div className="sheet-backdrop" onClick={() => setPending(null)}>
          <div className="sheet" onClick={(e) => e.stopPropagation()}>
            <div className="label">Import backup · {pending.exportedAt.slice(0, 10)}</div>
            <p className="sheet-text">{summarize(pending)}.</p>
            <button className="pill-btn lime wide" onClick={() => doImport('merge')}>Merge with this phone</button>
            <button className="pill-btn ghost wide danger" onClick={() => confirm('Replace everything on this phone with the backup?') && doImport('replace')}>Replace everything</button>
            <button className="text-btn" onClick={() => setPending(null)}>Cancel</button>
          </div>
        </div>
      )}
    </div>
  );
}
