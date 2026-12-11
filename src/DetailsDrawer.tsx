import { useEffect, useRef } from 'react';
import { Clock, MapPin, X, ShieldCheck, Activity, AlertCircle } from 'lucide-react';
import { format, type NetworkNode } from './data';
import { diagnostics } from './incident-model';
import { PerformanceChart } from './charts';
import { StatusBadge } from './ui';
const time = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
export function DetailsDrawer({ node, onClose, range }: { node: NetworkNode; onClose: () => void; range: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const d = diagnostics(node);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const el = dialog.current;
    el?.showModal(); document.body.style.overflow = 'hidden';
    return () => { el?.close(); document.body.style.overflow = ''; previous?.focus(); };
  }, []);
  return <dialog ref={dialog} className="drawer" onCancel={e => { e.preventDefault(); onClose(); }} onClick={e => { if (e.target === e.currentTarget) { const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) onClose(); } }} aria-labelledby="detail-title"><div className="drawer-inner">
    <div className="drawer-top"><span>NODE OVERVIEW</span><button className="icon-button" onClick={onClose} aria-label="Close node details"><X size={21} /></button></div>
    <div className="node-title"><h2 id="detail-title">{node.id}</h2><StatusBadge status={node.status} /></div><p className="node-location"><MapPin size={16} />{node.neighborhood}</p><p className="node-type">Aggregation node · Brooklyn access network</p>
    <div className="impact"><div><span>Affected subscribers</span><strong>{format(node.affected)}<small> / {format(node.subscribers)}</small></strong></div><b className={node.status === 'healthy' ? 'text-healthy' : 'text-critical'}>{d.impact.toFixed(1)}% impacted</b><div className="impact-track"><span style={{ width: `${d.impact}%` }} /></div></div>
    <dl className="detail-metrics"><div><dt>Latency</dt><dd>{node.latency}<small> ms</small></dd><span className={node.latency > 30 ? 'metric-alert' : 'text-healthy'}>{node.latency > 30 ? `${(node.latency / 30).toFixed(1)}× target` : 'Within target'} · &lt;30 ms</span></div><div><dt>Packet loss</dt><dd>{node.loss}<small>%</small></dd><span className={node.loss > 1 ? 'metric-alert' : 'text-healthy'}>{node.loss > 1 ? 'Above threshold' : 'Within target'} · &lt;1%</span></div></dl>
    <div className="diagnostic-charts"><PerformanceChart node={node} range={range} /><PerformanceChart node={node} range={range} metric="loss" /></div>
    <section className="diagnostic-section"><h3><Activity size={16} />Capacity & resilience</h3><div className="capacity-summary"><span>Uplink utilization</span><b>{d.utilization}%</b></div><div className={`capacity-track ${d.utilization > 85 ? 'over-threshold' : ''}`}><span style={{ width: `${d.utilization}%` }} /><i title="85% warning threshold" /></div><div className="capacity-note"><span>{d.throughput.toFixed(1)} / {d.capacity} Gbps</span><span>Warning at 85%</span></div><dl className="technical-list"><div><dt>Failover</dt><dd>{d.failover}</dd></div><div><dt>Node uptime · 30 days</dt><dd>{d.uptime}%</dd></div><div><dt>Last telemetry</dt><dd>14:32 EST · Dec 11</dd></div></dl></section>
    <section className="diagnostic-section"><h3>{node.incident ? <AlertCircle size={16} /> : <ShieldCheck size={16} />}{node.incident ? 'Incident assessment' : 'Health assessment'}</h3><p>{node.incident?.description || 'Latency, packet loss, and uplink utilization are within target. Backup routing is available; no intervention is required.'}</p>{node.incident && <><div className="incident-meta"><span>{node.incident.id}</span><span>Priority {node.status === 'critical' ? '1' : '2'}</span><span>Brooklyn NOC</span></div><div className="next-action"><b>Recommended next action</b><p>{node.status === 'critical' ? 'Verify spare capacity on the backup uplink, then inspect optical levels and errors on the primary interface. Escalate to transport engineering if loss persists.' : 'Review queue drops and peak utilization on the uplink. Rebalance traffic if latency stays above 30 ms; monitor packet loss before escalating.'}</p></div></>}</section>
    {node.incident && <section className="diagnostic-section"><h3><Clock size={16} />Incident timeline</h3><ol className="timeline"><li><time>{time(d.start)}</time><div><b>Threshold breached</b><p>{node.status === 'critical' ? 'Critical packet loss detected on primary uplink.' : 'Latency and packet loss exceeded normal thresholds.'}</p></div></li><li><time>{time(d.start + 2)}</time><div><b>{node.status === 'critical' ? 'Backup route activated' : 'Investigation opened'}</b><p>{node.status === 'critical' ? 'Traffic rerouted; backup capacity remains constrained.' : 'Brooklyn NOC notified to review utilization.'}</p></div></li><li><time>14:32</time><div><b>Impact ongoing</b><p>{format(node.affected)} subscribers affected · {node.incident.duration} elapsed.</p></div></li></ol></section>}
  </div></dialog>;
}
