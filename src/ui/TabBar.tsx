import { Icon } from './Icon';

const TABS = [
  { href: '#/', label: 'Today', icon: 'today' },
  { href: '#/library', label: 'Library', icon: 'library' },
  { href: '#/tests', label: 'Tests', icon: 'tests' },
  { href: '#/trends', label: 'Trends', icon: 'trends' },
];

export function TabBar({ path }: { path: string }) {
  return (
    <nav className="tabbar">
      {TABS.map((t) => {
        const active = t.href === '#/' ? path === '/' : path.startsWith(t.href.slice(1));
        return (
          <a key={t.href} href={t.href} className={`tab${active ? ' active' : ''}`}>
            <Icon name={t.icon} size={20} />
            <span>{t.label}</span>
          </a>
        );
      })}
    </nav>
  );
}
