import { useState } from 'react';
import { getResults, getTests, putResults, uid } from '../db/db';
import { useLive } from '../lib/useLive';
import { addDays, dateKey, fromKey } from '../lib/date';
import type { Test, TestResult } from '../types';
import { Icon } from '../ui/Icon';
import { SERIES, Spark, shortDay, type LineSeries } from '../ui/Charts';
import { Backdrop } from '../ui/Backdrop';

export const TEST_EVERY_WEEKS = 13;

export function seriesFor(t: Test, results: TestResult[]): LineSeries[] {
  if (t.sided) {
    return [
      { name: 'L', color: SERIES.left, points: results.filter((r) => r.left !== undefined).map((r) => ({ date: r.date, value: r.left! })) },
      { name: 'R', color: SERIES.right, points: results.filter((r) => r.right !== undefined).map((r) => ({ date: r.date, value: r.right! })) },
    ];
  }
  return [{ name: t.name, color: SERIES.single, points: results.filter((r) => r.value !== undefined).map((r) => ({ date: r.date, value: r.value! })) }];
}

export const fmtVal = (v?: number) => (v === undefined ? '–' : Number.isInteger(v) ? String(v) : v.toFixed(1));

/** Change between the last two results; positive = better. */
function change(t: Test, rs: TestResult[]) {
  if (rs.length < 2) return null;
  const [a, b] = rs.slice(-2);
  const val = (r: TestResult) => (t.sided ? ((r.left ?? 0) + (r.right ?? 0)) / ((r.left !== undefined ? 1 : 0) + (r.right !== undefined ? 1 : 0) || 1) : r.value ?? 0);
  const d = val(b) - val(a);
  return { d, better: t.higherIsBetter ? d > 0 : d < 0, same: Math.abs(d) < 0.05 };
}

export function Tests() {
  const data = useLive(async () => {
    const [tests, results] = await Promise.all([getTests(), getResults()]);
    return { tests: tests.sort((a, b) => a.name.localeCompare(b.name)), results };
  });
  const [logging, setLogging] = useState(false);
  if (!data) return <div className="screen" />;
  const { tests, results } = data;

  const last = results.length ? results[results.length - 1].date : null;
  const next = last ? dateKey(addDays(fromKey(last), TEST_EVERY_WEEKS * 7)) : null;
  const today = dateKey();
  const due = !next || next <= today;

  return (
    <div className="screen">
      <header className="top">
        <div>
          <div className="label">Every {TEST_EVERY_WEEKS} weeks</div>
          <h1 className="title">Tests</h1>
        </div>
        <a className="glass-btn" href="#/tests/new" aria-label="New test"><Icon name="plus" /></a>
      </header>

      <section className="hero card-photo short fade-up test-hero">
        <Backdrop mood="sea" seed={4} />
        <div className="hero-copy">
          <div className="label light">{last ? `Last tested ${shortDay(last)}` : 'No tests logged yet'}</div>
          <p className="display sm">{due ? 'Test week is due' : `Next test week ${shortDay(next!)}`}</p>
          <button className="pill-btn lime" onClick={() => setLogging(true)}>Log test week</button>
        </div>
      </section>

      <div className="sessions fade-up" style={{ animationDelay: '60ms' }}>
        {tests.map((t) => {
          const rs = results.filter((r) => r.testId === t.id);
          const latest = rs[rs.length - 1];
          const c = change(t, rs);
          return (
            <a key={t.id} className="test-card" href={`#/tests/${t.id}`}>
              <div className="test-main">
                <div className="session-title">{t.name}</div>
                <div className="test-value">
                  {latest ? (t.sided ? (
                    <>
                      <span><i style={{ background: SERIES.left }} />L <b>{fmtVal(latest.left)}</b></span>
                      <span><i style={{ background: SERIES.right }} />R <b>{fmtVal(latest.right)}</b></span>
                    </>
                  ) : <b>{fmtVal(latest.value)}</b>) : <span className="muted">No results</span>}
                  {latest && <span className="unit">{t.unit}</span>}
                </div>
                {c && (
                  <div className={`delta ${c.same ? 'same' : c.better ? 'up' : 'down'}`}>
                    {c.same ? '→ No change' : `${c.better ? '▲ Better' : '▼ Worse'} · ${c.d > 0 ? '+' : ''}${fmtVal(Math.round(c.d * 10) / 10)} ${t.unit}`}
                  </div>
                )}
              </div>
              <Spark series={seriesFor(t, rs)} />
            </a>
          );
        })}
      </div>

      {logging && <LogWeek tests={tests} onClose={() => setLogging(false)} />}
    </div>
  );
}

function LogWeek({ tests, onClose }: { tests: Test[]; onClose: () => void }) {
  const [date, setDate] = useState(dateKey());
  const [vals, setVals] = useState<Record<string, string>>({});
  const v = (k: string) => vals[k] ?? '';
  const set = (k: string, s: string) => setVals({ ...vals, [k]: s });
  const parse = (s: string) => (s.trim() === '' || Number.isNaN(Number(s)) ? undefined : Number(s));

  const save = async () => {
    const out: TestResult[] = [];
    for (const t of tests) {
      if (t.sided) {
        const left = parse(v(`${t.id}:L`)), right = parse(v(`${t.id}:R`));
        if (left !== undefined || right !== undefined) out.push({ id: uid(), testId: t.id, date, left, right });
      } else {
        const value = parse(v(t.id));
        if (value !== undefined) out.push({ id: uid(), testId: t.id, date, value });
      }
    }
    if (out.length) await putResults(out);
    onClose();
  };

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet tall" onClick={(e) => e.stopPropagation()}>
        <div className="row-between"><span className="label">Log test week</span><button className="text-btn" onClick={onClose}>Cancel</button></div>
        <div className="pick-list">
          <label className="field-row"><span>Date</span><input type="date" className="date-in" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></label>
          {tests.map((t) => (
            <div key={t.id} className="log-row">
              <div className="log-name">{t.name}<span className="muted small"> · {t.unit}</span></div>
              <div className="log-inputs">
                {t.sided ? (
                  <>
                    <input className="num" type="number" inputMode="decimal" placeholder="L" value={v(`${t.id}:L`)} onChange={(e) => set(`${t.id}:L`, e.target.value)} />
                    <input className="num" type="number" inputMode="decimal" placeholder="R" value={v(`${t.id}:R`)} onChange={(e) => set(`${t.id}:R`, e.target.value)} />
                  </>
                ) : (
                  <input className="num" type="number" inputMode="decimal" placeholder={t.unit} value={v(t.id)} onChange={(e) => set(t.id, e.target.value)} />
                )}
              </div>
            </div>
          ))}
        </div>
        <button className="pill-btn lime wide" onClick={save}>Save results</button>
      </div>
    </div>
  );
}
