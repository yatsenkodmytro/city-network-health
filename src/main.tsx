import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Activity, LayoutDashboard, Network, TriangleAlert, ChartNoAxesCombined, Settings, MapPin, Clock, Users, Moon, Sun } from 'lucide-react';
import { nodes, format, snapshot, type NetworkNode, type Status } from './data';
import { Menu, symbols, useSavedState } from './ui';
import { rangeLabel } from './charts';
import { NetworkMap } from './NetworkMap';
import { Incidents } from './Incidents';
import { DetailsDrawer } from './DetailsDrawer';
import 'maplibre-gl/dist/maplibre-gl.css';
import './styles.css';

const destinations = [
  { label: 'Overview', Icon: LayoutDashboard }, { label: 'Network', Icon: Network },
  { label: 'Incidents', Icon: TriangleAlert }, { label: 'Analytics', Icon: ChartNoAxesCombined },
  { label: 'Settings', Icon: Settings },
];
function Navigation() {
  const [active, setActive] = useState('Overview');
  return <aside className="rail"><a className="brand" href="#main" aria-label="City Network overview"><Network size={25} /></a><nav aria-label="Primary navigation preview">{destinations.map(({ label, Icon }) => <button key={label} className={`nav-item ${active === label ? 'active' : ''} ${label === 'Settings' ? 'settings' : ''}`} title={label} aria-pressed={active === label} onClick={() => setActive(label)}><span className="nav-icon"><Icon size={21} /></span><span>{label}</span></button>)}</nav><span className="rail-avatar" title="Alex Morgan">AM</span></aside>;
}
function KpiCard({ label, value, note, Icon, kind = '' }: { label: string; value: string; note: string; Icon: typeof Activity; kind?: string }) {
  return <article className={`kpi ${kind}`}><div className="kpi-label">{label}<Icon size={19} /></div><strong>{value}</strong><p>{note}</p></article>;
}
function App() {
  const [selected, setSelected] = useState<NetworkNode | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [range, setRange] = useState('24h');
  const [area, setArea] = useState('all');
  const preferred = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  const [theme, setTheme] = useSavedState<'light' | 'dark'>('city-network-theme', preferred, (v): v is 'light' | 'dark' => v === 'light' || v === 'dark');
  useEffect(() => { document.documentElement.dataset.theme = theme; document.documentElement.style.colorScheme = theme; }, [theme]);
  const selectNode = (node: NetworkNode) => { setSelected({ ...node }); setDrawerOpen(true); };
  const affected = nodes.reduce((sum, n) => sum + n.affected, 0);
  const subscribers = nodes.reduce((sum, n) => sum + n.subscribers, 0);
  return <><a href="#main" className="skip-link">Skip to dashboard</a><Navigation /><div className="shell">
    <header className="topbar"><div className="workspace-name"><span className="mobile-brand"><Network size={21} /></span>City Network<span className="workspace-separator">/</span><span className="workspace-sub">Operations workspace</span></div><div className="account"><span className="demo-tag">Demo</span><button className="theme-toggle" onClick={() => setTheme(theme === 'light' ? 'dark' : 'light')} aria-label={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`} title={`Switch to ${theme === 'light' ? 'dark' : 'light'} theme`}>{theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}</button><span className="avatar" title="Alex Morgan">AM</span></div></header>
    <main id="main"><div className="page-heading"><div><div className="eyebrow">OVERVIEW</div><h1>Network health</h1><p><MapPin size={16} />Brooklyn, New York</p></div><div className="header-controls"><Menu title="Map area" label={area === 'all' ? 'All Brooklyn' : 'North Brooklyn'} icon={<MapPin size={16} />} options={[{ value: 'all', label: 'All Brooklyn' }, { value: 'north', label: 'North Brooklyn' }]} selected={[area]} onChange={setArea} /><Menu title="Performance history range" label={rangeLabel(range)} icon={<Clock size={16} />} options={[{ value: '1h', label: 'Last hour' }, { value: '24h', label: 'Last 24 hours' }, { value: '7d', label: 'Last 7 days' }]} selected={[range]} onChange={setRange} align="right" /></div></div>
    <div className="snapshot-line"><span><span className="snapshot-dot" />Snapshot · {snapshot}</span><span>History range applies to charts · KPIs are citywide</span></div>
    <section className="kpi-grid" aria-label="Network health summary"><KpiCard label="Critical incidents" value={String(nodes.filter(n => n.status === 'critical').length)} note="Across 2 network nodes" kind="critical-kpi" Icon={TriangleAlert} /><KpiCard label="Affected subscribers" value={format(affected)} note="Across 4 active incidents" Icon={Users} /><KpiCard label="Network availability" value={`${((1 - affected / subscribers) * 100).toFixed(1)}%`} note="Subscribers with no current service impact" Icon={Activity} /></section>
    <section className="card map-card" aria-labelledby="map-title"><div className="section-heading"><div><h2 id="map-title">Network overview</h2><p>Your network, in context.</p></div><div className="legend">{(['healthy', 'degraded', 'critical'] as Status[]).map(status => <span key={status}><span className={`legend-symbol ${status}`}>{symbols[status]}</span>{status[0].toUpperCase() + status.slice(1)}<b>{nodes.filter(n => n.status === status).length}</b></span>)}</div></div><NetworkMap selected={selected} onSelect={selectNode} area={area} theme={theme} /></section>
    <Incidents selected={selected} onSelect={selectNode} range={range} />
    <footer className="page-footer"><span>City Network Health</span><span>Brooklyn operations</span></footer></main>
  </div>{drawerOpen && selected && <DetailsDrawer node={selected} range={range} onClose={() => setDrawerOpen(false)} />}</>;
}
createRoot(document.getElementById('root')!).render(<App />);
