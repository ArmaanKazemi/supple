import { getSettings, putSettings } from '../db/db';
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
  if (!s) return <div className="screen" />;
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
        <p className="muted small">Moves that load these get a gentler alternative (active from phase 2).</p>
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
      </section>

      <p className="label build">Version {__BUILD__}</p>
    </div>
  );
}
