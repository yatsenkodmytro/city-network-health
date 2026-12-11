import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Columns3, MapPin, Network, Search, SlidersHorizontal, X } from 'lucide-react';
import { format, nodes, type NetworkNode } from './data';
import { Menu, StatusBadge, useSavedState } from './ui';
import { Sparkline, rangeLabel } from './charts';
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
export function Incidents({ selected, onSelect, range }: { selected: NetworkNode | null; onSelect: (n: NetworkNode) => void; range: string }) {
  const [query, setQuery] = useState('');
  const [severities, setSeverities] = useState<string[]>([]);
  const [locations, setLocations] = useState<string[]>([]);
  const [visible, setVisible] = useSavedState<Column[]>('city-network-columns-v2', defaultColumns, validColumns);
  const [sort, setSort] = useState<Sort>({ key: 'status', direction: 'ascending' });
  const [expanded, setExpanded] = useState(false);
  const incidents = nodes.filter(n => n.incident);
  const filtered = sortNodes(incidents.filter(n => matches(n, query) && (!severities.length || severities.includes(n.status)) && (!locations.length || locations.includes(n.neighborhood))), sort);
  const shown = filtered.slice(0, expanded ? filtered.length : 3);
  useEffect(() => {
    if (!selected?.incident) return;
    setExpanded(true);
    if (!filtered.some(n => n.id === selected.id)) { setQuery(''); setSeverities([]); setLocations([]); }
  }, [selected]);
  const activeColumns = columns.filter(c => visible.includes(c.value));
  const hasFilters = !!(query || severities.length || locations.length);
  const toggle = (values: string[], value: string) => values.includes(value) ? values.filter(v => v !== value) : [...values, value];
  const reset = () => { setQuery(''); setSeverities([]); setLocations([]); setExpanded(false); };
  const changeSort = (key: Column) => setSort(current => ({ key, direction: current.key === key ? current.direction === 'ascending' ? 'descending' : 'ascending' : ['affected', 'latency', 'duration', 'loss', 'utilization', 'subscribers'].includes(key) ? 'descending' : 'ascending' }));
  function cell(node: NetworkNode, key: Column) {
    const d = diagnostics(node);
    switch (key) {
      case 'id': return <button className="node-link" onClick={() => onSelect(node)} aria-label={`Inspect ${node.id}, ${node.neighborhood}`}><span className={`node-icon ${node.status}`}><Network size={17} /></span><b><Highlight text={node.id} query={query} /></b></button>;
      case 'neighborhood': return <Highlight text={node.neighborhood} query={query} />;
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
    <div className="section-heading"><h2 id="incidents-title">Incidents requiring attention <span className="count">{incidents.length}</span></h2><span className="table-range">Trends · {rangeLabel(range).toLowerCase()}</span></div>
    <div className="incident-toolbar">
      <div className="search-field"><Search size={17} /><input aria-label="Search nodes and locations" placeholder="Search node or location…" value={query} onChange={e => { setQuery(e.target.value); setExpanded(false); }} />{query && <button aria-label="Clear search" onClick={() => setQuery('')}><X size={15} /></button>}</div>
      <div className="toolbar-menus">
        <Menu label={`Severity${severities.length ? ` (${severities.length})` : ''}`} title="Filter severity" icon={<SlidersHorizontal size={16} />} multiple selected={severities} options={[{ value: 'critical', label: 'Critical' }, { value: 'degraded', label: 'Degraded' }]} onChange={value => { setSeverities(toggle(severities, value)); setExpanded(false); }} />
        <Menu label={`Location${locations.length ? ` (${locations.length})` : ''}`} title="Filter locations" icon={<MapPin size={16} />} multiple selected={locations} options={incidents.map(n => ({ value: n.neighborhood, label: n.neighborhood }))} onChange={value => { setLocations(toggle(locations, value)); setExpanded(false); }} />
        <Menu label="Columns" title="Visible columns" align="right" icon={<Columns3 size={16} />} multiple selected={visible} options={columns.map(c => ({ value: c.value, label: c.label, disabled: 'required' in c && c.required }))} onChange={value => {
          setVisible(current => toggle(current, value) as Column[]);
          if (sort.key === value) setSort({ key: 'status', direction: 'ascending' });
        }} footer={{ label: 'Reset to default', onClick: () => { setVisible(defaultColumns); setSort({ key: 'status', direction: 'ascending' }); } }} />
      </div>
    </div>
    {hasFilters && <div className="applied-filters" aria-label="Applied filters">
      {query && <button className="filter-chip" onClick={() => setQuery('')} aria-label={`Remove search ${query}`}>Search: {query}<X size={13} /></button>}
      {severities.map(value => <button className="filter-chip" key={value} onClick={() => setSeverities(severities.filter(s => s !== value))} aria-label={`Remove ${value} filter`}>{value[0].toUpperCase() + value.slice(1)}<X size={13} /></button>)}
      {locations.map(value => <button className="filter-chip" key={value} onClick={() => setLocations(locations.filter(s => s !== value))} aria-label={`Remove ${value} filter`}>{value}<X size={13} /></button>)}
      <button className="text-button" onClick={reset}>Clear all</button>
    </div>}
    <div className="mobile-sort"><Menu label={`Sort: ${columns.find(c => c.value === sort.key)?.label}`} title="Sort incidents" options={activeColumns.map(c => ({ value: c.value, label: c.label }))} selected={[sort.key]} onChange={value => changeSort(value as Column)} /><button className="icon-button" aria-label={`Sort ${sort.direction === 'ascending' ? 'descending' : 'ascending'}`} onClick={() => changeSort(sort.key)}>{sort.direction === 'ascending' ? <ArrowUp size={16} /> : <ArrowDown size={16} />}</button></div>
    {filtered.length > 0 ? <>
      <div className="table-scroll" role="region" aria-label="Incident table" tabIndex={0}><table className="incident-table"><caption className="sr-only">Incidents sorted by {columns.find(c => c.value === sort.key)?.label}, {sort.direction}. Select a node for diagnostics.</caption><thead><tr>{activeColumns.map(c => <th key={c.value} scope="col" aria-sort={sort.key === c.value ? sort.direction : undefined}><button onClick={() => changeSort(c.value)} title={c.value === 'affected' ? 'Affected subscribers' : `Sort by ${c.label}`} aria-label={`Sort by ${c.label}`} className={sort.key === c.value ? 'sorted' : ''}>{c.label}{sort.key === c.value && (sort.direction === 'ascending' ? <ArrowUp size={13} /> : <ArrowDown size={13} />)}</button></th>)}</tr></thead><tbody>{shown.map(node => <tr key={node.id} className={selected?.id === node.id ? 'row-selected' : ''} onClick={e => { if (!(e.target as HTMLElement).closest('button')) onSelect(node); }}>{activeColumns.map(c => <td key={c.value} className={`cell-${c.value}`}>{cell(node, c.value)}</td>)}</tr>)}</tbody></table></div>
      <div className="mobile-incidents">{shown.map(node => <article key={node.id} className="mobile-incident"><div className="mobile-incident-heading">{cell(node, 'id')}{cell(node, 'status')}</div>{visible.includes('neighborhood') && <p><Highlight text={node.neighborhood} query={query} /></p>}<dl>{activeColumns.filter(c => !['id', 'neighborhood', 'status'].includes(c.value)).map(c => <div key={c.value}><dt>{c.label === 'Affected' ? 'Affected subscribers' : c.label}</dt><dd>{cell(node, c.value)}</dd></div>)}</dl></article>)}</div>
    </> : <div className="empty-state"><Search size={24} /><h3>No matching incidents</h3><p>Try another node ID or neighborhood, or clear your filters.</p><button className="text-button" onClick={reset}>Clear search and filters</button></div>}
    <div className="table-footer"><span role="status" aria-live="polite">{hasFilters ? `${filtered.length} of ${incidents.length} incidents match` : `Showing ${shown.length} of ${filtered.length} incidents`}</span>{filtered.length > 3 && <button onClick={() => setExpanded(!expanded)} className="text-button">{expanded ? 'Show fewer' : `View all ${filtered.length} incidents`}</button>}</div>
  </section>;
}
