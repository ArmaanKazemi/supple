import { useEffect, useState } from 'react';
import { deleteResult, deleteTest, getResults, getTests, putResults, putTest, uid } from '../db/db';
import { useLive } from '../lib/useLive';
import { dateKey } from '../lib/date';
import type { Test } from '../types';
import { Icon } from '../ui/Icon';
import { LineChart, shortDay } from '../ui/Charts';
import { fmtVal, seriesFor } from './Tests';

const blank = (): Test => ({ id: `t-${uid()}`, name: '', unit: 'cm', sided: false, higherIsBetter: true, instructions: '' });

export function TestDetail({ id }: { id: string }) {
  const isNew = id === 'new';
  const data = useLive(async () => {
    const [tests, results] = await Promise.all([getTests(), isNew ? Promise.resolve([]) : getResults(id)]);
    return { test: isNew ? undefined : tests.find((t) => t.id === id), results };
  }, [id]);
  const [edit, setEdit] = useState<Test | null>(null);
  useEffect(() => { if (isNew) setEdit(blank()); }, [isNew]);

  // single-result entry
  const [date, setDate] = useState(dateKey());
  const [a, setA] = useState('');
  const [b, setB] = useState('');

  if (!data) return <div className="screen" />;
  const test = data.test;
  if (!test && !isNew) {
    return <div className="screen"><header className="top"><div><h1 className="title">Not found</h1></div><a className="glass-btn" href="#/tests"><Icon name="close" /></a></header></div>;
  }

  const parse = (s: string) => (s.trim() === '' || Number.isNaN(Number(s)) ? undefined : Number(s));
  const addResult = async () => {
    if (!test) return;
    const r = test.sided ? { left: parse(a), right: parse(b) } : { value: parse(a) };
    if (Object.values(r).every((v) => v === undefined)) return;
    await putResults([{ id: uid(), testId: test.id, date, ...r }]);
    setA(''); setB('');
  };
  const saveTest = async () => {
    if (!edit || !edit.name.trim()) return;
    await putTest({ ...edit, name: edit.name.trim(), unit: edit.unit.trim() || 'cm' });
    if (isNew) location.hash = `#/tests/${edit.id}`;
    setEdit(null);
  };
  const removeTest = async () => {
    if (!test || !confirm(`Delete “${test.name}” and all its results?`)) return;
    await deleteTest(test.id);
    location.hash = '#/tests';
  };

  const rs = data.results;
  const t = edit ?? test!;

  return (
    <div className="screen editor">
      <header className="top">
        <div>
          <div className="label">{isNew ? 'New test' : `${rs.length} result${rs.length === 1 ? '' : 's'} · ${t.unit}`}</div>
          <h1 className="title">{t.name || 'Untitled'}</h1>
        </div>
        <a className="glass-btn" href="#/tests" aria-label="Close"><Icon name="close" /></a>
      </header>

      {test && !edit && (
        <>
          <section className="card dark">
            <LineChart series={seriesFor(test, rs)} unit={test.unit} />
            {test.instructions && <p className="muted small test-howto">{test.instructions}</p>}
          </section>

          <section className="card dark">
            <div className="label">Log a result</div>
            <label className="field-row"><span>Date</span><input type="date" className="date-in" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} /></label>
            {test.sided ? (
              <>
                <label className="field-row"><span>Left ({test.unit})</span><input className="num" type="number" inputMode="decimal" value={a} onChange={(e) => setA(e.target.value)} /></label>
                <label className="field-row"><span>Right ({test.unit})</span><input className="num" type="number" inputMode="decimal" value={b} onChange={(e) => setB(e.target.value)} /></label>
              </>
            ) : (
              <label className="field-row"><span>Result ({test.unit})</span><input className="num" type="number" inputMode="decimal" value={a} onChange={(e) => setA(e.target.value)} /></label>
            )}
            <button className="pill-btn lime wide" onClick={addResult}>Add result</button>
          </section>

          {rs.length > 0 && (
            <section className="card dark">
              <div className="label">History</div>
              <table className="results">
                <thead><tr><th>Date</th>{test.sided ? <><th>L</th><th>R</th></> : <th>{test.unit}</th>}<th /></tr></thead>
                <tbody>
                  {[...rs].reverse().map((r) => (
                    <tr key={r.id}>
                      <td>{shortDay(r.date)} {r.date.slice(0, 4)}</td>
                      {test.sided ? <><td>{fmtVal(r.left)}</td><td>{fmtVal(r.right)}</td></> : <td>{fmtVal(r.value)}</td>}
                      <td><button className="text-btn" aria-label="Delete result" onClick={() => confirm('Delete this result?') && deleteResult(r.id)}>×</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
          )}

          <div className="editor-actions">
            <button className="pill-btn ghost wide" onClick={() => setEdit(structuredClone(test))}>Edit test</button>
            <button className="pill-btn ghost wide danger" onClick={removeTest}>Delete test</button>
          </div>
        </>
      )}

      {edit && (
        <>
          <section className="card dark">
            <div className="label">Name</div>
            <input className="field" value={edit.name} placeholder="e.g. Pancake reach" onChange={(e) => setEdit({ ...edit, name: e.target.value })} />
            <div className="label spaced">Unit</div>
            <input className="field" value={edit.unit} placeholder="cm, s, °" onChange={(e) => setEdit({ ...edit, unit: e.target.value })} />
            <div className="label spaced">How to test</div>
            <textarea className="field" rows={3} value={edit.instructions} onChange={(e) => setEdit({ ...edit, instructions: e.target.value })} />
            <label className="field-row"><span>Measure each side</span>
              <input type="checkbox" className="switch" checked={edit.sided} onChange={(e) => setEdit({ ...edit, sided: e.target.checked })} /></label>
            <label className="field-row"><span>Higher is better</span>
              <input type="checkbox" className="switch" checked={edit.higherIsBetter} onChange={(e) => setEdit({ ...edit, higherIsBetter: e.target.checked })} /></label>
          </section>
          <div className="editor-actions">
            <button className="pill-btn lime wide" disabled={!edit.name.trim()} onClick={saveTest}>Save test</button>
            {!isNew && <button className="text-btn" onClick={() => setEdit(null)}>Cancel</button>}
          </div>
        </>
      )}
    </div>
  );
}
