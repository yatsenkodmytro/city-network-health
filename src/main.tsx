import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, LayoutDashboard, Network, TriangleAlert, ChartNoAxesCombined, Settings, MapPin, Clock, Users, Moon, Sun, Menu as MenuIcon, X, CircleHelp } from 'lucide-react';
import { nodes, format, snapshot, type NetworkNode, type Status } from './data';
import { Menu, symbols, useSavedState } from './ui';
import { rangeLabel } from './charts';
import { NetworkMap } from './NetworkMap';
import { Incidents } from './Incidents';
import { DetailsDrawer } from './DetailsDrawer';
import 'maplibre-gl/dist/maplibre-gl.css';
import './styles.css';
import { Tour } from './Tour';

const destinations = [
  { label: 'Overview', Icon: LayoutDashboard }, { label: 'Network', Icon: Network },
  { label: 'Incidents', Icon: TriangleAlert }, { label: 'Analytics', Icon: ChartNoAxesCombined },
  { label: 'Settings', Icon: Settings },
];
function Navigation({ active, onChange }: { active: string; onChange: (value: string) => void }) {
  return <aside className="rail"><a className="brand" href="#main" aria-label="City Network overview"><Network size={25} /></a><nav aria-label="Primary navigation preview">{destinations.map(({ label, Icon }) => <button key={label} className={`nav-item ${active === label ? 'active' : ''} ${label === 'Settings' ? 'settings' : ''}`} title={label} aria-pressed={active === label} onClick={() => onChange(label)}><span className="nav-icon"><Icon size={21} /></span><span>{label}</span></button>)}</nav><span className="rail-avatar" title="Alex Morgan">AM</span></aside>;
}
function KpiCard({ label, value, note, Icon, kind = '' }: { label: string; value: string; note: string; Icon: typeof Activity; kind?: string }) {
  return <article className={`kpi ${kind}`}><div className="kpi-label">{label}<Icon size={19} /></div><strong>{value}</strong><p>{note}</p></article>;
}
function App() {
  const [selected, setSelected] = useState<NetworkNode | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [range, setRange] = useState('24h');
  const [area, setArea] = useState('all');
  const preferred = 'light';
  const [active, setActive] = useState('Overview');
  const [menuOpen, setMenuOpen] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const header = useRef<HTMLElement>(null);
  const mobileNav = useRef<HTMLDialogElement>(null);
  const [tourDone, setTourDone] = useSavedState<boolean>('city-network-tour-v1', false, (v): v is boolean => typeof v === 'boolean');
  const [tourOpen, setTourOpen] = useState(!tourDone);
  const finishTour = () => { setTourDone(true); setTourOpen(false); };
  useEffect(() => {
    let anchor = window.scrollY;
    const onScroll = () => { const y = Math.max(0, window.scrollY); const delta = y - anchor;
      if (y < 64 || menuOpen || tourOpen || header.current?.contains(document.activeElement)) { setHeaderHidden(false); anchor = y; return; }
      if (delta > 24) { setHeaderHidden(true); anchor = y; } else if (delta < -8) { setHeaderHidden(false); anchor = y; }
    }; window.addEventListener('scroll', onScroll, { passive: true }); return () => window.removeEventListener('scroll', onScroll);
  }, [menuOpen, tourOpen]);
  useEffect(() => {
    if (!menuOpen) return; const previous = document.activeElement as HTMLElement;
    mobileNav.current?.showModal(); document.body.style.overflow = 'hidden';
    return () => { mobileNav.current?.close(); document.body.style.overflow = ''; previous?.focus(); };
  }, [menuOpen]);
  const [theme, setTheme] = useSavedState<'light' | 'dark'>('city-network-theme', preferred, (v): v is 'light' | 'dark' => v === 'light' || v === 'dark');
  useEffect(() => { document.documentElement.dataset.theme = theme; document.documentElement.style.colorScheme = theme; }, [theme]);
  const selectNode = (node: NetworkNode) => { setSelected({ ...node }); setDrawerOpen(true); };
  const affected = nodes.reduce((sum, n) => sum + n.affected, 0);
  const subscribers = nodes.reduce((sum, n) => sum + n.subscribers, 0);
  return <><a href="#main" className="skip-link">Skip to dashboard</a><Navigation active={active} onChange={setActive} /><div className="shell">
    <header ref={header} className={`topbar ${headerHidden && !menuOpen && !tourOpen ? 'is-hidden' : ''}`} onFocus={() => setHeaderHidden(false)}><button className="icon-button mobile-menu-button" aria-label="Open navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><MenuIcon size={20} /></button><div className="workspace-name">City Network<span className="workspace-separator">/</span><span className="workspace-sub">Operations workspace</span></div><div className="account"><span className="demo-tag">Demo</span><button className="icon-button tour-launch" aria-label="Take a tour" title="Take a tour" onClick={() => setTourOpen(true)}><CircleHelp size={18} /></button><button className="theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`} title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>{theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}</button><span className="avatar" title="Alex Morgan">AM</span></div></header>
    <main id="main"><div className="page-heading"><div><div className="eyebrow">OVERVIEW</div><h1>Network health</h1><p><MapPin size={16} />Brooklyn, New York</p></div><div className="header-controls"><Menu title="Map area" label={area === 'all' ? 'All Brooklyn' : 'North Brooklyn'} icon={<MapPin size={16} />} options={[{ value: 'all', label: 'All Brooklyn' }, { value: 'north', label: 'North Brooklyn' }]} selected={[area]} onChange={setArea} /><Menu title="Performance history range" label={rangeLabel(range)} icon={<Clock size={16} />} options={[{ value: '1h', label: 'Last hour' }, { value: '24h', label: 'Last 24 hours' }, { value: '7d', label: 'Last 7 days' }]} selected={[range]} onChange={setRange} align="right" /></div></div>
    <div className="snapshot-line"><span><span className="snapshot-dot" />Snapshot · {snapshot}</span><span>History range applies to charts · KPIs are citywide</span></div>
    <section className="kpi-grid" aria-label="Network health summary"><KpiCard label="Critical incidents" value={String(nodes.filter(n => n.status === 'critical').length)} note={`Across ${nodes.filter(n => n.status === 'critical').length} network nodes`} kind="critical-kpi" Icon={TriangleAlert} /><KpiCard label="Affected subscribers" value={format(affected)} note={`Across ${nodes.filter(n => n.incident).length} active incidents`} Icon={Users} /><KpiCard label="Network availability" value={`${((1 - affected / subscribers) * 100).toFixed(1)}%`} note="Subscribers with no current service impact" Icon={Activity} /></section>
    <div className="attention-summary"><TriangleAlert size={20} /><div><b>Needs attention · BK-042</b><p>Largest current impact: 1,680 subscribers · 8.4% packet loss · backup uplink at 94% utilization.</p></div><button className="text-button" onClick={() => selectNode(nodes[0])}>Inspect node →</button></div><section id="tour-map" className="card map-card" aria-labelledby="map-title"><div className="section-heading"><div><h2 id="map-title">Network overview</h2><p>Your network, in context.</p></div><div className="legend">{(['healthy', 'degraded', 'critical'] as Status[]).map(status => <span key={status}><span className={`legend-symbol ${status}`}>{symbols[status]}</span>{status[0].toUpperCase() + status.slice(1)}<b>{nodes.filter(n => n.status === status).length}</b></span>)}</div></div><NetworkMap selected={selected} onSelect={selectNode} area={area} theme={theme} /></section>
    <Incidents selected={selected} onSelect={selectNode} range={range} />
    <footer className="page-footer"><span>City Network Health</span><span>Brooklyn operations</span></footer></main>
  </div>{menuOpen && <dialog ref={mobileNav} className="mobile-navigation" aria-label="Navigation" onCancel={e => { e.preventDefault(); setMenuOpen(false); }}><div className="drawer-top"><b>City Network</b><button className="icon-button" aria-label="Close navigation" onClick={() => setMenuOpen(false)}><X size={20} /></button></div><nav>{destinations.map(({ label, Icon }) => <button key={label} className={active === label ? 'active' : ''} aria-pressed={active === label} onClick={() => { setActive(label); setMenuOpen(false); }}><Icon size={20} />{label}</button>)}</nav></dialog>}{tourOpen && <Tour onClose={finishTour} />}{drawerOpen && selected && <DetailsDrawer node={selected} range={range} onClose={() => setDrawerOpen(false)} />}</>;
}
createRoot(document.getElementById('root')!).render(<App />);
