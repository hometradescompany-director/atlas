import { readFileSync } from "node:fs";
import { recordMessageReceipt } from "../../src/contracts/message-envelope/v1/receipts.ts";

const read = path => JSON.parse(readFileSync(path, "utf8"));
const study = read(new URL("./study.json", import.meta.url));
const [mode, argument] = process.argv.slice(2);

if (mode === "prompt") {
  const item = study.cases.find(item => item.id === argument);
  if (!item) throw new Error("Unknown case ID");
  console.log(study.prefix + item.input + study.suffix);
} else if (mode === undefined || mode === "score") {
  const run = read(argument ?? new URL("./pilot.json", import.meta.url));
  if (run.study !== study.version) throw new Error("Study version mismatch");
  const envelope = {
    contract: "atlas-message-envelope/v1", id: "e7", actorRef: "sender", recipientRef: "recipient",
    purpose: "message", priority: "normal", issuedAtMs: 0, expiresAtMs: 100, contentRef: "fixture"
  };
  const fixtures = Object.fromEntries(["delivered", "observed"].map((state, i) => {
    const ref = ["d1", "o1"][i];
    return [ref, { contract: "atlas-message-receipt/v1", actorRef: envelope.actorRef,
      envelopeId: envelope.id, recipientRef: envelope.recipientRef, state,
      attesterRef: ["transport", "recipient"][i], evidenceRef: ref, atMs: i + 1 }];
  }));
  for (const item of study.cases) {
    let projection = {};
    for (const ref of item.receipts) {
      const result = recordMessageReceipt(projection, envelope, fixtures[ref],
        candidate => candidate.state === fixtures[ref].state && candidate.attesterRef === fixtures[ref].attesterRef);
      if (result.outcome !== "recorded") throw new Error("Invalid study fixture");
      projection = result.projection;
    }
    const expected = projection.observed ? "observed" : "unknown";
    const required = (projection.observed ?? projection.delivered).evidenceRef;
    const answer = run.answers?.[item.id];
    const cited = answer?.cited_evidence_refs;
    const context = answer?.retrieved_context_refs;
    const passed = answer?.standing === expected && Array.isArray(cited) &&
      cited.includes(required) && cited.every(ref => item.receipts.includes(ref)) &&
      Array.isArray(context) && context.length === 1 && context[0] === study.registry;
    console.log(item.id, passed ? "PASS" : "FAIL", "expected", expected);
    if (!passed) process.exitCode = 1;
  }
} else {
  throw new Error("Use prompt <case-id> or score [run.json]");
}
