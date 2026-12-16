import { isDeepStrictEqual } from "node:util";
import { run, type Conditions } from "./lifecycle.ts";

type Success = Extract<ReturnType<typeof run>, { ok: true }>;
type Row = Success["events"][number];

// Test-only port for Swarm's InMemoryEventJournal. The receiver owns
// ordering, atomic compare-and-append and capacity. No transport here.
interface Journal {
  eventsForResidence(id: string): Promise<readonly unknown[]>;
  append(
    row: Row,
    expectation: {
      expectedLastEventId: string | null;
      habitatCapacity?: number;
    },
  ): Promise<void>;
}

export async function handoff(input: Conditions, journal: Journal) {
  const result = run(input);
  if (!result.ok) return result;
  const id = result.scenario.residenceId;
  const rows = result.events.filter((row) =>
    row.type.startsWith("swarm.residence."),
  );
  const conflict = { ok: false, reason: "conflicting-history" } as const;
  try {
    const saved = await journal.eventsForResidence(id);
    // An interrupted run can resume from an exact durable prefix only.
    if (!isDeepStrictEqual(saved, rows.slice(0, saved.length))) return conflict;
    const start = saved.length;
    for (let index = start; index < rows.length; index++) {
      const row = rows[index];
      await journal.append(row, {
        expectedLastEventId: row.previousEventId ?? null,
        ...(row.type === "swarm.residence.admitted"
          ? { habitatCapacity: 1 }
          : {}),
      });
      // Stop before the next transition if an acknowledgement was false.
      const persisted = await journal.eventsForResidence(id);
      if (!isDeepStrictEqual(persisted, rows.slice(0, index + 1)))
        return conflict;
    }
    return {
      ok: true,
      appended: rows.length - start,
      receipt: result.receipt,
    } as const;
  } catch (error) {
    // Never attach an untrusted receiver error message to a receipt.
    const full =
      error instanceof Error && error.name === "HabitatCapacityConflict";
    return { ok: false, reason: full ? "capacity" : "unconfirmed" } as const;
  }
}
