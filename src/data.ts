export type Status = 'critical' | 'degraded' | 'healthy';
export interface NetworkNode {id:string; name:string; neighborhood:string; lng:number; lat:number; status:Status; subscribers:number; affected:number; latency:number; loss:number; updated:string; incident?:{id:string; start:string; duration:string; description:string;startedAt?:string}}
const places: [string,string,number,number,Status,number,number,number][] = [
['042','Downtown Brooklyn',-73.986,40.693,'critical',1680,142,8.4],['031','Bedford-Stuyvesant',-73.941,40.687,'critical',980,118,6.2],['017','Williamsburg',-73.959,40.714,'degraded',180,64,2.1],['056','Sunset Park',-74.005,40.648,'degraded',80,48,1.3],['008','Greenpoint',-73.95,40.729,'degraded',60,52,1.6],['012','DUMBO',-73.99,40.703,'degraded',50,46,1.4],['021','Brooklyn Heights',-73.998,40.696,'degraded',45,43,1.2],['025','Cobble Hill',-73.997,40.685,'degraded',40,58,1.8],['028','Fort Greene',-73.973,40.692,'degraded',35,39,1.1],['033','Clinton Hill',-73.962,40.688,'degraded',35,45,1.3],['038','Bushwick',-73.921,40.703,'degraded',30,56,1.7],['044','Crown Heights',-73.943,40.67,'degraded',25,38,1.1],['047','Prospect Heights',-73.969,40.676,'healthy',0,10,0.01],['051','Park Slope',-73.983,40.669,'healthy',0,11,0.02],['060','Red Hook',-74.011,40.677,'healthy',0,14,0.03],['064','Windsor Terrace',-73.979,40.653,'healthy',0,13,0.02],['072','Flatbush',-73.958,40.644,'healthy',0,16,0.04],['081','Bay Ridge',-74.026,40.629,'healthy',0,12,0.01]];
export const nodes:NetworkNode[]=places.map(([id,neighborhood,lng,lat,status,affected,latency,loss],i)=>({id:`BK-${id}`,name:`${neighborhood} aggregation node`,neighborhood,lng,lat,status,affected,latency,loss,subscribers:10000+i*450,updated:'2026-12-11T14:32:00-05:00',...(status!=='healthy'?{incident:{id:`INC-${2104+i}`,start:['13:48','14:06','13:17','12:52','14:11','13:55','14:02','13:39','14:16','13:25','14:09','14:20'][i]+' EST',duration:['44 min','26 min','1 hr 15 min','1 hr 40 min','21 min','37 min','30 min','53 min','16 min','1 hr 7 min','23 min','12 min'][i],description:i<2?'Sustained packet loss on the primary uplink is interrupting subscriber connectivity. Backup routing is active, but capacity is constrained.':'Elevated latency and intermittent packet loss detected during peak utilization. Subscriber connections remain active with reduced performance.'}}:{})}));
export const format=(n:number)=>n.toLocaleString('en-US');
export const snapshot='Dec 11, 2026 · 14:32 EST';
export type HistoryPoint = { minutesAgo: number; latency: number; loss: number };
const timelines = new WeakMap<NetworkNode, HistoryPoint[]>();
/** One minute-resolution timeline; every range is a subset ending at the snapshot. */
export function timeline(node: NetworkNode): HistoryPoint[] {
  const cached = timelines.get(node);
  if (cached) return cached;
  const seed = Number(node.id.slice(3));
  const start = node.incident ? Number(node.incident.start.slice(0, 2)) * 60 + Number(node.incident.start.slice(3, 5)) : 872;
  const duration = node.incident?.startedAt ? (Date.parse(node.updated) - Date.parse(node.incident.startedAt)) / 60000 : 872 - start;
  const clock = new Intl.DateTimeFormat('en-GB', { timeZone: 'America/New_York', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(node.updated)).split(':').map(Number);
  const clockMinute = clock[0] * 60 + clock[1];
  const points = Array.from({ length: 10081 }, (_, index) => {
    const minutesAgo = 10080 - index;
    const hour = ((clockMinute - minutesAgo) % 1440 + 1440) % 1440 / 60;
    const daily = Math.exp(-(((hour - 19) / 3) ** 2));
    const noise = Math.sin(index * .19 + seed) * 1.4 + Math.sin(index * .047 + seed) * .8;
    const prior = node.incident ? Math.exp(-(((minutesAgo - (2700 + seed * 12)) / 80) ** 2)) : 0;
    const recent = node.incident && minutesAgo <= duration ? Math.min(1, (duration - minutesAgo) / 8) : 0;
    const baseline = node.incident ? 12 : node.latency;
    const latency = Math.max(1, baseline + daily * (node.incident ? 18 : 7) + prior * 35 + noise + recent * (node.latency - baseline));
    const loss = Math.max(0, .03 + daily * .18 + prior * 1.2 + Math.abs(noise) * .015 + recent * (node.loss - .03));
    return { minutesAgo, latency: Number(latency.toFixed(2)), loss: Number(loss.toFixed(3)) };
  });
  points[points.length - 1] = { minutesAgo: 0, latency: node.latency, loss: node.loss };
  timelines.set(node, points);
  return points;
}
export function periodHistory(node: NetworkNode, range: string) {
  const minutes = range === '1h' ? 60 : range === '24h' ? 1440 : 10080;
  return timeline(node).slice(-minutes - 1);
}
export function periodStats(node: NetworkNode, range: string) {
  const values = periodHistory(node, range);
  return { averageLatency: values.reduce((s, p) => s + p.latency, 0) / values.length, peakLatency: Math.max(...values.map(p => p.latency)), averageLoss: values.reduce((s, p) => s + p.loss, 0) / values.length };
}
/** Retain extrema from each bucket so short incidents remain visible at long ranges. */
export function chartHistory(node: NetworkNode, range: string, metric: 'latency' | 'loss' = 'latency') {
  const values = periodHistory(node, range);
  const stride = Math.max(1, Math.ceil(values.length / 90));
  const sampled: HistoryPoint[] = [values[0]];
  for (let i = 1; i < values.length - 1; i += stride) {
    const bucket = values.slice(i, Math.min(i + stride, values.length - 1));
    const min = bucket.reduce((a, b) => a[metric] < b[metric] ? a : b);
    const max = bucket.reduce((a, b) => a[metric] > b[metric] ? a : b);
    sampled.push(...(min === max ? [min] : [min, max].sort((a, b) => b.minutesAgo - a.minutesAgo)));
  }
  sampled.push(values[values.length - 1]);
  return sampled;
}
export function history(node: NetworkNode, range: string) { return chartHistory(node, range).map(p => p.latency); }

export function displayTime(value: string, date = false) {
 return new Intl.DateTimeFormat('en-US', { timeZone: 'America/New_York', ...(date ? { month: 'short', day: 'numeric' } : { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZoneName: 'short' }) }).format(new Date(value));
}
export function createSnapshot(now: number): NetworkNode[] {
 return nodes.map(node => {
  const minutes = node.incident ? 872 - (Number(node.incident.start.slice(0,2))*60 + Number(node.incident.start.slice(3,5))) : 0;
  return { ...node, updated: new Date(now).toISOString(), ...(node.incident ? { incident: { ...node.incident, startedAt: new Date(now-minutes*60000).toISOString(), start: displayTime(new Date(now-minutes*60000).toISOString()) } } : {}) };
 });
}
export function advanceSnapshot(previous: NetworkNode[], now: number): NetworkNode[] {
 return previous.map((node, index) => {
  const wave = Math.sin(Math.floor(now / 60000) * .7 + index);
  const base = nodes[index];
  const latency = Number(Math.max(1, base.latency * (1 + wave * .055)).toFixed(1));
  const loss = Number(Math.max(.001, base.loss * (1 + wave * .08)).toFixed(3));
  const affected = node.incident ? Math.max(1, Math.round(base.affected * (1 + wave * .035))) : 0;
  const minutes = node.incident?.startedAt ? Math.floor((now-Date.parse(node.incident.startedAt))/60000) : 0;
  const next = { ...node, latency, loss, affected, updated: new Date(now).toISOString(), ...(node.incident ? { incident: { ...node.incident, duration: minutes < 60 ? `${minutes} min` : `${Math.floor(minutes/60)} hr ${minutes%60} min` } } : {}) };
  const elapsed = Math.max(1, Math.min(10080, Math.floor((now-Date.parse(node.updated))/60000)));
  const history = timeline(node).slice(elapsed).map(p => ({...p, minutesAgo: p.minutesAgo + elapsed}));
  for(let i=elapsed-1;i>=0;i--) { const weight=(elapsed-i)/elapsed; history.push({minutesAgo:i,latency:Number((node.latency+(latency-node.latency)*weight).toFixed(2)),loss:Number((node.loss+(loss-node.loss)*weight).toFixed(3))}); }
  timelines.set(next,history);
  return next;
 });
}
