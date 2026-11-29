import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  DayLog, MediaBlob, Move, Routine, SessionLog, Settings, Test, TestResult,
} from '../types';
import { SEED_MOVES as BASE_MOVES } from '../seed/moves';
import { PHASE2_MOVES } from '../seed/moves-phase2';

const SEED_MOVES = [...BASE_MOVES, ...PHASE2_MOVES];
import { DEFAULT_SETTINGS, SEED_ROUTINES, SEED_TESTS } from '../seed/routines';

interface SuppleDB extends DBSchema {
  moves: { key: string; value: Move };
  routines: { key: string; value: Routine };
  settings: { key: string; value: Settings };
  days: { key: string; value: DayLog };
  sessions: { key: string; value: SessionLog; indexes: { byDate: string } };
  tests: { key: string; value: Test };
  testResults: { key: string; value: TestResult; indexes: { byTest: string } };
  media: { key: string; value: MediaBlob };
  meta: { key: string; value: { key: string; value: unknown } };
}

export type StoreName = 'moves' | 'routines' | 'settings' | 'days' | 'sessions' | 'tests' | 'testResults' | 'media';

/** Bump when new seed content ships. Seeds never overwrite your edits. */
const SEED_VERSION = 2;

let dbPromise: Promise<IDBPDatabase<SuppleDB>> | null = null;

export function db() {
  if (!dbPromise) {
    dbPromise = openDB<SuppleDB>('supple', 1, {
      upgrade(d) {
        d.createObjectStore('moves', { keyPath: 'id' });
        d.createObjectStore('routines', { keyPath: 'id' });
        d.createObjectStore('settings', { keyPath: 'id' });
        d.createObjectStore('days', { keyPath: 'date' });
        d.createObjectStore('sessions', { keyPath: 'id' }).createIndex('byDate', 'date');
        d.createObjectStore('tests', { keyPath: 'id' });
        d.createObjectStore('testResults', { keyPath: 'id' }).createIndex('byTest', 'testId');
        d.createObjectStore('media', { keyPath: 'id' });
        d.createObjectStore('meta', { keyPath: 'key' });
      },
    }).then(async (d) => {
      await seed(d);
      return d;
    });
  }
  return dbPromise;
}

async function seed(d: IDBPDatabase<SuppleDB>) {
  const current = (await d.get('meta', 'seedVersion'))?.value as number | undefined;
  if (current && current >= SEED_VERSION) return;
  const tx = d.transaction(['moves', 'routines', 'settings', 'tests', 'meta'], 'readwrite');
  // Add new seed items, and refresh seeded ones you haven't edited yourself.
  const addMissing = async <T extends { id: string }>(store: 'moves' | 'routines' | 'tests', items: T[]) => {
    const s = tx.objectStore(store);
    for (const item of items) {
      const existing = (await s.get(item.id)) as { custom?: boolean; edited?: boolean } | undefined;
      if (!existing || (!existing.custom && !existing.edited)) await s.put(item as never);
    }
  };
  await addMissing('moves', SEED_MOVES);
  await addMissing('routines', SEED_ROUTINES);
  await addMissing('tests', SEED_TESTS);
  if (!(await tx.objectStore('settings').get('settings'))) await tx.objectStore('settings').put(DEFAULT_SETTINGS);
  await tx.objectStore('meta').put({ key: 'seedVersion', value: SEED_VERSION });
  await tx.done;
}

// ---- Change notifications (so screens refresh after writes) -----------------

type Listener = () => void;
const listeners = new Set<Listener>();
export function subscribe(fn: Listener) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
export function notifyChanged() {
  changed();
}
function changed() {
  listeners.forEach((l) => l());
}

// ---- Reads ------------------------------------------------------------------

export async function getSettings(): Promise<Settings> {
  return (await (await db()).get('settings', 'settings')) ?? DEFAULT_SETTINGS;
}
export async function getMoves(): Promise<Map<string, Move>> {
  const all = await (await db()).getAll('moves');
  return new Map(all.map((m) => [m.id, m]));
}
export async function getRoutines(): Promise<Routine[]> {
  return (await db()).getAll('routines');
}
export async function getRoutine(id: string) {
  return (await db()).get('routines', id);
}
export async function getDay(date: string): Promise<DayLog> {
  return (await (await db()).get('days', date)) ?? { date };
}
export async function getSessionsBetween(from: string, to: string): Promise<SessionLog[]> {
  return (await db()).getAllFromIndex('sessions', 'byDate', IDBKeyRange.bound(from, to));
}
export async function getAllSessions(): Promise<SessionLog[]> {
  return (await db()).getAll('sessions');
}

// ---- Writes -----------------------------------------------------------------

export async function putDay(day: DayLog) {
  await (await db()).put('days', day);
  changed();
}
export async function putSettings(s: Settings) {
  await (await db()).put('settings', s);
  changed();
}
export async function addSession(s: SessionLog) {
  await (await db()).put('sessions', s);
  changed();
}

// ---- Library editing ---------------------------------------------------------

/** Save a move. Built-in moves are marked as edited so updates never overwrite them. */
export async function putMove(m: Move) {
  const seeded = SEED_MOVES.some((x) => x.id === m.id);
  await (await db()).put('moves', seeded ? { ...m, edited: true } : { ...m, custom: true });
  changed();
}
export async function putRoutine(r: Routine) {
  const seeded = SEED_ROUTINES.some((x) => x.id === r.id);
  await (await db()).put('routines', seeded ? { ...r, edited: true } : { ...r, custom: true });
  changed();
}
export async function deleteMove(id: string) {
  const d = await db();
  const m = await d.get('moves', id);
  if (m?.mediaId) await d.delete('media', m.mediaId);
  await d.delete('moves', id);
  changed();
}
export async function deleteRoutine(id: string) {
  await (await db()).delete('routines', id);
  changed();
}
export const seedMove = (id: string) => SEED_MOVES.find((m) => m.id === id);
export const seedRoutine = (id: string) => SEED_ROUTINES.find((r) => r.id === id);
/** Put a built-in move or routine back to how the app ships it. */
export async function resetMove(id: string) {
  const m = seedMove(id);
  if (m) { await (await db()).put('moves', m); changed(); }
}
export async function resetRoutine(id: string) {
  const r = seedRoutine(id);
  if (r) { await (await db()).put('routines', r); changed(); }
}

export async function putMedia(blob: Blob): Promise<string> {
  const id = uid();
  await (await db()).put('media', { id, blob, type: blob.type });
  return id;
}
export async function getMedia(id: string) {
  return (await db()).get('media', id);
}
export async function deleteMedia(id: string) {
  await (await db()).delete('media', id);
}

// ---- Tests -----------------------------------------------------------------

export async function getTests(): Promise<Test[]> {
  return (await db()).getAll('tests');
}
export async function putTest(t: Test) {
  await (await db()).put('tests', t);
  changed();
}
export async function deleteTest(id: string) {
  const d = await db();
  const results = await d.getAllFromIndex('testResults', 'byTest', id);
  const tx = d.transaction(['tests', 'testResults'], 'readwrite');
  await Promise.all([tx.objectStore('tests').delete(id), ...results.map((r) => tx.objectStore('testResults').delete(r.id))]);
  await tx.done;
  changed();
}
export async function getResults(testId?: string): Promise<TestResult[]> {
  const d = await db();
  const list = testId ? await d.getAllFromIndex('testResults', 'byTest', testId) : await d.getAll('testResults');
  return list.sort((a, b) => a.date.localeCompare(b.date));
}
export async function putResults(results: TestResult[]) {
  const tx = (await db()).transaction('testResults', 'readwrite');
  await Promise.all(results.map((r) => tx.store.put(r)));
  await tx.done;
  changed();
}
export async function deleteResult(id: string) {
  await (await db()).delete('testResults', id);
  changed();
}

export const uid = () => Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
