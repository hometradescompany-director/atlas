import assert from "node:assert/strict";
import { test } from "node:test";
import {
  baseline,
  replay,
  run,
  scenario,
  type Conditions,
} from "./lifecycle.ts";

const result = run(baseline);
assert.ok(result.ok);
const { events, receipt } = result;

test("one synthetic residence with a stable, non-authoritative receipt", () => {
  assert.deepEqual(
    events.map((e) => e.type),
    [
      "identity.declared",
      "authority.evaluated",
      "swarm.residence.requested",
      "swarm.residence.admitted",
      "swarm.residence.rested",
      "swarm.residence.ready",
      "swarm.residence.departed",
      "evidence.recorded",
    ],
  );
  assert.deepEqual(run(baseline), result);
  assert.equal(receipt.count, 8);
  assert.equal(receipt.authoritative, false);
  assert.equal(receipt.lastEventId, events.at(-1)?.id);
  assert.equal(
    receipt.digest,
    "e904e97cfb0580c5034197656fb4afe3cc57aaa27a2259e096394a0d5a3a851d",
  );
  assert.equal(events[1].request?.subject_ref, scenario.subject);
  assert.equal(events[1].decision?.action, "swarm.residence.enter");
  assert.equal(events[2].previousEventId, null);
  assert.equal(events[3].authorityRef, events[1].decision?.authority_ref);
  for (const [i, row] of events.entries()) {
    assert.equal(row.causationId, events[i - 1]?.id ?? null);
    assert.equal(row.correlationId, receipt.correlationId);
    assert.equal(row.agentIdentityRef, scenario.subject);
    assert.ok(row.actorRef && row.source && row.evidenceReceiptIds.length);
    assert.equal(new Date(row.occurredAt).toISOString(), row.observedAt);
    if (i) assert.ok(row.occurredAt > events[i - 1].occurredAt);
  }
});

const cases: [string, Partial<Conditions>, string][] = [
  ...scenario.roles.map((actor): [string, Partial<Conditions>, string] => [
    actor,
    { actor },
    "unauthorized-actor",
  ]),
  ["absent receiver", { receiver: null }, "missing-receiver"],
  ["wrong receiver", { receiver: "elsewhere" }, "wrong-receiver"],
  ["no decision", { decision: null }, "missing-authority"],
  ["denial", { decision: { ...baseline.decision!, allowed: false } }, "denied"],
];
for (const [name, changes, reason] of cases) {
  test("refuses " + name + " even with a recorded success", () => {
    const input = { ...baseline, ...changes };
    assert.deepEqual(run(input), { ok: false, reason });
    assert.deepEqual(replay(input, events), { ok: false, reason });
  });
}

for (const key of Object.keys(baseline.decision!).filter(
  (k) => k !== "allowed",
)) {
  test("binds decision field " + key, () => {
    const decision = { ...baseline.decision!, [key]: "replacement" };
    assert.deepEqual(run({ ...baseline, decision }), {
      ok: false,
      reason: "invalid-decision",
    });
  });
}

test("every interrupted prefix refuses completion and safely replays on retry", () => {
  for (let n = 0; n < events.length; n++) {
    const prefix = events.slice(0, n);
    assert.deepEqual(replay(baseline, prefix), {
      ok: false,
      reason: "incomplete",
    });
    assert.deepEqual(replay(baseline, [...prefix, ...events]), result);
  }
  assert.deepEqual(replay(baseline, [...events, ...events]), result);
});

test("refuses malformed, reordered and unexpected events", () => {
  for (const value of [null, 1, [], {}, { id: 42 }])
    assert.deepEqual(replay(baseline, [value]), {
      ok: false,
      reason: "invalid-event",
    });
  for (let i = 1; i < events.length; i++) {
    const history = [...events];
    [history[i - 1], history[i]] = [history[i], history[i - 1]];
    assert.deepEqual(replay(baseline, history), {
      ok: false,
      reason: "out-of-order",
    });
  }
  assert.deepEqual(replay(baseline, [...events, { id: "extra" }]), {
    ok: false,
    reason: "out-of-order",
  });
});

test("every event field is checked, including duplicate contradictions", () => {
  for (const [i, event] of events.entries()) {
    for (const key of Object.keys(event)) {
      const changed = { ...event, [key]: "changed" };
      const history = [...events];
      history[i] = changed;
      assert.equal(replay(baseline, history).ok, false);
      assert.equal(replay(baseline, [...events, changed]).ok, false);
    }
  }
});

test("JSON round trips never retain mutable input references", () => {
  const copy = JSON.parse(JSON.stringify(events));
  const rebuilt = replay(baseline, copy);
  assert.ok(rebuilt.ok);
  copy[1].decision.allowed = false;
  copy[2].evidenceReceiptIds.pop();
  assert.deepEqual(rebuilt, result);
  assert.deepEqual(replay(baseline, copy), {
    ok: false,
    reason: "conflicting-evidence",
  });
  for (const value of [
    rebuilt,
    rebuilt.receipt,
    rebuilt.events,
    ...rebuilt.events,
    rebuilt.events[1].decision,
    rebuilt.events[1].request,
    ...events.map((e) => e.evidenceReceiptIds),
  ])
    assert.ok(Object.isFrozen(value));
});
