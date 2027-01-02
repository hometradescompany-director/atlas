# Resource continuity envelope — synthetic incubation evidence

Date: 2026-12-12. Seed: `seed.google-cloud-incubation`.
Status: **deferred / offline research only**. Base: [4b3678ca](https://github.com/hometradescompany-director/atlas/commit/4b3678ca8ccd3d8d13b1e774f711e70e0f6ad07a).
No cloud activation, spending, resource allocation, production access, or human
financial decision is authorised by this document.

## Question

Can a resource envelope preserve the ability to finish, exit and resume a
productive process, rather than merely checking whether its next action looks
affordable? A positive balance is not sufficient evidence of productive
capacity. Credit, cash and time are distinct, non-fungible dimensions.

## Source evidence and existing owners

- [August bounded incubation directive](https://github.com/hometradescompany-director/atlas/blob/4b3678ca8ccd3d8d13b1e774f711e70e0f6ad07a/mem/changes/POST-PR5-GOOGLE-CLOUD-SEED-INCUBATION-2026-08-18.md):
  verified balance, eligibility, expiry, fallback, cutoff, explicit authorisation,
  preservation/export and shutdown before exhaustion.
- [September harness](https://github.com/hometradescompany-director/atlas/blob/4b3678ca8ccd3d8d13b1e774f711e70e0f6ad07a/docs/integration/google-cloud-promo-incubation-harness-2026-09-15.md):
  explicitly reserves export/shutdown at 10% in the illustrative campaign;
  no execution authority. Existing owner, not replaced.
- [Incubation planner](https://github.com/hometradescompany-director/atlas/blob/4b3678ca8ccd3d8d13b1e774f711e70e0f6ad07a/src/modules/cloud/incubation.ts):
  already constructs a six-stage envelope with export/shutdown, human review,
  and eligibility/expiry gates. Its stage weighting is a planning allocation,
  not a demonstrated transactional reservation mechanism.
- [Cloud budget assessor](https://github.com/hometradescompany-director/atlas/blob/4b3678ca8ccd3d8d13b1e774f711e70e0f6ad07a/src/modules/cloud/budgets.ts) and
  [runtime enforcement](https://github.com/hometradescompany-director/atlas/blob/4b3678ca8ccd3d8d13b1e774f711e70e0f6ad07a/src/modules/cloud/lib/enforcement.server.ts):
  existing per-action ceilings, daily/monthly budgets, service gates, snapshot
  and optimistic accrual. The experiment below does not execute or audit these
  modules or establish a production defect.
- [C20 Economic Gradient Stewardship](https://github.com/hometradescompany-director/atlas/blob/4b3678ca8ccd3d8d13b1e774f711e70e0f6ad07a/mem/doctrine/economic-gradient-stewardship.md):
  protect a functional floor and meaningful ladder, separate wealth from authority.
  This is an analogy for continuity, not an extension of C20's commercial
  authority or an assertion that it owns resource allocation.
- [Canonical seed register](https://github.com/hometradescompany-director/atlas/blob/4b3678ca8ccd3d8d13b1e774f711e70e0f6ad07a/src/modules/holonarchy/seeds/register.ts):
  Google Cloud seed is deferred with no runtime ceiling; execution and spend
  remain independently gated despite the presence of implementation.
- [Research economics](https://github.com/hometradescompany-director/atlas/blob/4b3678ca8ccd3d8d13b1e774f711e70e0f6ad07a/src/modules/epistemic-middleware/lib/economics.ts):
  preservation can be cheap, consequential ratification expensive. Not every
  candidate warrants an active campaign.

## Hypothesis: preserve the next start

For every non-fungible resource dimension, a discretionary job can only be
considered if the verified available amount minus outstanding reservations
minus the conservative demand is at least the separately established continuity
floor. A missing dimension is unknown, not zero. A time-limited credit job also
has to finish and leave enough time for exit before expiry.

Separate **admit for planning** from authority to execute. An admissible
simulation cannot authorise any real purchase, cloud call, credential, deployment,
or task. A floor belongs to its accountable resource owner. The fixture's floors
are invented, not a universal percentage, not personal financial advice, and
not derived from any human financial information.

A settled actual cost reduces available inventory; confirmed unused reservation
can be released. A duplicate receipt must not debit twice. A conflicting
receipt or an actual cost greater than the reservation requires reconciliation.
The synthetic lifecycle conservatively freezes new reservations after a
confirmed overrun; it does not pretend the reserved estimate covers the actual
liability. An unconfirmed release keeps the original reservation held.

## Experiment

The fixture uses integer illustrative units of promotional credit, independent
cash and sequential work minutes. The simple balance-only comparator sees only
the nominal credit amount. It is a deliberately weak baseline, **not the
existing Atlas budget implementation**. All cases are invented and local.
Unknown inputs are withheld; a known infeasible action is deferred. No resources
are created or consumed by the simulated reservation transitions.

### Admission scenarios

| Scenario | Expected | Credit-only | Continuity-aware |
|---|---|---|---|
| ordinary feasible | admit | admit | admit |
| looks affordable but breaches exit floor | defer | admit | defer |
| cash floor intact | defer | admit | defer |
| time is scarce despite credit | defer | admit | defer |
| expiry before export | defer | admit | defer |
| unknown cost | withhold | admit | withhold |
| unverified inventory | withhold | admit | withhold |
| outstanding reservations | defer | admit | defer |
| exact floor preserved | admit | admit | admit |
| zero-credit local route, promotion expired | admit | admit | admit |
| unknown reserved amount | withhold | admit | withhold |
| already below continuity floor | defer | admit | defer |
| expiry at export boundary | defer | admit | defer |
| queued time exceeds wall deadline | defer | admit | defer |

Observed: 3/14 versus 14/14.
In particular the zero-credit local route is eligible in the fixture because
it consumes neither credit nor cash, and it has its own sufficient time. Real
local hardware, electricity, availability, data access and authorisation
would have to be verified separately. Local does not mean free.

### Reservation / settlement scenarios

| Scenario | Expected | Observed |
|---|---|---|
| first reservation | held | held |
| duplicate reservation | duplicate | duplicate |
| conflicting reservation | conflict | conflict |
| second would cross floor | defer | defer |
| unconfirmed settlement retains reservation | reconcile_hold | reconcile_hold |
| still blocked while unsettled | defer | defer |
| confirmed partial use releases unused | settled | settled |
| duplicate settlement | duplicate | duplicate |
| conflicting settlement | conflict | conflict |
| second now feasible | held | held |
| above reservation keeps reconciliation hold | reconcile_hold | reconcile_hold |
| overrun freezes new reservations | withhold | withhold |

Observed: 12/12.
Final outstanding reservation: `credit=40, cash=0, minutes=20`; actual
reported credit consumption of 41 on the second job remains **unreconciled**,
not a successful settlement. New reservations are frozen in this fixture.

### Iteration and caveats

The first run matched 13/13 admission and 10/10 lifecycle expectations, but
inspection exposed three omitted adversarial conditions: queued work consuming
the expiry window, a conflicting replay of a settled receipt, and a confirmed
overrun that could understate liabilities while subsequent jobs were admitted.
The revised fixture includes all three. This is a strengthened scenario set,
not evidence that the initial run exercised or passed those conditions.

Minutes model serial work; wall-clock expiry is evaluated conservatively with
queued minutes plus exit allowance. Parallel scheduling, time passage between
decisions, dynamic snapshots, cancellation, replenishing resources, distributed
concurrency, funding sources, provider-side reconciliation, and recovery from
a reconciliation freeze are not implemented. This experiment is not a security
or budget guarantee. It is a single-owner conceptual pressure test.

## Reproduce

Copy the following into a disposable `experiment.mjs` and run
`node experiment.mjs`. No repository modules or packages are necessary.
The function was evaluated in an isolated JavaScript tool session; the Node
CLI and repository CI were not executed. All scenario expectations appear
in the fixture.

```js
function experiment(){
 const dimensions=["credit","cash","minutes"];
 const base={available:{credit:100,cash:10,minutes:60},floor:{credit:10,cash:10,minutes:15},reserved:{credit:0,cash:0,minutes:0},verified:true,expiresInMinutes:60};
 const task={credit:20,cash:0,minutes:20};
 const valid=x=>dimensions.every(k=>Number.isSafeInteger(x?.[k])&&x[k]>=0);
 const scalar=(s,j)=>Number.isFinite(j.credit)&&j.credit>=0&&j.credit<=s.available.credit?"admit":"defer";
 function assess(s,j){
  if(!s.verified||!valid(s.available)||!valid(s.floor)||!valid(s.reserved)||!valid(j)||!Number.isSafeInteger(s.expiresInMinutes)||s.expiresInMinutes<0)return "withhold";
  if(j.credit>0&&s.reserved.minutes+j.minutes+s.floor.minutes>=s.expiresInMinutes)return "defer";
  return dimensions.every(k=>s.available[k]-s.reserved[k]-j[k]>=s.floor[k])?"admit":"defer";
 }
 const cases=[
  ["ordinary feasible",base,task,"admit"],
  ["looks affordable but breaches exit floor",base,{...task,credit:95},"defer"],
  ["cash floor intact",base,{...task,cash:1},"defer"],
  ["time is scarce despite credit",base,{...task,minutes:50},"defer"],
  ["expiry before export", {...base,expiresInMinutes:30},task,"defer"],
  ["unknown cost",{...base},{credit:20,cash:0},"withhold"],
  ["unverified inventory",{...base,verified:false},task,"withhold"],
  ["outstanding reservations",{...base,reserved:{credit:75,cash:0,minutes:0}},task,"defer"],
  ["exact floor preserved",base,{credit:90,cash:0,minutes:44},"admit"],
  ["zero-credit local route, promotion expired",{...base,available:{credit:0,cash:10,minutes:60},floor:{credit:0,cash:10,minutes:15},expiresInMinutes:0},{credit:0,cash:0,minutes:20},"admit"],
  ["unknown reserved amount",{...base,reserved:{credit:0,cash:0}},task,"withhold"],
  ["already below continuity floor",{...base,available:{credit:100,cash:8,minutes:60}},task,"defer"],
  ["expiry at export boundary",{...base,expiresInMinutes:35},task,"defer"],
  ["queued time exceeds wall deadline",{...base,available:{...base.available,minutes:100},reserved:{credit:0,cash:0,minutes:30}},task,"defer"]
 ];
 const results=cases.map(([name,s,j,expected])=>({name,expected,scalar:scalar(s,j),continuity:assess(s,j)}));
 // Sequential single-owner model, not a distributed transaction.
 const state={...base,reserved:{...base.reserved},available:{...base.available}};
 const jobs=new Map();
 let reconciliationRequired=false;
 function reserve(id,j){
  const existing=jobs.get(id);
  if(existing)return JSON.stringify(existing.j)===JSON.stringify(j)?"duplicate":"conflict";
  if(reconciliationRequired)return "withhold";
  const verdict=assess(state,j);
  if(verdict!=="admit")return verdict;
  jobs.set(id,{j:{...j},status:"held"});
  dimensions.forEach(k=>state.reserved[k]+=j[k]);
  return "held";
 }
 function settle(id,actual,confirmed){
  const entry=jobs.get(id);
  if(!entry)return "unknown";
  if(entry.status!=="held")return confirmed&&valid(actual)&&dimensions.every(k=>actual[k]===entry.actual[k])?"duplicate":"conflict";
  if(!confirmed||!valid(actual))return "reconcile_hold";
  if(dimensions.some(k=>actual[k]>entry.j[k])){reconciliationRequired=true;return "reconcile_hold";}
  dimensions.forEach(k=>{state.reserved[k]-=entry.j[k];state.available[k]-=actual[k]});
  entry.status="settled"; entry.actual={...actual};
  return "settled";
 }
 const large={credit:60,cash:0,minutes:20};
 const other={credit:40,cash:0,minutes:20};
 const checks=[
  ["first reservation",reserve("a",large),"held"],
  ["duplicate reservation",reserve("a",large),"duplicate"],
  ["conflicting reservation",reserve("a",other),"conflict"],
  ["second would cross floor",reserve("b",other),"defer"],
  ["unconfirmed settlement retains reservation",settle("a",{credit:0,cash:0,minutes:0},false),"reconcile_hold"],
  ["still blocked while unsettled",reserve("b",other),"defer"],
  ["confirmed partial use releases unused",settle("a",{credit:25,cash:0,minutes:10},true),"settled"],
  ["duplicate settlement",settle("a",{credit:25,cash:0,minutes:10},true),"duplicate"],
  ["conflicting settlement",settle("a",{credit:24,cash:0,minutes:10},true),"conflict"],
  ["second now feasible",reserve("b",other),"held"],
  ["above reservation keeps reconciliation hold",settle("b",{credit:41,cash:0,minutes:10},true),"reconcile_hold"],
  ["overrun freezes new reservations",reserve("c",{credit:1,cash:0,minutes:1}),"withhold"]
 ].map(([name,got,expected])=>({name,got,expected}));
 return {results,checks,final:{available:state.available,reserved:state.reserved,reconciliationRequired},counts:{cases:results.length,scalarMatches:results.filter(x=>x.scalar===x.expected).length,continuityMatches:results.filter(x=>x.continuity===x.expected).length,lifecycleMatches:checks.filter(x=>x.got===x.expected).length,lifecycleCases:checks.length}};
}
const result = experiment();
console.log(JSON.stringify(result, null, 2));
if (result.counts.cases !== 14 ||
    result.counts.scalarMatches !== 3 ||
    result.counts.continuityMatches !== 14 ||
    result.counts.lifecycleCases !== 12 ||
    result.counts.lifecycleMatches !== 12 ||
    result.final.reconciliationRequired !== true) {
  throw Error("Unexpected experiment result");
}
```

## Falsifier and next start

The candidate is *a projection over existing resource and stewardship policy*,
not a new primitive, common currency, economic mandate or billing system.
Try to reproduce these obligations using existing budget, quota, time, and
receipt ownership rather than adding a second truth store. A meaningful next
test would compare the real pure budget/incubation functions with controlled
synthetic reservations under changing evidence, without provider access.
Challenge reservation ownership, whether a floor can be verified, serial versus
parallel deadline handling, and how explicit refusal releases allocations only
when non-consumption is evidenced. Do not promote until independent review and
a realistic counterexample establish an actual uncovered responsibility.

The resource envelope concerns the ability to begin again; an idle or deferred
task may be a legitimate outcome, not failure. Do not equate productivity with
human worth.

## Stewardship boundary

One additive evidence document: no changes to code, doctrine, guards, registry,
budgets, permissions, schema, provider, billing, deployment, scheduling or
promotion standing. No actual cloud services or personal finances inspected.
Rollback: discard the draft branch or revert this document if later merged.
