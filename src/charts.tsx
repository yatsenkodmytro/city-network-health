import { Menu } from './ui';
import { chartHistory, displayTime, type NetworkNode } from './data';
export const rangeLabel = (range: string) => range === '1h' ? 'Last hour' : range === '24h' ? 'Last 24 hours' : 'Last 7 days';
export function Sparkline({ node, range }: { node: NetworkNode; range: string }) {
  const points = chartHistory(node, range);
  const values = points.map(p => p.latency);
  const max = Math.max(40, ...values);
  return <svg className={`sparkline spark-${node.status}`} viewBox="0 0 90 30" role="img" aria-label={`${node.id} latency, ${rangeLabel(range).toLowerCase()}, ${values[0]} to ${node.latency} ms`}><polyline points={values.map((v, i) => `${(1 - points[i].minutesAgo / points[0].minutesAgo) * 86 + 2},${27 - v / max * 24}`).join(' ')} fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" /><circle cx="88" cy={27 - node.latency / max * 24} r="2" fill="currentColor" /></svg>;
}
export function PerformanceChart({ node, range, metric = 'latency' }: { node: NetworkNode; range: string; metric?: 'latency' | 'loss' }) {
  const samples = chartHistory(node, range, metric);
  const values = samples.map(p => p[metric]);
  const threshold = metric === 'loss' ? 1 : 30;
  const max = Math.max(threshold * 1.3, ...values) * 1.2;
  const y = (v: number) => 110 - v / max * 96;
  const points = values.map((v, i) => `${(1 - samples[i].minutesAgo / samples[0].minutesAgo) * 300},${y(v)}`).join(' ');
  return <div className="chart"><div className="chart-heading"><b>{metric === 'loss' ? 'Packet loss' : 'Latency'}</b><span>{rangeLabel(range)}</span></div><svg viewBox="-4 0 316 130" role="img" aria-label={`${metric === 'loss' ? 'Packet loss' : 'Latency'} history for ${node.id}. Current ${values[values.length - 1]} ${metric === 'loss' ? 'percent' : 'milliseconds'}, target below ${threshold}.`}><path d="M0 20H300 M0 65H300 M0 110H300" className="chart-grid" fill="none" /><polygon points={`0,110 ${points} 300,110`} className="chart-fill" /><path d={`M0 ${y(threshold)}H300`} className="chart-threshold" strokeDasharray="4 4" /><polyline points={points} fill="none" className="chart-line" strokeWidth="2.5" strokeLinejoin="round" /><text x="300" y={Math.max(12, y(threshold) - 5)} textAnchor="end" className="chart-target">Target {threshold}{metric === 'loss' ? '%' : ' ms'}</text></svg><div className="chart-axis"><span>{displayTime(new Date(Date.parse(node.updated) - (range === '1h' ? 60 : range === '24h' ? 1440 : 10080) * 60000).toISOString(), range !== '1h')}</span><span>{displayTime(node.updated)}</span></div></div>;
}

export function HistoryRange({ range, onChange }: { range: string; onChange: (value: string) => void }) {
  return <Menu variant="text" title="Chart time range" label={rangeLabel(range)} options={[{ value: '1h', label: 'Last hour' }, { value: '24h', label: 'Last 24 hours' }, { value: '7d', label: 'Last 7 days' }]} selected={[range]} onChange={onChange} align="right" />;
}
