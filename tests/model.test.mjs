import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import ts from 'typescript';
const load = async path => import('data:text/javascript;base64,' + Buffer.from(ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } }).outputText).toString('base64'));
const { nodes, history, periodHistory, periodStats, createSnapshot, advanceSnapshot } = await load('../src/data.ts');
const { matches, sortNodes, diagnostics } = await load('../src/incident-model.ts');
const incidents = nodes.filter(n => n.incident);

test('summary matches actual incident impact', () => {
  assert.equal(nodes.filter(n => n.status === 'critical').length, 2);
  assert.equal(nodes.reduce((sum,n) => sum + n.affected, 0), 3240);
  assert.equal(nodes.reduce((sum,n) => sum + n.subscribers, 0), 248850);
  for (const n of nodes) assert.ok(n.affected <= n.subscribers);
});
test('soft search ignores case, spaces and ID punctuation and supports multiple terms', () => {
  const downtown = nodes.find(n => n.id === 'BK-042');
  for (const q of ['bk042', 'BK 042', 'down BROOK', 'bk-042 downtown', '  ']) assert.ok(matches(downtown,q), q);
  assert.ok(!matches(downtown,'bk031'));
  assert.ok(!matches(downtown,'Williamsburg'));
});
test('default severity ordering and numeric sorts are stable without mutating input', () => {
  const original = incidents.map(n => n.id);
  assert.deepEqual(sortNodes(incidents,{key:'status',direction:'ascending'}).slice(0,4).map(n => n.id), ['BK-042','BK-031','BK-017','BK-056']);
  assert.deepEqual(sortNodes(incidents,{key:'affected',direction:'ascending'}).map(n => n.affected), [25,30,35,35,40,45,50,60,80,180,980,1680]);
  assert.deepEqual(sortNodes(incidents,{key:'duration',direction:'descending'}).slice(0,2).map(n => n.id), ['BK-056','BK-017']);
  assert.deepEqual(incidents.map(n => n.id),original);
});
test('history ranges end at current metrics and diagnostics remain coherent', () => {
  for (const n of nodes) {
    for (const range of ['1h','24h','7d']) assert.equal(history(n,range).at(-1),n.latency);
    const d=diagnostics(n);
    assert.ok(Math.abs(d.throughput / d.capacity * 100 - d.utilization) < 1e-9);
    if(n.incident) assert.ok(d.duration > 0);
  }
  assert.notDeepEqual(history(nodes[0],'1h'),history(nodes[0],'7d'));
});

test('pagination has two complete, disjoint pages at the default size', () => {
  assert.equal(incidents.length,12);
  const ordered=sortNodes(incidents,{key:'status',direction:'ascending'});
  assert.equal(ordered.slice(0,10).length,10);
  assert.equal(ordered.slice(10,20).length,2);
  assert.equal(new Set(ordered.map(n=>n.id)).size,12);
});

test('history windows are exact subsets and period statistics match their samples', () => {
 for (const node of nodes) {
  const week=periodHistory(node,'7d'), day=periodHistory(node,'24h'), hour=periodHistory(node,'1h');
  assert.deepEqual(day,week.slice(-1441));
  assert.deepEqual(hour,day.slice(-61));
  assert.equal(week.at(-1).latency,node.latency);
  assert.equal(week.at(-1).loss,node.loss);
  for(const range of ['1h','24h','7d']) {
   const rows=periodHistory(node,range), stats=periodStats(node,range);
   assert.equal(stats.peakLatency,Math.max(...rows.map(p=>p.latency)));
   assert.equal(stats.averageLoss,rows.reduce((s,p)=>s+p.loss,0)/rows.length);
   assert.ok(stats.averageLatency<=stats.peakLatency);
  }
 }
 assert.notEqual(periodStats(nodes[0],'1h').averageLatency,periodStats(nodes[0],'24h').averageLatency);
});

test('simulated refresh advances consistent current readings and history', () => {
 const now=Date.parse('2026-12-12T12:00:00Z');
 const initial=createSnapshot(now), next=advanceSnapshot(initial,now+60000);
 assert.equal(next.length,initial.length);
 assert.notEqual(next[0].latency,initial[0].latency);
 for(let i=0;i<next.length;i++) {
  const n=next[i], before=initial[i];
  assert.equal(Date.parse(n.updated)-Date.parse(before.updated),60000);
  assert.equal(n.id,before.id);assert.equal(n.status,before.status);
  assert.ok(n.affected<=n.subscribers);
  assert.equal(periodHistory(n,'1h').at(-1).latency,n.latency);
  assert.equal(periodHistory(n,'1h').at(-1).loss,n.loss);
  assert.equal(periodHistory(n,'1h').at(-2).latency,before.latency);
  if(n.incident)assert.equal(diagnostics(n).duration,diagnostics(before).duration+1);
 }
});
