import { useEffect, useState } from 'react';
import { Today } from './screens/Today';
import { Player } from './screens/Player';
import { Settings } from './screens/Settings';
import { Placeholder } from './screens/Placeholder';
import { FigureSheet } from './screens/FigureSheet';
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
  else if (path.startsWith('/library')) screen = <Placeholder title="Library" phase={3} mood="sand" />;
  else if (path.startsWith('/tests')) screen = <Placeholder title="Tests" phase={4} mood="sea" />;
  else if (path.startsWith('/trends')) screen = <Placeholder title="Trends" phase={4} mood="dusk" />;
  else screen = <Today />;

  return (
    <>
      <main key={path} className="page">{screen}</main>
      <TabBar path={path} />
    </>
  );
}
