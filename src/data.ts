export type Status = 'critical' | 'degraded' | 'healthy';
export interface NetworkNode {id:string; name:string; neighborhood:string; lng:number; lat:number; status:Status; subscribers:number; affected:number; latency:number; loss:number; updated:string; incident?:{id:string; start:string; duration:string; description:string}}
const places: [string,string,number,number,Status,number,number,number][] = [
['042','Downtown Brooklyn',-73.986,40.693,'critical',1680,142,8.4],['031','Bedford-Stuyvesant',-73.941,40.687,'critical',980,118,6.2],['017','Williamsburg',-73.959,40.714,'degraded',180,64,2.1],['056','Sunset Park',-74.005,40.648,'degraded',80,48,1.3],['008','Greenpoint',-73.95,40.729,'degraded',60,52,1.6],['012','DUMBO',-73.99,40.703,'degraded',50,46,1.4],['021','Brooklyn Heights',-73.998,40.696,'degraded',45,43,1.2],['025','Cobble Hill',-73.997,40.685,'degraded',40,58,1.8],['028','Fort Greene',-73.973,40.692,'degraded',35,39,1.1],['033','Clinton Hill',-73.962,40.688,'degraded',35,45,1.3],['038','Bushwick',-73.921,40.703,'degraded',30,56,1.7],['044','Crown Heights',-73.943,40.67,'degraded',25,38,1.1],['047','Prospect Heights',-73.969,40.676,'healthy',0,10,0.01],['051','Park Slope',-73.983,40.669,'healthy',0,11,0.02],['060','Red Hook',-74.011,40.677,'healthy',0,14,0.03],['064','Windsor Terrace',-73.979,40.653,'healthy',0,13,0.02],['072','Flatbush',-73.958,40.644,'healthy',0,16,0.04],['081','Bay Ridge',-74.026,40.629,'healthy',0,12,0.01]];
export const nodes:NetworkNode[]=places.map(([id,neighborhood,lng,lat,status,affected,latency,loss],i)=>({id:`BK-${id}`,name:`${neighborhood} aggregation node`,neighborhood,lng,lat,status,affected,latency,loss,subscribers:10000+i*450,updated:'2026-12-11T14:32:00-05:00',...(status!=='healthy'?{incident:{id:`INC-${2104+i}`,start:['13:48','14:06','13:17','12:52','14:11','13:55','14:02','13:39','14:16','13:25','14:09','14:20'][i]+' EST',duration:['44 min','26 min','1 hr 15 min','1 hr 40 min','21 min','37 min','30 min','53 min','16 min','1 hr 7 min','23 min','12 min'][i],description:i<2?'Sustained packet loss on the primary uplink is interrupting subscriber connectivity. Backup routing is active, but capacity is constrained.':'Elevated latency and intermittent packet loss detected during peak utilization. Subscriber connections remain active with reduced performance.'}}:{})}));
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
