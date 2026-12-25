import { createInterface } from "node:readline/promises";
import { stdin, stdout } from "node:process";
import { writeFile } from "node:fs/promises";
import {
  append,
  create,
  genesisOf,
  GOODS,
  PLACES,
  price,
  replay,
  stateDigest,
} from "./exchange";

const args = process.argv.slice(2);
const demo = args[0] === "--demo";
if ((!demo && args.length !== 3) || (demo && args.length !== 1)) {
  console.error(
    "Usage: bun scripts/reality-generator/terminal.ts <lineage> <instance> <uint32-seed> | --demo",
  );
  process.exitCode = 1;
} else {
  const genesis = genesisOf(
    demo
      ? { lineage: "demo", instance: "alpha", seed: 42 }
      : {
          lineage: args[0],
          instance: args[1],
          seed: /^\d+$/.test(args[2]) ? Number(args[2]) : NaN,
        },
  );
  let history = create(genesis);
  function status() {
    const { state, head } = replay(genesis, history);
    console.log(
      JSON.stringify(
        {
          ...state,
          market: Object.fromEntries(GOODS.map((g) => [g, price(state, g)])),
          digest: stateDigest(state),
          head,
        },
        null,
        2,
      ),
    );
  }
  if (demo) {
    history = append(genesis, history, {
      kind: "acquire",
      good: "energy",
      quantity: 2,
    });
    history = append(genesis, history, { kind: "travel", place: "forge" });
    history = append(genesis, history, {
      kind: "exchange",
      good: "energy",
      quantity: 1,
    });
    status();
  } else {
    console.log(
      "Reality Generator V1.1 — Exchange (synthetic credits, local only)",
    );
    console.log(
      "acquire/exchange <energy|memory|alloy|compute> <qty>; travel <harbour|forge|observatory>; incubate; status; replay; save <file>; load <file>; quit",
    );
    const rl = createInterface({
      input: stdin,
      output: stdout,
      terminal: Boolean(stdin.isTTY),
    });
    status();
    if (stdin.isTTY) (rl.setPrompt("exchange> "), rl.prompt());
    for await (const line of rl) {
      const [verb, ...parts] = line.trim().split(/\s+/);
      try {
        if (!verb) continue;
        if (verb === "quit" && !parts.length) break;
        if ((verb === "status" || verb === "replay") && !parts.length) status();
        else if (verb === "save" && parts.length === 1) {
          await writeFile(parts[0], JSON.stringify(history) + "\n", {
            flag: "wx",
            mode: 0o600,
          });
          console.log("Saved new local transcript.");
        } else if (verb === "load" && parts.length === 1) {
          // Explicit user-selected file; bounded read, no automatic loading or writes.
          const { open } = await import("node:fs/promises");
          const file = await open(parts[0], "r");
          try {
            if (!(await file.stat()).isFile())
              throw new Error("Expected regular file");
            const buffer = Buffer.alloc(262145);
            let bytesRead = 0;
            while (bytesRead < buffer.length) {
              const result = await file.read(
                buffer,
                bytesRead,
                buffer.length - bytesRead,
                bytesRead,
              );
              if (result.bytesRead === 0) break;
              bytesRead += result.bytesRead;
            }
            if (bytesRead >= buffer.length)
              throw new Error("Transcript too large");
            const text = buffer.subarray(0, bytesRead).toString("utf8");
            const next = replay(genesis, JSON.parse(text)).transcript;
            if (
              history.entries.some(
                (entry, i) => next.entries[i]?.digest !== entry.digest,
              )
            )
              throw new Error(
                "Load would replace active history; start a fresh session",
              );
            history = next;
            status();
          } finally {
            await file.close();
          }
        } else {
          const command =
            (verb === "acquire" || verb === "exchange") && parts.length === 2
              ? {
                  kind: verb,
                  good: parts[0],
                  quantity: /^\d+$/.test(parts[1]) ? Number(parts[1]) : NaN,
                }
              : verb === "travel" &&
                  parts.length === 1 &&
                  PLACES.includes(parts[0] as (typeof PLACES)[number])
                ? { kind: verb, place: parts[0] }
                : verb === "incubate" && !parts.length
                  ? { kind: verb }
                  : null;
          if (!command) throw new Error("Unknown command or arguments");
          history = append(genesis, history, command);
          status();
        }
      } catch (error) {
        console.error(error instanceof Error ? error.message : "Rejected");
      }
      if (stdin.isTTY) rl.prompt();
    }
    rl.close();
  }
}
