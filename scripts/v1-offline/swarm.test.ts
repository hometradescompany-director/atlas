import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { handoff } from "./handoff.ts";
// Optional integration test. Point SWARM_DIST at a trusted, locally compiled
// Swarm Home Hub checkout. Missing code must fail this run, never silently skip.
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { test } from "node:test";
import { baseline, run, replay, scenario } from "./lifecycle.ts";

const root = process.env.SWARM_DIST;
if (!root) throw new Error("Set SWARM_DIST to the compiled Swarm directory");
const moduleUrl = (relative: string) =>
  pathToFileURL(resolve(root, relative)).href;
const { InMemoryEventJournal, HabitatCapacityConflict } = await import(
  moduleUrl("events/journal.js")
);
const { projectResidence } = await import(moduleUrl("projection/residence.js"));
const { projectResidenceTimeline } = await import(
  moduleUrl("query/residence-timeline.js")
);

const result = run(baseline);
assert.ok(result.ok);
const rows = result.events.filter((e) => e.type.startsWith("swarm.residence."));
const statuses = ["requested", "admitted", "resting", "ready", "departed"];

test("Swarm projects Atlas fixture history at every handoff", async () => {
  const journal = new InMemoryEventJournal();
  for (const [i, row] of rows.entries()) {
    await journal.append(row, { expectedLastEventId: row.previousEventId });
    const history = await journal.eventsForResidence(scenario.residenceId);
    const snapshot = projectResidence(history);
    assert.equal(snapshot.status, statuses[i]);
    assert.equal(snapshot.version, i + 1);
    assert.equal(snapshot.lastEventId, row.id);
    assert.equal(snapshot.agentIdentityRef, scenario.subject);
    assert.equal(snapshot.habitatId, scenario.environment);
    assert.equal("allowed" in snapshot, false);
    const timeline = projectResidenceTimeline(history);
    assert.deepEqual(
      timeline.map((item: { status: string }) => item.status),
      statuses.slice(0, i + 1),
    );
    assert.deepEqual(timeline[i].evidenceReceiptIds, row.evidenceReceiptIds);
  }
  const history = await journal.eventsForResidence(scenario.residenceId);
  assert.deepEqual(
    replay(baseline, [
      ...result.events.slice(0, 2),
      ...history,
      result.events.at(-1),
    ]),
    result,
  );
});

test("stale, duplicate and broken writes leave the journal unchanged", async () => {
  const journal = new InMemoryEventJournal();
  await journal.append(rows[0]);
  await assert.rejects(journal.append(rows[0]), /duplicate event id/);
  await assert.rejects(
    journal.append(rows[1], { expectedLastEventId: null }),
    /stale residence/,
  );
  await assert.rejects(
    journal.append({ ...rows[1], previousEventId: null }),
    /predecessor mismatch/,
  );
  await assert.rejects(
    journal.append({ ...rows[1], observedAt: baseline.decision!.decided_at }),
    /backward/,
  );
  assert.deepEqual(await journal.allEvents(), [rows[0]]);
});

test("projection rejects altered identity, habitat and impossible transitions", () => {
  for (const field of [
    "agentIdentityRef",
    "habitatId",
    "residenceId",
    "previousEventId",
  ])
    assert.throws(
      () => projectResidence([rows[0], { ...rows[1], [field]: "other" }]),
      /identity|identities|predecessor/,
    );
  assert.throws(
    () =>
      projectResidence([rows[0], { ...rows[3], previousEventId: rows[0].id }]),
    /invalid residence transition/,
  );
});

test("capacity conflict is recoverable only after the first occupant departs", async () => {
  const journal = new InMemoryEventJournal();
  const second = rows.slice(0, 2).map((e, i) => ({
    ...e,
    id: "other:" + i,
    residenceId: "other",
    agentIdentityRef: "synthetic:v1:002",
    actorRef: i === 0 ? "synthetic:v1:002" : scenario.receiver,
    previousEventId: i === 0 ? null : "other:0",
    evidenceReceiptIds: ["other:receipt:" + i],
    ...(i === 1 ? { authorityRef: "fixture:decision:002" } : {}),
  }));
  await journal.append(rows[0]);
  await journal.append(rows[1], {
    expectedLastEventId: rows[0].id,
    habitatCapacity: 1,
  });
  await journal.append(second[0]);
  const expectation = { expectedLastEventId: second[0].id, habitatCapacity: 1 };
  await assert.rejects(
    journal.append(second[1], expectation),
    HabitatCapacityConflict,
  );
  assert.equal(
    projectResidence(await journal.eventsForResidence("other")).status,
    "requested",
  );
  for (const row of rows.slice(2)) await journal.append(row);
  const afterDeparture = new Date(
    Date.parse(rows.at(-1)!.observedAt) + 1000,
  ).toISOString();
  await journal.append(
    { ...second[1], occurredAt: afterDeparture, observedAt: afterDeparture },
    expectation,
  );
  assert.equal(
    projectResidence(await journal.eventsForResidence("other")).status,
    "admitted",
  );
});

test("lost confirmation at every write resumes exactly once from durable history", async () => {
  for (let stop = 1; stop <= rows.length; stop++) {
    const journal = new InMemoryEventJournal();
    let writes = 0;
    const interrupted = await handoff(baseline, {
      eventsForResidence: (id) => journal.eventsForResidence(id),
      async append(row, guard) {
        await journal.append(row, guard);
        if (++writes === stop) throw Error("lost confirmation");
      },
    });
    assert.deepEqual(interrupted, { ok: false, reason: "unconfirmed" });
    assert.equal((await journal.allEvents()).length, stop);
    assert.deepEqual(await handoff(baseline, journal), {
      ok: true,
      appended: rows.length - stop,
      receipt: result.receipt,
    });
    assert.deepEqual(await handoff(baseline, journal), {
      ok: true,
      appended: 0,
      receipt: result.receipt,
    });
    assert.deepEqual(await journal.allEvents(), rows);
  }
});

test("a false acknowledgement cannot produce a handoff receipt", async () => {
  let attempts = 0;
  const response = await handoff(baseline, {
    async eventsForResidence() {
      return [];
    },
    async append() {
      attempts++;
    },
  });
  assert.equal(attempts, 1);
  assert.deepEqual(response, { ok: false, reason: "conflicting-history" });
});

test("conflicting history prevents any further writes", async () => {
  const journal = new InMemoryEventJournal();
  await journal.append({ ...rows[0], actorRef: "other" });
  assert.deepEqual(await handoff(baseline, journal), {
    ok: false,
    reason: "conflicting-history",
  });
  assert.equal((await journal.allEvents()).length, 1);
});

test("a previously successful handoff cannot bypass a withdrawn decision", async () => {
  const journal = new InMemoryEventJournal();
  assert.ok((await handoff(baseline, journal)).ok);
  assert.deepEqual(await handoff({ ...baseline, decision: null }, journal), {
    ok: false,
    reason: "missing-authority",
  });
  assert.deepEqual(await journal.allEvents(), rows);
});

test("simultaneous senders cannot duplicate a residence", async () => {
  const journal = new InMemoryEventJournal();
  const attempts = await Promise.all([
    handoff(baseline, journal),
    handoff(baseline, journal),
  ]);
  assert.equal(attempts.filter((a) => a.ok).length, 1);
  assert.deepEqual(await journal.allEvents(), rows);
  assert.deepEqual(await handoff(baseline, journal), {
    ok: true,
    appended: 0,
    receipt: result.receipt,
  });
});

test("occupied habitat blocks admission and withholds final evidence", async () => {
  const journal = new InMemoryEventJournal();
  for (const [index, row] of rows.slice(0, 2).entries()) {
    await journal.append({
      ...row,
      id: "occupied:" + index,
      residenceId: "occupied",
      agentIdentityRef: "synthetic:v1:002",
      previousEventId: index ? "occupied:0" : null,
    });
  }
  assert.deepEqual(await handoff(baseline, journal), {
    ok: false,
    reason: "capacity",
  });
  assert.deepEqual(await journal.eventsForResidence(scenario.residenceId), [
    rows[0],
  ]);
});

function restart(input: string) {
  const stdout = execFileSync(
    process.execPath,
    [fileURLToPath(new URL("./recover.ts", import.meta.url))],
    {
      input,
      encoding: "utf8",
      timeout: 10000,
      env: { SWARM_DIST: root },
    },
  );
  return JSON.parse(stdout);
}

test("fresh processes rehydrate every prefix including typed absence and terminal replay", async () => {
  const original = new InMemoryEventJournal();
  for (let i = 0; i <= rows.length; i++) {
    const exported = JSON.stringify(
      await original.eventsForResidence(scenario.residenceId),
    );
    assert.deepEqual(restart(exported), {
      previous: i ? statuses[i - 1] : "cannot_be_located",
      state: "departed",
      appended: rows.length - i,
      ids: rows.map((r) => r.id),
      digest: result.receipt.digest,
    });
    if (i < rows.length) await original.append(rows[i]);
  }
});

test("recovery distinguishes damaged data, wrong residence and impossible history", () => {
  assert.deepEqual(restart(JSON.stringify(rows).slice(0, -1)), {
    state: "invalid-export",
  });
  assert.deepEqual(restart(JSON.stringify([rows[0], rows[0]])), {
    state: "invalid-export",
  });
  assert.deepEqual(
    restart(JSON.stringify([{ ...rows[0], residenceId: "other" }])),
    { state: "wrong-residence" },
  );
  assert.deepEqual(
    restart(
      JSON.stringify([rows[0], { ...rows[1], type: "swarm.residence.ready" }]),
    ),
    { state: "corrupted" },
  );
});

test("a projectable history can still contradict the Atlas evidence", () => {
  const changed = rows.map((row, i) =>
    i === 2 ? { ...row, evidenceReceiptIds: ["other"] } : row,
  );
  assert.deepEqual(restart(JSON.stringify(changed)), {
    state: "conflicting-history",
  });
});
