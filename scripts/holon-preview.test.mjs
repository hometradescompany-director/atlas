import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import test from "node:test";
import { prepareConsoleDraft, prepareReviewPreview } from "../src/modules/holons/review-preview.ts";

const email = {
  kind: "email",
  subject: "Repair window",
  greeting: "Hello,",
  message: "Tuesday is available.",
  nextStep: "Would that suit you?",
};
const campaign = {
  kind: "campaign",
  objective: "Book inspections",
  audience: "Opted-in owners",
  channel: "Newsletter",
  offer: "Arrange a winter check",
  metric: "Bookings",
};
const advice = {
  kind: "advice",
  question: "When to inspect?",
  option: "Before winter",
  evidence: "Past maintenance log",
  risk: "Limited capacity",
  alternative: "Stagger visits",
};

for (const brief of [email, campaign, advice]) {
  test(
    brief.kind + " stays unassigned and binds a content-free audit note to the preview",
    async () => {
      const observations = [];
      const result = await prepareReviewPreview(brief, {
        async recordObservation(input) {
          observations.push(input);
          return {
            type: "OBSERVATION",
            entryId: "fixture",
            observation: { note: { absent: false, value: input.note } },
          };
        },
      });
      assert.equal(result.identity, null);
      assert.equal(result.humanReviewRequired, true);
      assert.equal(result.witnessEntryId, "fixture");
      assert.ok(Object.isFrozen(result));
      assert.equal(result.kind, brief.kind);
      for (const [key, value] of Object.entries(brief)) {
        if (key !== "kind") assert.ok(result.text.includes(value));
      }
      const { kind, text } = result;
      const digest = createHash("sha256").update(JSON.stringify({ kind, text })).digest("hex");
      assert.deepEqual(observations, [
        {
          subject: "Unassigned Holon preview",
          tags: [kind, "human-review-required"],
          note: "SHA-256 " + digest,
        },
      ]);
    },
  );
}

test("malformed or privileged inputs never reach Witness", async () => {
  let calls = 0;
  for (const patch of [
    { kind: "send" },
    { send: true },
    { to: "test@example.invalid" },
    { identity: "x" },
    { authority: {} },
    { threadId: "x" },
    { subject: "Hi\r\nBcc: x" },
    { message: " " },
    { nextStep: 1 },
    { greeting: "x".repeat(121) },
  ]) {
    await assert.rejects(
      prepareReviewPreview(
        { ...email, ...patch },
        {
          recordObservation() {
            calls++;
          },
        },
      ),
      /brief/i,
    );
  }
  assert.equal(calls, 0);
});

test("audit failure or unrelated receipt withholds preview", async () => {
  for (const recordObservation of [
    async () => {
      throw new Error("offline");
    },
    async () => null,
    async () => ({ type: "DERIVATIVE", entryId: "x" }),
    async () => ({
      type: "OBSERVATION",
      entryId: "x",
      observation: { note: { absent: false, value: "wrong" } },
    }),
  ]) {
    await assert.rejects(prepareReviewPreview(email, { recordObservation }), /offline|Witness/);
  }
});

function fakeRecorder({
  signing = true,
  intact = true,
  signed = true,
  head = "hash",
  checked = 1,
} = {}) {
  const calls = [];
  return {
    calls,
    async entries() {
      return [];
    },
    signingStatus: { absent: !signing },
    async verify() {
      calls.push("verify");
      return { intact, headHash: head, entryCount: 2, signaturesChecked: checked };
    },
    async recordObservation(input) {
      calls.push("record");
      return {
        type: "OBSERVATION",
        entryId: "fixture",
        entryHash: "hash",
        sequence: 0,
        signature: { absent: !signed },
        observation: { note: { absent: false, value: input.note } },
      };
    },
  };
}

const answers = ["Repair", "Sam", "Tuesday is free.", "confirm the time"];
for (const [kind, fields, excerpt] of [
  ["email", answers, "Could you please confirm the time?"],
  [
    "campaign",
    ["Bookings", "Owners", "Newsletter", "Winter check", "Enquiries"],
    "Compare Enquiries before and after the proposed Newsletter pilot.",
  ],
  ["advice", ["When?", "Now", "Log", "Weather", "Wait"], "Compare both options"],
]) {
  test("console prepares and verifies " + kind, async () => {
    const recorder = fakeRecorder();
    const result = await prepareConsoleDraft(kind, fields, recorder);
    assert.deepEqual(recorder.calls, ["verify", "record", "verify"]);
    assert.ok(result.text.includes(excerpt));
    assert.equal(result.identity, null);
    assert.equal(result.humanReviewRequired, true);
    assert.equal(result.witnessEntryId, "fixture");
  });
}

test("console refuses unsupported operations and unavailable Witness before writing", async () => {
  for (const [kind, fields, options] of [
    ["send", answers, {}],
    ["email", [...answers, "identity"], {}],
    ["email", [" ", ...answers.slice(1)], {}],
    ["email", answers, { signing: false }],
    ["email", answers, { intact: false }],
  ]) {
    const recorder = fakeRecorder(options);
    await assert.rejects(prepareConsoleDraft(kind, fields, recorder));
    assert.ok(!recorder.calls.includes("record"));
  }
});

test("console withholds drafts after unsigned, unchecked or stale writes", async () => {
  for (const options of [{ signed: false }, { checked: 0 }, { head: "other" }]) {
    const recorder = fakeRecorder(options);
    await assert.rejects(prepareConsoleDraft("email", answers, recorder), /Unverified/);
    assert.deepEqual(recorder.calls, ["verify", "record", "verify"]);
  }
});

test("a later append does not invalidate a receipt in the verified prefix", async () => {
  const recorder = fakeRecorder({ head: "next" });
  const rows = [
    { entryId: "fixture", entryHash: "hash" },
    { entryHash: "next" },
    { entryHash: "after-verify" },
  ];
  recorder.entries = async () => rows;
  const result = await prepareConsoleDraft("email", answers, recorder);
  assert.equal(result.witnessEntryId, "fixture");
  rows[1].entryHash = "different";
  await assert.rejects(prepareConsoleDraft("email", answers, recorder), /Unverified/);
  rows[1].entryHash = "next";
  rows[0].entryId = "unrelated";
  await assert.rejects(prepareConsoleDraft("email", answers, recorder), /Unverified/);
});

test("a failed verification after append withholds output without repeating the write", async () => {
  for (const throws of [false, true]) {
    const recorder = fakeRecorder();
    recorder.verify = async () => {
      if (!recorder.calls.length) return { intact: true };
      if (throws) throw new Error("read failed");
      return { intact: false, headHash: "hash", signaturesChecked: 1 };
    };
    await assert.rejects(prepareConsoleDraft("email", answers, recorder), /read failed|Unverified/);
    assert.deepEqual(recorder.calls, ["record"]);
  }
});
