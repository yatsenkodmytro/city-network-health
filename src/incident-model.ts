import { type NetworkNode } from './data';
export const columns = [
  { value: 'id', label: 'Node', required: true },
  { value: 'status', label: 'Severity', required: true }, { value: 'affected', label: 'Affected' },
  { value: 'duration', label: 'Duration' }, { value: 'loss', label: 'Packet loss' },
  { value: 'latency', label: 'Latency' }, { value: 'utilization', label: 'Utilization' },
  { value: 'subscribers', label: 'Subscribers' }, { value: 'start', label: 'Started' },
] as const;
export type Column = typeof columns[number]['value'];
export const defaultColumns: Column[] = ['id', 'status', 'affected', 'duration', 'loss', 'latency', 'utilization'];
export type Sort = { key: Column; direction: 'ascending' | 'descending' };
export const normalize = (text: string) => text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export function matches(node: NetworkNode, query: string) {
  return query.trim().split(/\s+/).filter(Boolean).every(part => normalize(`${node.id} ${node.neighborhood}`).includes(normalize(part)));
}
export function diagnostics(node: NetworkNode) {
  const index = Number(node.id.slice(3));
  const utilization = node.status === 'critical' ? (node.id === 'BK-042' ? 94 : 91) : node.status === 'degraded' ? (node.id === 'BK-017' ? 83 : 78) : 35 + index % 27;
  const start = node.incident ? Number(node.incident.start.slice(0, 2)) * 60 + Number(node.incident.start.slice(3, 5)) : 14 * 60 + 32;
  return { utilization, duration: node.incident?.startedAt ? Math.floor((Date.parse(node.updated) - Date.parse(node.incident.startedAt)) / 60000) : 14 * 60 + 32 - start, start, throughput: utilization / 10, capacity: 10, impact: node.affected / node.subscribers * 100, failover: node.status === 'critical' ? 'Active · capacity constrained' : 'Standby · ready', uptime: node.status === 'critical' ? 99.1 : node.status === 'degraded' ? 99.7 : 99.99 };
}
export function sortNodes(nodes: NetworkNode[], sort: Sort) {
  const value = (n: NetworkNode): string | number => {
    if (sort.key === 'status') return { critical: 0, degraded: 1, healthy: 2 }[n.status];
    if (sort.key === 'duration' || sort.key === 'start' || sort.key === 'utilization') return diagnostics(n)[sort.key];
    return n[sort.key];
  };
  return [...nodes].sort((a, b) => {
    const x = value(a), y = value(b);
    const result = typeof x === 'number' && typeof y === 'number' ? x - y : String(x).localeCompare(String(y), 'en');
    return result * (sort.direction === 'ascending' ? 1 : -1) || b.affected - a.affected || a.id.localeCompare(b.id);
  });
}
