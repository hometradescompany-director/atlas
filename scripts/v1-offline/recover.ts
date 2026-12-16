// Child process for the offline integration suite. Rehydrate one exported
// fixture prefix in a fresh journal. Input is test data on stdin only.
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { handoff } from "./handoff.ts";
import { baseline, scenario } from "./lifecycle.ts";

const root = process.env.SWARM_DIST;
if (!root) throw Error("Missing compiled Swarm directory");
const url = (path: string) => pathToFileURL(resolve(root, path)).href;
const { InMemoryEventJournal } = await import(url("events/journal.js"));
const { recoverResidence } = await import(url("query/residence-recovery.js"));

async function reconstruct() {
  const journal = new InMemoryEventJournal();
  try {
    const input: unknown = JSON.parse(readFileSync(0, "utf8"));
    if (!Array.isArray(input) || input.length > 5)
      return { state: "invalid-export" };
    for (const row of input) {
      if (row?.residenceId !== scenario.residenceId)
        return { state: "wrong-residence" };
      await journal.append(row);
    }
  } catch {
    return { state: "invalid-export" };
  }
  const inspect = () =>
    recoverResidence(journal, scenario.residenceId, "2026-01-01T00:01:00.000Z");
  const before = await inspect();
  if (!before.found && before.absence.kind !== "cannot_be_located")
    return { state: before.absence.kind };
  const response = await handoff(baseline, journal);
  if (!response.ok) return { state: response.reason };
  const after = await inspect();
  if (!after.found || after.residence.status !== "departed")
    return { state: "incomplete" };
  return {
    state: after.residence.status,
    previous: before.found ? before.residence.status : before.absence.kind,
    appended: response.appended,
    ids: after.timeline.map((e: { eventId: string }) => e.eventId),
    digest: response.receipt.digest,
  };
}
console.log(JSON.stringify(await reconstruct()));
