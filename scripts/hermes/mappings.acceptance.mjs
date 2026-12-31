import {test} from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {LESSONS,evaluateLesson} from "../../public/education/curriculum.mjs";
import {LESSONS as canonical,evaluateLesson as canonicalEvaluate} from "../../src/modules/education/curriculum.ts";
const read = p=>readFileSync(new URL(p,import.meta.url),"utf8");
test("all nine lenses and source ancestry survive the browser projection",()=>{
  assert.equal(LESSONS.length,9);
  assert.deepEqual(LESSONS,canonical);
  assert.equal(new Set(LESSONS.map(l=>l.id)).size,9);
  for(const l of LESSONS) {
    assert.ok(l.philosophySource.startsWith("https://"));
    assert.ok(l.scienceSource.startsWith("https://"));
    assert.ok(l.boundary.length>10);
  }
});
test("every permitted input has identical browser and source outcomes",()=>{
  for(const l of LESSONS) for(let n=l.min;n<=l.max;n++) {
    assert.deepEqual(evaluateLesson(l.id,n,0),canonicalEvaluate(l.id,n,0));
  }
});
test("Education is the visible successor, prior destinations remain reachable",()=>{
 const more=read("../../src/routes/_app.more.index.tsx");
 const shell=read("../../src/components/atlas/AtlasShell.tsx");
 assert.doesNotMatch(more,/name: "Strategy"/);
 assert.match(more,/href="\/education\/index.html"/);
 assert.match(shell,/href="\/education\/index.html"/);
 for(const path of ["/more/leads","/more/library","/more/ip-archive"]) assert.equal(more.split('to: "'+path+'"').length,2);
 const snap=read("../../src/modules/intelligence/lib/snapshot.functions.ts");
 assert.match(snap,/strategy: "Legacy planning history"/);
 assert.match(snap,/"strategy",/);
 assert.match(read("../../public/education/index.html"),/src="\.\/practice.mjs"/);
});
