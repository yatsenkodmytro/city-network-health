export type Status = 'critical' | 'degraded' | 'healthy';
export interface NetworkNode {id:string; name:string; neighborhood:string; lng:number; lat:number; status:Status; subscribers:number; affected:number; latency:number; loss:number; updated:string; incident?:{id:string; start:string; duration:string; description:string}}
const places: [string,string,number,number,Status,number,number,number][] = [
['042','Downtown Brooklyn',-73.986,40.693,'critical',1680,142,8.4],['031','Bedford-Stuyvesant',-73.941,40.687,'critical',980,118,6.2],['017','Williamsburg',-73.959,40.714,'degraded',420,64,2.1],['056','Sunset Park',-74.005,40.648,'degraded',160,48,1.3],['008','Greenpoint',-73.95,40.729,'healthy',0,12,0.02],['012','DUMBO',-73.99,40.703,'healthy',0,9,0.01],['021','Brooklyn Heights',-73.998,40.696,'healthy',0,11,0.01],['025','Cobble Hill',-73.997,40.685,'healthy',0,14,0.03],['028','Fort Greene',-73.973,40.692,'healthy',0,10,0.02],['033','Clinton Hill',-73.962,40.688,'healthy',0,13,0.02],['038','Bushwick',-73.921,40.703,'healthy',0,15,0.04],['044','Crown Heights',-73.943,40.67,'healthy',0,12,0.02],['047','Prospect Heights',-73.969,40.676,'healthy',0,10,0.01],['051','Park Slope',-73.983,40.669,'healthy',0,11,0.02],['060','Red Hook',-74.011,40.677,'healthy',0,14,0.03],['064','Windsor Terrace',-73.979,40.653,'healthy',0,13,0.02],['072','Flatbush',-73.958,40.644,'healthy',0,16,0.04],['081','Bay Ridge',-74.026,40.629,'healthy',0,12,0.01]];
export const nodes:NetworkNode[]=places.map(([id,neighborhood,lng,lat,status,affected,latency,loss],i)=>({id:`BK-${id}`,name:`${neighborhood} aggregation node`,neighborhood,lng,lat,status,affected,latency,loss,subscribers:10000+i*450,updated:'2026-12-11T14:32:00-05:00',...(status!=='healthy'?{incident:{id:`INC-${2104+i}`,start:['13:48','14:06','13:17','12:52'][i]+' EST',duration:['44 min','26 min','1 hr 15 min','1 hr 40 min'][i],description:i<2?'Sustained packet loss on the primary uplink is interrupting subscriber connectivity. Backup routing is active, but capacity is constrained.':'Elevated latency and intermittent packet loss detected during peak utilization. Subscriber connections remain active with reduced performance.'}}:{})}));
export const format=(n:number)=>n.toLocaleString('en-US');
export const snapshot='Dec 11, 2026 · 14:32 EST';
export function history(node: NetworkNode, range: string) {
  const windowMinutes = range === '1h' ? 60 : range === '24h' ? 1440 : 10080;
  const start = node.incident ? Number(node.incident.start.slice(0, 2)) * 60 + Number(node.incident.start.slice(3, 5)) : 872;
  const duration = 872 - start;
  const values = Array.from({ length: 24 }, (_, i) => {
    const minutesAgo = (23 - i) / 23 * windowMinutes;
    const baseline = node.incident ? 12 : node.latency;
    const variation = Math.sin(i * 1.7 + Number(node.id.slice(3))) * 2;
    const escalation = node.incident && minutesAgo < duration ? (node.latency - baseline) * (0.55 + 0.45 * (1 - minutesAgo / duration)) : 0;
    return Math.max(1, Math.round(baseline + variation + escalation));
  });
  values[23] = node.latency;
  return values;
}
