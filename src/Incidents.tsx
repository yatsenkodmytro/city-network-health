import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Columns3, MapPin, Network, Search, SlidersHorizontal, X } from 'lucide-react';
import { format, type NetworkNode } from './data';
import { Menu, StatusBadge, useSavedState } from './ui';
import { Sparkline, HistoryRange } from './charts';
import { columns, defaultColumns, diagnostics, matches, normalize, sortNodes, type Column, type Sort } from './incident-model';

function Highlight({ text, query }: { text: string; query: string }) {
  const flags = Array(text.length).fill(false);
  const index: number[] = [];
  [...text].forEach((char, i) => { for (let j = 0; j < normalize(char).length; j++) index.push(i); });
  const normalized = normalize(text);
  query.trim().split(/\s+/).map(normalize).filter(Boolean).forEach(term => {
    let start = normalized.indexOf(term);
    while (start >= 0) { for (let i = index[start]; i <= index[start + term.length - 1]; i++) flags[i] = true; start = normalized.indexOf(term, start + term.length); }
  });
  const chunks: { text: string; hit: boolean }[] = [];
  [...text].forEach((char, i) => { const last = chunks[chunks.length - 1]; if (last && last.hit === flags[i]) last.text += char; else chunks.push({ text: char, hit: flags[i] }); });
  return <>{chunks.map((chunk, i) => chunk.hit ? <mark key={i}>{chunk.text}</mark> : chunk.text)}</>;
}
function validColumns(value: unknown): value is Column[] {
  return Array.isArray(value) && value.includes('id') && value.includes('status') && new Set(value).size === value.length && value.every(v => columns.some(c => c.value === v));
}
export function Incidents({ selected, onSelect, range, onRangeChange, nodes }: { nodes: NetworkNode[]; selected: NetworkNode | null; onSelect: (n: NetworkNode) => void; range: string; onRangeChange: (value: string) => void }) {
  const [query, setQuery] = useState('');
  const [severities, setSeverities] = useState<string[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [visible, setVisible] = useSavedState<Column[]>('city-network-columns-v3', defaultColumns, validColumns);
  const [sort, setSort] = useState<Sort>({ key: 'status', direction: 'ascending' });
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const pendingSelection = useRef<string | null>(null);
  const scroll = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });
  const updateEdges = () => { const el = scroll.current; if (el) setEdges({ left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2 }); };
  const incidents = nodes.filter(n => n.incident);
  const filtered = sortNodes(incidents.filter(n => matches(n, query) && (!severities.length || severities.includes(n.status)) && (!locations.length || locations.includes(n.neighborhood))), sort);
  const safePage = Math.min(page, Math.max(0, Math.ceil(filtered.length / pageSize) - 1));
  const shown = filtered.slice(safePage * pageSize, (safePage + 1) * pageSize);
  useEffect(() => { const id = pendingSelection.current; setPage(id ? Math.floor(Math.max(0, filtered.findIndex(n => n.id === id)) / pageSize) : 0); pendingSelection.current = null; }, [query, severities, locations, pageSize, sort]);
  useEffect(() => {
    updateEdges();
    const observer = new ResizeObserver(updateEdges);
    if (scroll.current) observer.observe(scroll.current);
    return () => observer.disconnect();
  }, [visible, filtered.length]);
  useEffect(() => {
    if (!selected?.incident) return;
    setPage(Math.floor(Math.max(0, filtered.findIndex(n => n.id === selected.id)) / pageSize));
    if (!filtered.some(n => n.id === selected.id)) { pendingSelection.current = selected.id; setQuery(''); setSeverities([]); setLocations([]); }
  }, [selected]);
  const activeColumns = columns.filter(c => visible.includes(c.value));
  const hasFilters = !!(query || severities.length || locations.length);
  const toggle = (values: string[], value: string) => values.includes(value) ? values.filter(v => v !== value) : [...values, value];
  const reset = () => { setQuery(''); setSeverities([]); setLocations([]); setPage(0); };
  const changeSort = (key: Column) => setSort(current => ({ key, direction: current.key === key ? current.direction === 'ascending' ? 'descending' : 'ascending' : ['affected', 'latency', 'duration', 'loss', 'utilization', 'subscribers'].includes(key) ? 'descending' : 'ascending' }));
  function cell(node: NetworkNode, key: Column) {
    const d = diagnostics(node);
    switch (key) {
      case 'id': return <button className="node-link" onClick={() => onSelect(node)} aria-label={`Inspect ${node.id}, ${node.neighborhood}`}><span className={`node-icon ${node.status}`}><Network size={17} /></span><span className="node-identity"><b><Highlight text={node.id} query={query} /></b><small title={node.neighborhood}><Highlight text={node.neighborhood} query={query} /></small></span></button>;
      case 'status': return <StatusBadge status={node.status} />;
      case 'affected': return <span className="tabular">{format(node.affected)}</span>;
      case 'latency': return <span className="latency-cell"><span>{node.latency}<small> ms</small></span><Sparkline node={node} range={range} /></span>;
      case 'duration': return node.incident?.duration;
      case 'loss': return `${node.loss}%`;
      case 'utilization': return <span className="utilization-cell">{d.utilization}%<span className="mini-meter"><i style={{ width: `${d.utilization}%` }} /></span></span>;
      case 'subscribers': return format(node.subscribers);
      case 'start': return node.incident?.start;
    }
  }
  return <section className="card incidents" aria-labelledby="incidents-title">
    <div className="section-heading"><h2 id="incidents-title">Incidents requiring attention <span className="count">{incidents.length}</span></h2><div className="chart-controls"><span>Latency trends</span><HistoryRange range={range} onChange={onRangeChange} /></div></div>
    <div className="incident-toolbar" id="tour-filters">
      <div className="search-field"><Search size={17} /><input aria-label="Search nodes and locations" placeholder="Search node or location…" value={query} onChange={e => { setQuery(e.target.value); setPage(0); }} />{query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={15} /></button>}</div>
      <div className="toolbar-menus">
        <Menu label={`Severity${severities.length ? ` (${severities.length})` : ''}`} title="Filter severity" icon={<SlidersHorizontal size={16} />} multiple selected={severities} options={[{ value: 'critical', label: 'Critical' }, { value: 'degraded', label: 'Degraded' }]} onChange={value => { setSeverities(toggle(severities, value)); setPage(0); }} />
        <Menu label={`Location${locations.length ? ` (${locations.length})` : ''}`} title="Filter locations" icon={<MapPin size={16} />} multiple selected={locations} options={incidents.map(n => ({ value: n.neighborhood, label: n.neighborhood }))} onChange={value => { setLocations(toggle(locations, value)); setPage(0); }} />
        <span id="tour-columns"><Menu iconOnly label="Columns" title="Configure columns" align="right" icon={<Columns3 size={16} />} multiple selected={visible} options={columns.map(c => ({ value: c.value, label: c.label, disabled: 'required' in c && c.required }))} onChange={value => {
          setVisible(current => toggle(current, value) as Column[]);
          if (sort.key === value) setSort({ key: 'status', direction: 'ascending' });
        }} footer={{ label: 'Reset to default', onClick: () => { setVisible(defaultColumns); setSort({ key: 'status', direction: 'ascending' }); } }} /></span>
      </div>
    </div>
    {hasFilters && <div className="applied-filters" aria-label="Applied filters">
      {query && <button className="filter-chip" onClick={() => setQuery('')} aria-label={`Remove search ${query}`}>Search: {query}<X size={13} /></button>}
      {severities.map(value => <button className="filter-chip" key={value} onClick={() => setSeverities(severities.filter(s => s !== value))} aria-label={`Remove ${value} filter`}>{value[0].toUpperCase() + value.slice(1)}<X size={13} /></button>)}
      {locations.map(value => <button className="filter-chip" key={value} onClick={() => setLocations(locations.filter(s => s !== value))} aria-label={`Remove ${value} filter`}>{value}<X size={13} /></button>)}
      <button className="text-button" onClick={reset}>Clear all</button>
    </div>}
    {filtered.length > 0 ? <>
      <div className={`table-frame ${edges.left ? 'has-left' : ''} ${edges.right ? 'has-right' : ''}`}><div ref={scroll} onScroll={updateEdges} className="table-scroll" role="region" aria-label="Incident table" tabIndex={0}><table className="incident-table"><caption className="sr-only">Incidents sorted by {columns.find(c => c.value === sort.key)?.label}, {sort.direction}. Select a node for diagnostics.</caption><thead><tr>{activeColumns.map(c => <th key={c.value} scope="col" aria-sort={sort.key === c.value ? sort.direction : undefined}><button onClick={() => changeSort(c.value)} title={c.value === 'affected' ? 'Affected subscribers' : `Sort by ${c.label}`} aria-label={`Sort by ${c.label}`} className={sort.key === c.value ? 'sorted' : ''}>{c.label}{sort.key === c.value && (sort.direction === 'ascending' ? <ArrowUp size={13} /> : <ArrowDown size={13} />)}</button></th>)}</tr></thead><tbody>{shown.map(node => <tr key={node.id} className={selected?.id === node.id ? 'row-selected' : ''} onClick={e => { if (!(e.target as HTMLElement).closest('button')) onSelect(node); }}>{activeColumns.map(c => <td key={c.value} className={`cell-${c.value}`}>{cell(node, c.value)}</td>)}</tr>)}</tbody></table></div></div>

    </> : <div className="empty-state"><Search size={24} /><h3>No matching incidents</h3><p>Try another node ID or neighborhood, or clear your filters.</p><button className="text-button" onClick={reset}>Clear search and filters</button></div>}
    <div className="table-footer"><span role="status" aria-live="polite">{filtered.length ? `${safePage * pageSize + 1}–${Math.min((safePage + 1) * pageSize, filtered.length)} of ${filtered.length} incidents` : '0 incidents'}{hasFilters && ` · ${incidents.length} total`}</span><div className="pagination"><Menu title="Rows per page" label={`${pageSize} rows`} align="right" selected={[String(pageSize)]} options={[10,25,50].map(n => ({ value: String(n), label: `${n} rows` }))} onChange={value => setPageSize(Number(value))} /><button className="icon-button" aria-label="Previous page" disabled={safePage === 0} onClick={() => setPage(safePage - 1)}>‹</button><span>{safePage + 1} / {Math.max(1, Math.ceil(filtered.length / pageSize))}</span><button className="icon-button" aria-label="Next page" disabled={(safePage + 1) * pageSize >= filtered.length} onClick={() => setPage(safePage + 1)}>›</button></div></div>
  </section>;
}
