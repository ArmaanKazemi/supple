// Export / import of everything Supple stores, as one JSON file.
//
// Format (schemaVersion 1) — kept stable so Pithos can read it later:
// {
//   app: "supple", schemaVersion: 1, exportedAt: ISO string, appVersion,
//   data: { settings, moves, routines, days, sessions, tests, testResults },
//   media?: [{ id, type, base64 }]   // only when photos/videos are included
// }
// Dates are local YYYY-MM-DD strings; durations are seconds.

import { db, notifyChanged } from '../db/db';

const STORES = ['settings', 'moves', 'routines', 'days', 'sessions', 'tests', 'testResults'] as const;
type Store = (typeof STORES)[number];

export interface Backup {
  app: 'supple';
  schemaVersion: 1;
  exportedAt: string;
  appVersion: string;
  data: Record<Store, unknown[]>;
  media?: { id: string; type: string; base64: string }[];
}

const toBase64 = (b: Blob) => new Promise<string>((res, rej) => {
  const r = new FileReader();
  r.onload = () => res(String(r.result).split(',')[1] ?? '');
  r.onerror = () => rej(r.error);
  r.readAsDataURL(b);
});
const fromBase64 = (s: string, type: string) => {
  const bin = atob(s);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new Blob([bytes], { type });
};

export async function buildBackup(includeMedia: boolean): Promise<Backup> {
  const d = await db();
  const data = {} as Record<Store, unknown[]>;
  for (const s of STORES) data[s] = await d.getAll(s);
  const backup: Backup = {
    app: 'supple', schemaVersion: 1, exportedAt: new Date().toISOString(),
    appVersion: __BUILD__.split(' ')[0], data,
  };
  if (includeMedia) {
    const media = await d.getAll('media');
    backup.media = await Promise.all(media.map(async (m) => ({ id: m.id, type: m.type, base64: await toBase64(m.blob) })));
  }
  return backup;
}

/** Share sheet on iPhone (Save to Files, AirDrop…); download elsewhere. */
export async function exportBackup(includeMedia: boolean) {
  const b = await buildBackup(includeMedia);
  const name = `supple-${b.exportedAt.slice(0, 10)}.json`;
  const file = new File([JSON.stringify(b, null, 1)], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Supple backup' });
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return 'cancelled';
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return 'downloaded';
}

export function parseBackup(text: string): Backup {
  let j: Backup;
  try { j = JSON.parse(text); } catch { throw new Error('That file isn’t valid JSON.'); }
  if (j?.app !== 'supple' || !j.data) throw new Error('That file isn’t a Supple backup.');
  if (j.schemaVersion !== 1) throw new Error(`Unsupported backup version (${j.schemaVersion}).`);
  return j;
}

export function summarize(b: Backup) {
  const n = (s: Store) => (b.data[s] ?? []).length;
  return `${n('sessions')} sessions, ${n('testResults')} test results, ${n('routines')} routines, ${n('moves')} moves${b.media?.length ? `, ${b.media.length} photos/videos` : ''}`;
}

/** 'merge' adds and overwrites by id; 'replace' clears first. */
export async function importBackup(b: Backup, mode: 'merge' | 'replace') {
  const d = await db();
  const stores = [...STORES, 'media'] as const;
  const tx = d.transaction(stores, 'readwrite');
  if (mode === 'replace') for (const s of stores) await tx.objectStore(s).clear();
  for (const s of STORES) for (const item of b.data[s] ?? []) await tx.objectStore(s).put(item as never);
  for (const m of b.media ?? []) await tx.objectStore('media').put({ id: m.id, type: m.type, blob: fromBase64(m.base64, m.type) });
  await tx.done;
  notifyChanged();
}
