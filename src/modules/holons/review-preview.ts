import type { Recorder } from "../../witness/sdk";

// Internal, unassigned rehearsal only. No registry lookup, thread access or dispatch.
export type ReviewBrief =
  | { kind: "email"; subject: string; greeting: string; message: string; nextStep: string }
  | {
      kind: "campaign";
      objective: string;
      audience: string;
      channel: string;
      offer: string;
      metric: string;
    }
  | {
      kind: "advice";
      question: string;
      option: string;
      evidence: string;
      risk: string;
      alternative: string;
    };

function render(input: ReviewBrief) {
  if (!input || Object.getPrototypeOf(input) !== Object.prototype) throw new Error("Invalid brief");
  const used = new Set<string>();
  function read(key: string, limit = 1000): string {
    used.add(key);
    const value: unknown = Object.getOwnPropertyDescriptor(input, key)?.value;
    if (
      typeof value !== "string" ||
      !value.trim() ||
      value.length > limit ||
      /[\p{Cc}\u2028\u2029]/u.test(value)
    ) {
      throw new Error("Invalid brief field: " + key);
    }
    return value.trim();
  }

  const kind = read("kind");
  let text: string;
  switch (kind) {
    case "email":
      text = [
        "Subject: " + read("subject", 160),
        read("greeting", 120),
        read("message"),
        read("nextStep"),
      ].join("\n\n");
      break;
    case "campaign":
      text = [
        "Objective: " + read("objective"),
        "Audience: " + read("audience"),
        "Proposed channel: " + read("channel"),
        "Opening message: " + read("offer"),
        "Measure: " + read("metric"),
        "Before launch, verify consent, claims and budget with a human reviewer.",
      ].join("\n");
      break;
    case "advice":
      text = [
        "Question: " + read("question"),
        "Option for review: " + read("option"),
        "Supplied evidence (unverified): " + read("evidence"),
        "Risk: " + read("risk"),
        "Alternative: " + read("alternative"),
        "A human reviewer must verify the evidence and decide.",
      ].join("\n");
      break;
    default:
      throw new Error("Unsupported brief");
  }
  if (Reflect.ownKeys(input).length !== used.size) throw new Error("Unexpected brief fields");
  return { kind, text };
}

/** Supply an existing, trusted Witness recorder. Never open a device or accept client authority. */
export async function prepareReviewPreview(
  input: ReviewBrief,
  recorder: Pick<Recorder, "recordObservation">,
) {
  const draft = render(input);
  const bytes = new TextEncoder().encode(JSON.stringify(draft));
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  const fingerprint = Array.from(new Uint8Array(digest), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  const note = "SHA-256 " + fingerprint;
  const receipt = await recorder.recordObservation({
    subject: "Unassigned Holon preview",
    tags: [draft.kind, "human-review-required"],
    note,
  });
  if (
    receipt?.type !== "OBSERVATION" ||
    typeof receipt.entryId !== "string" ||
    !receipt.entryId.trim()
  ) {
    throw new Error("Missing Witness observation");
  }
  const recorded = receipt.observation?.note;
  if (!recorded || recorded.absent || recorded.value !== note) {
    throw new Error("Witness observation does not match preview");
  }
  return Object.freeze({
    ...draft,
    identity: null,
    humanReviewRequired: true,
    witnessEntryId: receipt.entryId,
  } as const);
}

// The operator supplies facts, never an identity, destination, tool or permission.
export const draftFields = {
  email: ["Topic", "Reader name", "Update", "Requested action"],
  campaign: ["Goal", "Audience", "Proposed channel", "Offer", "Success metric"],
  advice: ["Decision", "Proposed option", "Evidence", "Risk", "Alternative"],
} as const;

type DraftKind = keyof typeof draftFields;

function compose(kind: DraftKind, answers: readonly string[]): ReviewBrief {
  if (
    !Object.hasOwn(draftFields, kind) ||
    !Array.isArray(answers) ||
    answers.length !== draftFields[kind].length
  )
    throw new Error("Invalid draft request");
  const values = Array.from(answers, (answer) => {
    if (
      typeof answer !== "string" ||
      !answer.trim() ||
      answer.length > 400 ||
      /[\p{Cc}\u2028\u2029]/u.test(answer)
    )
      throw new Error("Invalid answer");
    return answer.trim();
  });
  const [a, b, c, d, e] = values;
  switch (kind) {
    case "email":
      return {
        kind,
        subject: a,
        greeting: "Hello " + b + ",",
        message: "I’m writing about " + a + ". " + c,
        nextStep: "Could you please " + d.replace(/[?.!]+$/, "") + "?",
      };
    case "campaign":
      return {
        kind,
        objective: a,
        audience: b,
        channel: c,
        offer: d + " — Contact us for details.",
        metric: "Compare " + e + " before and after the proposed " + c + " pilot.",
      };
    case "advice":
      return {
        kind,
        question: a,
        option: b,
        evidence: c,
        risk: d,
        alternative: e + ". Compare both options against the stated risk before choosing.",
      };
  }
}

/** Human-operated only. The caller supplies the console's existing persistent recorder. */
export async function prepareConsoleDraft(
  kind: DraftKind,
  answers: readonly string[],
  recorder: Pick<Recorder, "recordObservation" | "signingStatus" | "verify" | "entries">,
) {
  const brief = compose(kind, answers);
  if (recorder.signingStatus.absent || !(await recorder.verify()).intact) {
    throw new Error("Witness unavailable");
  }
  return prepareReviewPreview(brief, {
    async recordObservation(input) {
      const receipt = await recorder.recordObservation(input);
      const report = await recorder.verify();
      if (
        receipt.signature?.absent !== false ||
        !report.intact ||
        !report.signaturesChecked ||
        !receipt.entryHash ||
        !report.headHash
      ) {
        throw new Error("Unverified draft receipt");
      }
      if (report.headHash !== receipt.entryHash) {
        // Another writer may have extended the chain. Check membership in the
        // verified prefix, even if further appends occur while reading it back.
        const entries = await recorder.entries();
        const stored = entries[receipt.sequence];
        if (
          receipt.sequence >= report.entryCount ||
          entries[report.entryCount - 1]?.entryHash !== report.headHash ||
          stored?.entryId !== receipt.entryId ||
          stored.entryHash !== receipt.entryHash
        ) {
          throw new Error("Unverified draft receipt");
        }
      }
      return receipt;
    },
  });
}
