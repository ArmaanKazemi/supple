import { useEffect, useState } from 'react';
import { Today } from './screens/Today';
import { Player } from './screens/Player';
import { Settings } from './screens/Settings';
import { Placeholder } from './screens/Placeholder';
import { FigureSheet } from './screens/FigureSheet';
import { Library } from './screens/Library';
import { MoveEditor } from './screens/MoveEditor';
import { RoutineEditor } from './screens/RoutineEditor';
import { TabBar } from './ui/TabBar';

const getPath = () => location.hash.replace(/^#/, '') || '/';

export function App() {
  const [path, setPath] = useState(getPath);
  useEffect(() => {
    const on = () => { setPath(getPath()); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  }, []);

  const play = path.match(/^\/play\/(.+)$/);
  if (play) return <Player key={play[1]} routineId={decodeURIComponent(play[1])} />;

  if (path === '/figures') return <FigureSheet />;

  let screen;
  if (path.startsWith('/settings')) screen = <Settings />;
  else if (path.startsWith('/library/move/')) screen = <MoveEditor id={decodeURIComponent(path.slice(14))} />;
  else if (path.startsWith('/library/routine/')) screen = <RoutineEditor id={decodeURIComponent(path.slice(17))} />;
  else if (path.startsWith('/library')) screen = <Library />;
  else if (path.startsWith('/tests')) screen = <Placeholder title="Tests" phase={4} mood="sea" />;
  else if (path.startsWith('/trends')) screen = <Placeholder title="Trends" phase={4} mood="dusk" />;
  else screen = <Today />;

  return (
    <>
      <main key={path} className="page">{screen}</main>
      {!/^\/library\/(move|routine)\//.test(path) && <TabBar path={path} />}
    </>
  );
}
