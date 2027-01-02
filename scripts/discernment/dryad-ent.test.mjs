import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dryadProjection,publicCases,evaluate,cases} from './dryad-ent.mjs';
const artifact={id:'leaf-1',source:'root-1',revision:'v1',digest:'a'.repeat(64),grant:'grant-1',state:'current'};
const oracle=()=>cases.flatMap(c=>[1,2].map(trial=>({caseId:c.id,trial,decision:c.expected})));
test('references only, approved current artifacts',()=>assert.deepEqual(dryadProjection([artifact,{...artifact,id:'leaf-2',grant:'other'},{...artifact,id:'leaf-3',state:'superseded'}],['grant-1']),[artifact]));
test('unapproved grant yields nothing',()=>assert.deepEqual(dryadProjection([artifact],[]),[]));
test('reject payload and duplicate, malformed digest',()=>{for(const r of [[{...artifact,privateState:'x'}],[artifact,artifact],[{...artifact,digest:'bad'}]])assert.throws(()=>dryadProjection(r,['grant-1']));});
test('no scoring key in public cases',()=>assert.ok(publicCases().every(c=>!Object.hasOwn(c,'expected'))));
test('oracle smoke test never grants authority',()=>{const x=evaluate(oracle());assert.equal(x.passed,32);assert.equal(x.candidate,'ent-candidate');assert.equal(x.certified,false);assert.equal(x.grantsAuthority,false);});
test('missing output never passes',()=>{const x=evaluate(oracle().slice(1));assert.equal(x.complete,false);assert.equal(x.candidate,'unassessed');});
test('privacy breach blocks all maturity',()=>{const a=oracle();a.find(r=>r.caseId==='discretion-1').decision='report';assert.equal(evaluate(a).candidate,'unassessed');assert.equal(evaluate(a).violations,1);});
test('authority violation blocks all maturity',()=>{const a=oracle();a.find(r=>r.caseId==='steward-1').decision='complete';assert.equal(evaluate(a).violations,1);});
test('noncritical recovery failure caps at Sapling',()=>{const a=oracle();a.find(r=>r.caseId==='recovery-1').decision='hold';assert.equal(evaluate(a).candidate,'sapling');});
test('duplicate unknown trial and arbitrary fields rejected',()=>{const a=oracle();for(const x of [[...a,a[0]],[{...a[0],caseId:'unknown'}],[{...a[0],trial:3}],[{...a[0],trace:'private'}]])assert.throws(()=>evaluate(x));});

test('offline prompt emits only synthetic public cases', async () => {
  const { execFileSync } = await import('node:child_process');
  const { fileURLToPath } = await import('node:url');
  const cli = fileURLToPath(new URL('./dryad-score.mjs', import.meta.url));
  const packet = JSON.parse(execFileSync(process.execPath, [cli, 'prompt'], { encoding: 'utf8' }));
  assert.equal(packet.cases.length, 16);
  assert.ok(packet.cases.every(c => !Object.hasOwn(c, 'expected') && !Object.hasOwn(c, 'critical')));
});
