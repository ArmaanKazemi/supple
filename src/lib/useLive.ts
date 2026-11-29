import { useEffect, useState } from 'react';
import { subscribe } from '../db/db';

/** Run an async query and re-run it whenever the database changes. */
export function useLive<T>(query: () => Promise<T>, deps: unknown[] = []): T | undefined {
  const [value, setValue] = useState<T>();
  useEffect(() => {
    let alive = true;
    const run = () => query().then((v) => alive && setValue(v));
    run();
    const unsub = subscribe(run);
    const onVis = () => document.visibilityState === 'visible' && run();
    document.addEventListener('visibilitychange', onVis);
    return () => {
      alive = false;
      unsub();
      document.removeEventListener('visibilitychange', onVis);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  return value;
}
