# Conversation-as-Graph — synthetic projection evidence, 2026-12-12

Status: **Stage Two incubation / synthetic research only**. No doctrine amendment,
promotion, live subscription, schema, or runtime capability. Seed standing is
unchanged. Source snapshot: [4b3678ca](https://github.com/hometradescompany-director/atlas/commit/4b3678ca8ccd3d8d13b1e774f711e70e0f6ad07a).

## Question

Can Capability + Purpose + Relationship regenerate the delivery projection,
or is Subscription/Interest an irreducible policy responsibility? This is
inquiry 6, not a proposal to add a ninth primitive. The steward has delegated
a bounded seed-cultivation pass, not operational authority.

### Source observations

- [Conversation-as-Graph candidate](https://github.com/hometradescompany-director/atlas/blob/4b3678ca8ccd3d8d13b1e774f711e70e0f6ad07a/mem/doctrine/conversation-as-graph-incubation.md):
  describes apprentice observation, cross-channel propagation, supplier interest
  and responsibility routing; its provisional verdict is projection, not Reality.
- [Open contradictions](https://github.com/hometradescompany-director/atlas/blob/4b3678ca8ccd3d8d13b1e774f711e70e0f6ad07a/mem/doctrine/open-contradictions.md):
  inquiry 6 remains open.
- [Seed register](https://github.com/hometradescompany-director/atlas/blob/4b3678ca8ccd3d8d13b1e774f711e70e0f6ad07a/src/modules/holonarchy/seeds/register.ts):
  `seed.conversation-as-graph` is deferred, `no_runtime`; challenge permitted,
  no canonical runtime primitive authorised.
- [Registry subscriptions](https://github.com/hometradescompany-director/atlas/blob/4b3678ca8ccd3d8d13b1e774f711e70e0f6ad07a/src/modules/registry/lib/subscriptions.functions.ts):
  an existing registry-kind/event-pattern subscription server seam exists.
  Its presence is not evidence of general conversation-routing authority.
- [Capability graph](https://github.com/hometradescompany-director/atlas/blob/4b3678ca8ccd3d8d13b1e774f711e70e0f6ad07a/src/modules/holonarchy/capabilities.ts):
  `cap.event.spine` already names emit/subscribe/replay and explicitly says
  an event never grants permission to the subscriber; `cap.permission.check`
  owns access adjudication. The fixture below does not call those services.

## Synthetic test

Six invented events span design, quote and debrief threads. One projection
delivers only directly addressed events, one scans a linear event sequence with
typed relationships, and one constructs a transient relationship-to-event
adjacency index from the same event records. All three share an explicit
synthetic permission predicate: observe capability, actor-purpose-specific
grant, event time and current effective interval. Interval end is exclusive.
No disclosure of historical events after simulated revocation is a deliberate
fixture rule, not a claim about Atlas's actual replay semantics.

Expected outcomes were set as scenario expectations, independently of the
three projection results. The direct-address baseline is deliberately minimal;
it does not represent the full current communications implementation. The
enriched linear baseline controls for added relationship metadata.

| Scenario | Expected | Direct-address | Linear + relations | Graph index | Reordered + duplicated graph input |
|---|---|---|---|---|---|
| cross-thread apprentice | e1, e2 | ∅ | e1, e2 | e1, e2 | PASS |
| supplier interest | e2, e5 | ∅ | e2, e5 | e2, e5 | PASS |
| interest without permission | ∅ | ∅ | ∅ | ∅ | PASS |
| wrong purpose | ∅ | ∅ | ∅ | ∅ | PASS |
| missing capability | ∅ | ∅ | ∅ | ∅ | PASS |
| revoked, no replay delivery | ∅ | ∅ | ∅ | ∅ | PASS |
| ordinary addressed buyer | e2, e5 | e2, e5 | e2, e5 | e2, e5 | PASS |
| expiry boundary | ∅ | ∅ | ∅ | ∅ | PASS |
| future event withheld | e2 | ∅ | e2 | e2 | PASS |

**Observed:** direct-address 6/9; relationship-aware linear 9/9; indexed graph
9/9; exact duplicate/reordered graph replay 9/9; conflicting same-ID payload
rejected. These are fixture assertions, not performance or security claims
about production Atlas.

### Failed first iteration, preserved

The initial run matched 6/7 for each enriched projection and 4/7 for the
direct-address baseline. It incorrectly returned e2 for the wrong-purpose
buyer scenario: the event listed permitted actors and purposes separately, and
the predicate tested both lists independently. That implicitly created an
unintended Cartesian product of authority. The revised test binds actor and
purpose in a single grant and adds expiry/future-event cases and conflict
rejection. This is a synthetic model defect, not a discovered Atlas
vulnerability. The negative result is retained rather than silently erased.

## Reproduce

Copy the following into a disposable `experiment.mjs` and run
`node experiment.mjs` (no dependencies, no network, no repository modules).
The function was evaluated in an isolated JavaScript tool session on
2026-12-12; Node CLI and repository CI were not executed. The expected counts
are in the final assertion.

```js
function experiment() {
 const events = [
  {id:"e1",thread:"design",seq:1,to:["lead"],relations:["topic:roof"],grants:["apprentice:training","lead:training"]},
  {id:"e2",thread:"quote",seq:2,to:["buyer"],relations:["mentions:supplier-a","topic:roof"],grants:["buyer:procurement","procurement-agent:procurement","apprentice:training"]},
  {id:"e3",thread:"debrief",seq:3,to:["lead"],relations:["topic:roof"],grants:["lead:training"]},
  {id:"e4",thread:"design",seq:4,to:["lead"],relations:["topic:roof"],grants:["apprentice:training","lead:training"],prior:"e1"},
  {id:"e5",thread:"quote",seq:5,to:["buyer"],relations:["mentions:supplier-a"],grants:["buyer:procurement","procurement-agent:procurement"],prior:"e2"},
  {id:"e6",thread:"design",seq:6,to:["apprentice"],relations:["topic:roof"],grants:["apprentice:training"]}
 ];
 const rules = [
  {actor:"apprentice",edge:"topic:roof",purpose:"training",capability:"observe",from:1,until:4},
  {actor:"procurement-agent",edge:"mentions:supplier-a",purpose:"procurement",capability:"observe",from:1,until:7},
  {actor:"outsider",edge:"topic:roof",purpose:"training",capability:"observe",from:1,until:7},
  {actor:"buyer",edge:"mentions:supplier-a",purpose:"training",capability:"observe",from:1,until:7},
  {actor:"lead",edge:"topic:roof",purpose:"training",from:1,until:7},
  {actor:"buyer",edge:"mentions:supplier-a",purpose:"procurement",capability:"observe",from:1,until:7}
 ];
 const permitted=(e,r,at)=>r.capability==="observe" && r.from<=e.seq && e.seq<r.until && e.seq<=at && r.from<=at && at<r.until && e.grants.includes(`${r.actor}:${r.purpose}`);
 const order=es=>es.map(e=>e.id).sort();
 function direct(r,at){return order(events.filter(e=>e.to.includes(r.actor)&&permitted(e,r,at)));}
 function linear(r,at){return order(events.filter(e=>e.relations.includes(r.edge)&&permitted(e,r,at)));}
 function graph(r,at,input=events){
   const byId=new Map(), adjacency=new Map();
   for(const e of input){
     if(byId.has(e.id)&&JSON.stringify(byId.get(e.id))!==JSON.stringify(e)) throw Error("conflicting id");
     byId.set(e.id,e);
     for(const relation of e.relations){
       if(!adjacency.has(relation)) adjacency.set(relation,new Set());
       adjacency.get(relation).add(e.id);
     }
   }
   return order([...(adjacency.get(r.edge)||[])].map(id=>byId.get(id)).filter(e=>permitted(e,r,at)));
 }
 const cases=[
  ["cross-thread apprentice",0,3,["e1","e2"]],
  ["supplier interest",1,5,["e2","e5"]],
  ["interest without permission",2,3,[]],
  ["wrong purpose",3,5,[]],
  ["missing capability",4,3,[]],
  ["revoked, no replay delivery",0,6,[]],
  ["ordinary addressed buyer",5,5,["e2","e5"]],
  ["expiry boundary",0,4,[]],
  ["future event withheld",1,2,["e2"]]
 ];
 const same=(x,y)=>JSON.stringify(x)===JSON.stringify(y);
 const results=cases.map(([name,i,at,expected])=>{
  const r=rules[i], a=direct(r,at), b=linear(r,at), c=graph(r,at), replay=graph(r,at,[...events].reverse().concat(events));
  return {name,expected,direct:a,linear:b,graph:c,graphExpected:same(c,expected),linearExpected:same(b,expected),stableDuplicateReplay:same(c,replay),directExpected:same(a,expected)};
 });
 let conflictRejected=false;
 try { graph(rules[0],3,[...events,{...events[0],grants:["outsider:training"]}]); } catch(e){ conflictRejected=e.message==="conflicting id"; }
 return {results,counts:{cases:results.length,directMatches:results.filter(r=>r.directExpected).length,linearMatches:results.filter(r=>r.linearExpected).length,graphMatches:results.filter(r=>r.graphExpected).length,stableDuplicateReplay:results.filter(r=>r.stableDuplicateReplay).length,conflictRejected}};
}
const result = experiment();
console.log(JSON.stringify(result, null, 2));
const expected = {cases:9,directMatches:6,linearMatches:9,graphMatches:9,
  stableDuplicateReplay:9,conflictRejected:true};
if (JSON.stringify(result.counts) !== JSON.stringify(expected)) {
  throw Error("Unexpected experiment result");
}
```

## Gauntlet: provisional evidence only

| Gate | Observation / limitation |
|---|---|
| Removability | The indexed graph can be removed in this fixture; a linear relation-aware projection returns the same results. |
| Regeneration | Event identities, typed edges, observation capability, purpose and access grants regenerate the projection in these cases. |
| Independent rediscovery | Not tested: one experiment author, shared predicate. |
| Universality | Not tested: invented trades communication cases only. |
| Irreducible responsibility | Not established. A rule still represents interest, purpose and a bounded capability; no evidence yet that it must have its own independent policy identity. |

The result favours **projection, not a second truth owner**, within the
tested envelope. It neither rejects a graph index for practical query
efficiency nor disproves a distinct subscription policy. It does not test
transitive traversal, ordering semantics, event corrections, real-world
responsibility changes, multi-tenant access controls, notification delivery,
performance, or independent rediscovery.

## Next start / falsifier

On a future explicitly approved observational communications extension, use
consented redacted or fully synthetic events to capture one real counterexample
where a capability/purpose/relationship policy cannot express lawful
recipient selection, revocation, or continuity without an additional
independent responsibility. Compare a metadata-equivalent linear baseline,
record disagreement and typed absence, and re-run the Five-Gate Gauntlet.
If no such case emerges, retain the projection interpretation; do not
manufacture a primitive for symmetry. No production access or delivery is
required for this evidence slice.

## Stewardship boundary

One append-only evidence document. No changes to the seed register, existing
doctrine, truth owners, permissions, routes, existing subscriptions, database,
spending, deployment or source bridge. No automatic promotion or merge.
Rollback: discard the draft branch or revert this documentation commit if
later merged; original seed evidence remains intact.
