import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, LayoutDashboard, Network, TriangleAlert, ChartNoAxesCombined, Settings, MapPin, Users, Moon, Sun, Menu as MenuIcon, X, CircleHelp } from 'lucide-react';
import { createSnapshot, advanceSnapshot, displayTime, format, type NetworkNode, type Status } from './data';
import { symbols, useSavedState } from './ui';
import { NetworkMap } from './NetworkMap';
import { Incidents } from './Incidents';
import { DetailsDrawer } from './DetailsDrawer';
import 'maplibre-gl/dist/maplibre-gl.css';
import './styles.css';
import { PagePreview } from './PagePreview';
import { Tour } from './Tour';

const destinations = [
  { label: 'Dashboard', Icon: LayoutDashboard }, { label: 'Network', Icon: Network },
  { label: 'Incidents', Icon: TriangleAlert }, { label: 'Analytics', Icon: ChartNoAxesCombined },
  { label: 'Settings', Icon: Settings },
];
function Navigation({ active, onChange }: { active: string; onChange: (value: string) => void }) {
  return <aside className="rail"><nav aria-label="Primary navigation">{destinations.map(({ label, Icon }) => <button key={label} className={`nav-item ${active === label ? 'active' : ''} ${label === 'Settings' ? 'settings' : ''}`} title={label} aria-current={active === label ? 'page' : undefined} onClick={() => onChange(label)}><span className="nav-icon"><Icon size={21} /></span><span>{label}</span></button>)}</nav><span className="rail-avatar" title="Alex Morgan">AM</span></aside>;
}
function KpiCard({ label, value, note, Icon, kind = '' }: { label: string; value: string; note: string; Icon: typeof Activity; kind?: string }) {
  return <article className={`kpi ${kind}`}><div className="kpi-label">{label}<Icon size={19} /></div><strong>{value}</strong><p>{note}</p></article>;
}
function App() {
  const [selected, setSelected] = useState<NetworkNode | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [nodes, setNodes] = useState(() => createSnapshot(Date.now()));
  useEffect(() => { const timer = setInterval(() => setNodes(previous => advanceSnapshot(previous, Date.now())), 60000); return () => clearInterval(timer); }, []);
  const [range, setRange] = useState('24h');
  const preferred = 'light';
  const [active, setActive] = useState('Dashboard');
  const [menuOpen, setMenuOpen] = useState(false);
  const [headerHidden, setHeaderHidden] = useState(false);
  const header = useRef<HTMLElement>(null);
  const mobileNav = useRef<HTMLDialogElement>(null);
  const [tourDone, setTourDone] = useSavedState<boolean>('city-network-tour-v1', false, (v): v is boolean => typeof v === 'boolean');
  const [tourOpen, setTourOpen] = useState(!tourDone);
  const navigate = (page: string) => { setActive(page); setMenuOpen(false); setTourOpen(false); window.scrollTo({ top: 0, behavior: 'instant' }); };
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
  return <><a href="#main" className="skip-link">Skip to dashboard</a>
    <header ref={header} className={`topbar ${headerHidden && !menuOpen && !tourOpen ? 'is-hidden' : ''}`} onFocus={() => setHeaderHidden(false)}><button className="icon-button mobile-menu-button" aria-label="Open navigation" aria-expanded={menuOpen} onClick={() => setMenuOpen(true)}><MenuIcon size={20} /></button><button className="workspace-name" onClick={() => navigate('Dashboard')} aria-label="City Network home"><span className="header-brand" aria-hidden="true">H</span><span>City Network</span></button><div className="account"><button className="icon-button tour-launch" aria-label="Take a tour" title="Take a tour" onClick={() => { setActive('Dashboard'); setTourOpen(true); }}><CircleHelp size={18} /></button><button className="theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`} title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>{theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}</button><span className="avatar" title="Alex Morgan">AM</span></div></header><Navigation active={active} onChange={navigate} /><div className="shell">
    <main id="main"><div hidden={active !== 'Dashboard'}><div className="page-heading compact-heading"><h1>Network health</h1><p><MapPin size={16} />Brooklyn, New York</p></div>
    <div className="snapshot-line"><span><span className="snapshot-dot" />Updated {displayTime(nodes[0].updated)} · Refreshes every minute</span></div>
    <section className="kpi-grid" aria-label="Network health summary"><KpiCard label="Critical incidents" value={String(nodes.filter(n => n.status === 'critical').length)} note={`Across ${nodes.filter(n => n.status === 'critical').length} network nodes`} kind="critical-kpi" Icon={TriangleAlert} /><KpiCard label="Affected subscribers" value={format(affected)} note={`Across ${nodes.filter(n => n.incident).length} active incidents`} Icon={Users} /><KpiCard label="Network availability" value={`${((1 - affected / subscribers) * 100).toFixed(1)}%`} note="Subscribers with no current service impact" Icon={Activity} /></section>
    <section id="tour-map" className="card map-card" aria-labelledby="map-title"><div className="section-heading"><div><h2 id="map-title">Network overview</h2></div><div className="legend">{(['healthy', 'degraded', 'critical'] as Status[]).map(status => <span key={status}><span className={`legend-symbol ${status}`}>{symbols[status]}</span>{status[0].toUpperCase() + status.slice(1)}<b>{nodes.filter(n => n.status === status).length}</b></span>)}</div></div><NetworkMap liveNodes={nodes} selected={selected} onSelect={selectNode} theme={theme} /></section>
    <Incidents nodes={nodes} selected={selected} onSelect={selectNode} range={range} onRangeChange={setRange} />
    </div>{active !== 'Dashboard' && <PagePreview page={active} />}<footer className="page-footer"><span>City Network Health</span><span>Prototype · Simulated data</span></footer></main>
  </div>{menuOpen && <dialog ref={mobileNav} className="mobile-navigation" aria-label="Navigation" onClick={e => {
    if (e.target !== e.currentTarget) return;
    const bounds = e.currentTarget.getBoundingClientRect();
    if (e.clientX < bounds.left || e.clientX > bounds.right || e.clientY < bounds.top || e.clientY > bounds.bottom) setMenuOpen(false);
  }} onCancel={e => { e.preventDefault(); setMenuOpen(false); }}><div className="drawer-top"><b>City Network</b><button className="icon-button" aria-label="Close navigation" onClick={() => setMenuOpen(false)}><X size={20} /></button></div><nav>{destinations.map(({ label, Icon }) => <button key={label} className={active === label ? 'active' : ''} aria-current={active === label ? 'page' : undefined} onClick={() => { navigate(label); }}><Icon size={20} />{label}</button>)}</nav></dialog>}{tourOpen && <Tour onClose={finishTour} />}{drawerOpen && selected && <DetailsDrawer node={nodes.find(n => n.id === selected.id) || selected} range={range} onRangeChange={setRange} onClose={() => setDrawerOpen(false)} />}</>;
}
createRoot(document.getElementById('root')!).render(<App />);
