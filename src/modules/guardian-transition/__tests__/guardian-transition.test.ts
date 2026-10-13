import { describe, expect, it } from "vitest";

import {
  DOMAIN_GOVERNANCE,
  GUARDIAN_TRANSITION_STATUSES,
  GUARDIAN_TRANSITIONS,
  approvalRefusals,
  classifyReplay,
  domainForKind,
  evaluateGuardianTransition,
  replayFingerprint,
  type GuardianApprovalRecord,
  type GuardianTransitionProposal,
  type GuardianTransitionRequest,
  type GuardianTransitionStatus,
} from "..";

const NOW = "2026-10-13T00:00:00.000Z";
const nowMs = Date.parse(NOW);

const SUBJECT = {
  entityId: "4f4d2a60-0000-4000-8000-000000000001",
  entityCode: "HEL-HIS-000001",
  slug: "hypatia",
} as const;

const WITNESS = { provenanceRef: "docs/guardian/DOCTRINE-G-ST-001.md" } as const;

const proposal = (over: Partial<GuardianTransitionProposal> = {}): GuardianTransitionProposal => ({
  proposalId: "gt-0001",
  revision: 1,
  kind: "register_availability",
  subject: { ...SUBJECT },
  status: "proposed",
  proposedBy: "steward-jarrod",
  proposedAt: NOW,
  organisationId: "org-htc",
  requestedAvailability: "active",
  clientRequestRef: "request-0001",
  approvals: [],
  witness: { ...WITNESS },
  ...over,
});

const approval = (over: Partial<GuardianApprovalRecord> = {}): GuardianApprovalRecord => ({
  approverId: "steward-cobby",
  proposalId: "gt-0001",
  toStatus: "approved",
  proposalRevision: 1,
  organisationId: "org-htc",
  provenanceRef: "approval_requests:9b1c",
  approvedAt: NOW,
  ...over,
});

const request = (
  over: Partial<GuardianTransitionProposal> = {},
  toStatus: GuardianTransitionStatus = "approved",
): GuardianTransitionRequest => ({ proposal: proposal(over), toStatus, now: NOW });

const replayReceipt = (req: GuardianTransitionRequest) => ({
  clientRequestRef: req.proposal.clientRequestRef ?? "",
  fingerprint: replayFingerprint(req),
});

describe("status vocabulary", () => {
  it("declares the full adjudication ladder and keeps it distinct from register availability", () => {
    expect(GUARDIAN_TRANSITION_STATUSES).toEqual([
      "candidate",
      "proposed",
      "held",
      "approved",
      "rejected",
      "superseded",
      "applied",
    ]);
    // Register availability ('active' | 'dormant') is a different vocabulary
    // owned by entity_register; it never appears in the adjudication ladder.
    expect(GUARDIAN_TRANSITION_STATUSES).not.toContain("active");
    expect(GUARDIAN_TRANSITION_STATUSES).not.toContain("dormant");
  });

  it("makes applied, rejected and superseded terminal", () => {
    expect(GUARDIAN_TRANSITIONS.applied).toEqual([]);
    expect(GUARDIAN_TRANSITIONS.rejected).toEqual([]);
    expect(GUARDIAN_TRANSITIONS.superseded).toEqual([]);
  });
});

describe("happy path with full approval and witness provenance", () => {
  it("permits candidate → proposed with provenance and no approval burden", () => {
    const out = evaluateGuardianTransition(
      request({ status: "candidate", approvals: [] }, "proposed"),
    );
    expect(out.permitted).toBe(true);
    expect(out.outcome).toBe("permitted");
    expect(out.terminal).toBe(false);
  });

  it("permits proposed → approved on a bound approval, without applying anything", () => {
    const out = evaluateGuardianTransition(request({ approvals: [approval()] }, "approved"));
    expect(out.permitted).toBe(true);
    expect(out.to).toBe("approved");
    // Approval answers the question; it does not hang the portrait.
    expect(out.terminal).toBe(false);
  });

  it("permits approved → applied only with a fresh apply-bound approval", () => {
    const out = evaluateGuardianTransition(
      request({ status: "approved", approvals: [approval({ toStatus: "applied" })] }, "applied"),
    );
    expect(out.permitted).toBe(true);
    expect(out.terminal).toBe(true);
  });

  it("records held as a pause, never a verdict", () => {
    const out = evaluateGuardianTransition(request({}, "held"));
    expect(out.permitted).toBe(true);
    expect(out.outcome).toBe("held");
    expect(out.reason).toContain("pause");
  });
});

describe("unknown states and inputs fail closed", () => {
  it("refuses an unrecognised current state as typed unknown", () => {
    const out = evaluateGuardianTransition(request({ status: "luminous" as never }, "held"));
    expect(out.permitted).toBe(false);
    expect(out.outcome).toBe("unknown");
    expect(out.from).toBe("unknown");
    expect(out.refusals.some((r) => r.code === "unknown-state")).toBe(true);
  });

  it("refuses an unrecognised target status", () => {
    const out = evaluateGuardianTransition(request({}, "canonised" as never));
    expect(out.permitted).toBe(false);
    expect(out.outcome).toBe("unknown");
  });

  it("refuses an unrecognised kind", () => {
    const out = evaluateGuardianTransition(request({ kind: "apotheosis" as never }, "held"));
    expect(out.permitted).toBe(false);
    expect(out.outcome).toBe("unknown");
    expect(out.refusals.some((r) => r.code === "unknown-kind")).toBe(true);
  });

  it("refuses a proposal that names no identity", () => {
    const out = evaluateGuardianTransition(request({ subject: {} }, "held"));
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "unknown-subject")).toBe(true);
  });
});

describe("illegal transitions and terminal states", () => {
  it("refuses candidate → approved without adjudication", () => {
    const out = evaluateGuardianTransition(
      request({ status: "candidate", approvals: [approval()] }, "approved"),
    );
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "illegal-transition")).toBe(true);
  });

  it("refuses any step out of applied", () => {
    const out = evaluateGuardianTransition(
      request({ status: "applied", approvals: [approval()] }, "approved"),
    );
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.message.includes("terminal"))).toBe(true);
  });

  it("refuses any step out of rejected", () => {
    const out = evaluateGuardianTransition(request({ status: "rejected" }, "proposed"));
    expect(out.permitted).toBe(false);
  });

  it("permits proposed → rejected (a refusal is recorded, and the record is terminal)", () => {
    const out = evaluateGuardianTransition(request({}, "rejected"));
    expect(out.permitted).toBe(true);
    expect(out.outcome).toBe("rejected");
    expect(out.terminal).toBe(true);
  });
});

describe("approval boundaries", () => {
  it("refuses approval steps with no recorded approval (no autonomous promotion)", () => {
    const out = evaluateGuardianTransition(request({}, "approved"));
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "no-approval")).toBe(true);
    expect(out.refusals.some((r) => r.message.includes("No autonomous promotion"))).toBe(true);
  });

  it("refuses self-approval", () => {
    const out = evaluateGuardianTransition(
      request({ approvals: [approval({ approverId: "steward-jarrod" })] }, "approved"),
    );
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "self-approval")).toBe(true);
  });

  it("refuses an approval bound to a different proposal", () => {
    const out = evaluateGuardianTransition(
      request({ approvals: [approval({ proposalId: "gt-9999" })] }, "approved"),
    );
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "no-approval")).toBe(true);
  });

  it("refuses an approval bound to a different target status (approvals never widen)", () => {
    const out = evaluateGuardianTransition(
      request({ status: "approved", approvals: [approval({ toStatus: "approved" })] }, "applied"),
    );
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "no-approval")).toBe(true);
  });

  it("refuses an approval recorded against an older revision", () => {
    const out = evaluateGuardianTransition(
      request({ revision: 2, approvals: [approval({ proposalRevision: 1 })] }, "approved"),
    );
    expect(out.permitted).toBe(false);
  });

  it("refuses an expired approval", () => {
    const out = evaluateGuardianTransition(
      request({ approvals: [approval({ expiresAt: "2026-10-12T00:00:00.000Z" })] }, "approved"),
    );
    expect(out.permitted).toBe(false);
  });

  it("refuses a malformed or future-dated approval timestamp", () => {
    for (const approvedAt of ["not-a-date", "2027-01-01T00:00:00.000Z"]) {
      const out = evaluateGuardianTransition(
        request({ approvals: [approval({ approvedAt })] }, "approved"),
      );
      expect(out.permitted).toBe(false);
    }
  });

  it.each([
    "0",
    "10/13/2026",
    "October 13, 2026",
    "2026-10-13",
    "2026-10-13T00:00:00",
    "2026-10-13t00:00:00Z",
    "2026-10-13T00:00:00+02",
    "2026-10-13T00:00:00+25:00",
    "2026-10-13T00:00:00+01:60",
    "2026-10-13T00:00:00+14:01",
    "2026-10-13T00:00:00-00:00",
    "2026-02-29T00:00:00Z",
    "2024-02-30T00:00:00Z",
    "2026-13-01T00:00:00Z",
    "2026-10-13T24:00:00Z",
    "2026-10-13T00:60:00Z",
    "2026-10-13T00:00:60Z",
    "2026-10-13T00:00:00.000ZZ",
    "2026-10-13T00:00:00.0000Z",
    "0000-01-01T00:00:00Z",
    "2026-10-13T00:00:00Z ",
  ])("refuses a non-profile approval issue timestamp: %s", (approvedAt) => {
    const problems = approvalRefusals(approval({ approvedAt }), proposal(), "approved", nowMs);
    expect(problems.some((r) => r.code === "approval-malformed")).toBe(true);
  });

  it.each([
    "0",
    "10/13/2026",
    "2026-10-13T00:00:00",
    "2026-10-13T00:00:00+25:00",
    "2026-10-13T00:00:00+01:60",
    "2026-02-29T00:00:00Z",
    "2024-02-30T00:00:00Z",
  ])("refuses a non-profile approval expiry timestamp: %s", (expiresAt) => {
    const problems = approvalRefusals(approval({ expiresAt }), proposal(), "approved", nowMs);
    expect(problems.some((r) => r.code === "approval-malformed")).toBe(true);
  });

  it.each(["", "   ", undefined, 42])(
    "refuses a blank or invalid approver identity: %s",
    (approverId) => {
      const problems = approvalRefusals(
        approval({ approverId: approverId as never }),
        proposal(),
        "approved",
        nowMs,
      );
      expect(problems.some((r) => r.code === "approval-malformed")).toBe(true);
    },
  );

  it("refuses an approval without provenance", () => {
    const out = evaluateGuardianTransition(
      request({ approvals: [approval({ provenanceRef: undefined })] }, "approved"),
    );
    expect(out.permitted).toBe(false);
  });

  it("approvalRefusals reports each defect precisely", () => {
    const problems = approvalRefusals(
      approval({ proposalId: "other", toStatus: "applied", provenanceRef: "" }),
      proposal(),
      "approved",
      nowMs,
    );
    const codes = problems.map((p) => p.code);
    expect(codes).toContain("approval-mismatch");
    expect(codes).toContain("approval-provenance-missing");
  });

  it("refuses a non-finite clock when validating an approval directly", () => {
    const problems = approvalRefusals(approval(), proposal(), "approved", Number.NaN);
    expect(problems.some((r) => r.code === "approval-malformed")).toBe(true);
  });
});

describe("no cross-tenant access", () => {
  it("refuses an approval scoped to a different organisation", () => {
    const out = evaluateGuardianTransition(
      request(
        { organisationId: "org-htc", approvals: [approval({ organisationId: "org-other" })] },
        "approved",
      ),
    );
    expect(out.permitted).toBe(false);
    expect(
      approvalRefusals(
        approval({ organisationId: "org-other" }),
        proposal({ organisationId: "org-htc" }),
        "approved",
        nowMs,
      ).some((r) => r.code === "approval-scope-mismatch"),
    ).toBe(true);
  });

  it("refuses an unscoped approval authorising a scoped proposal", () => {
    const out = evaluateGuardianTransition(
      request({ approvals: [approval({ organisationId: null })] }, "approved"),
    );
    expect(out.permitted).toBe(false);
  });

  it("permits when scopes match exactly", () => {
    const out = evaluateGuardianTransition(request({ approvals: [approval()] }, "approved"));
    expect(out.permitted).toBe(true);
  });
});

describe("permission evidence: corroboration, never authority", () => {
  it("an allowed decision alone never authorises promotion", () => {
    const out = evaluateGuardianTransition(
      request(
        { permission: { decision: "allowed", permissionKey: "companions.manage" } },
        "approved",
      ),
    );
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "no-approval")).toBe(true);
  });

  it("a denied decision always refuses, even with a valid approval", () => {
    const out = evaluateGuardianTransition(
      request(
        {
          approvals: [approval()],
          permission: { decision: "denied", permissionKey: "companions.manage", reason: "no role" },
        },
        "approved",
      ),
    );
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "permission-denied")).toBe(true);
  });

  it("requires_approval without a referenced approval request fails closed", () => {
    const out = evaluateGuardianTransition(
      request(
        {
          approvals: [approval()],
          permission: { decision: "requires_approval", permissionKey: "companions.manage" },
        },
        "approved",
      ),
    );
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "permission-unknown")).toBe(true);
  });

  it("requires_approval with a referenced approval request may proceed", () => {
    const out = evaluateGuardianTransition(
      request(
        {
          approvals: [approval()],
          permission: {
            decision: "requires_approval",
            permissionKey: "companions.manage",
            approvalRequestId: "9b1c",
          },
        },
        "approved",
      ),
    );
    expect(out.permitted).toBe(true);
  });

  it("unknown permission evidence fails closed", () => {
    const out = evaluateGuardianTransition(
      request({ approvals: [approval()], permission: { decision: "unknown" } }, "approved"),
    );
    expect(out.permitted).toBe(false);
  });

  it("an unrecognised runtime permission decision fails closed", () => {
    const out = evaluateGuardianTransition(
      request(
        {
          approvals: [approval()],
          permission: { decision: "allow_all" as never },
        },
        "approved",
      ),
    );
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "permission-unknown")).toBe(true);
  });
});

describe("evaluation clock", () => {
  it.each([
    "0",
    "10/13/2026",
    "October 13, 2026",
    "2026-10-13",
    "2026-10-13T00:00:00",
    "2026-10-13t00:00:00Z",
    "2026-10-13T00:00:00+02",
    "2026-10-13T00:00:00+25:00",
    "2026-10-13T00:00:00+01:60",
    "2026-10-13T00:00:00+14:01",
    "2026-10-13T00:00:00-00:00",
    "2026-02-29T00:00:00Z",
    "2024-02-30T00:00:00Z",
    "2026-13-01T00:00:00Z",
    "2026-10-13T24:00:00Z",
    "2026-10-13T00:60:00Z",
    "2026-10-13T00:00:60Z",
    "2026-10-13T00:00:00.000ZZ",
    "2026-10-13T00:00:00.0000Z",
    "0000-01-01T00:00:00Z",
    "2026-10-13T00:00:00Z ",
  ])("refuses invalid evaluation clock: %s", (now) => {
    const out = evaluateGuardianTransition({
      ...request({ approvals: [approval()] }, "approved"),
      now,
    });
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "invalid-clock")).toBe(true);
  });

  it("accepts a calendar-valid timestamp with a numeric UTC offset", () => {
    const out = evaluateGuardianTransition({
      ...request({ approvals: [approval()] }, "approved"),
      now: "2026-10-13T02:00:00+02:00",
    });
    expect(out.permitted).toBe(true);
  });

  it("accepts leap days and millisecond-precision fractional seconds", () => {
    const out = evaluateGuardianTransition({
      ...request({}, "held"),
      now: "2024-02-29T12:34:56.789Z",
    });
    expect(out.permitted).toBe(true);
  });

  it("rejects a padded self-approval identity", () => {
    const out = evaluateGuardianTransition(
      request({ approvals: [approval({ approverId: " steward-jarrod " })] }, "approved"),
    );
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "self-approval")).toBe(true);
  });
});

describe("witness provenance", () => {
  it("fails closed when the proposal carries no witness provenanceRef", () => {
    const out = evaluateGuardianTransition(request({ witness: undefined }, "held"));
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "missing-provenance")).toBe(true);
  });
});

describe("domain governance: Elysium and Mythic Halls stay proposed", () => {
  it("marks every non-register domain as ungoverned", () => {
    expect(DOMAIN_GOVERNANCE.elysium.approved).toBe(false);
    expect(DOMAIN_GOVERNANCE.mythic_halls.approved).toBe(false);
    expect(DOMAIN_GOVERNANCE.atlas_register.approved).toBe(true);
  });

  it("records an Elysium consideration (propose and hold) without admission", () => {
    const proposedOut = evaluateGuardianTransition(
      request({ kind: "elysium_consideration", status: "candidate" }, "proposed"),
    );
    expect(proposedOut.permitted).toBe(true);

    const heldOut = evaluateGuardianTransition(request({ kind: "elysium_consideration" }, "held"));
    expect(heldOut.permitted).toBe(true);
    expect(heldOut.outcome).toBe("held");
  });

  it("never approves an Elysium consideration, even with a valid approval", () => {
    const out = evaluateGuardianTransition(
      request({ kind: "elysium_consideration", approvals: [approval()] }, "approved"),
    );
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "ungoverned-domain")).toBe(true);
  });

  it("never applies a Mythic Halls admission while its governance is unratified", () => {
    const out = evaluateGuardianTransition(
      request(
        {
          kind: "mythic_halls_admission",
          status: "approved",
          approvals: [approval({ toStatus: "applied" })],
        },
        "applied",
      ),
    );
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "ungoverned-domain")).toBe(true);
  });

  it("keeps kinds bound to their domains", () => {
    expect(domainForKind("elysium_consideration")).toBe("elysium");
    expect(domainForKind("mythic_halls_admission")).toBe("mythic_halls");
    expect(domainForKind("register_availability")).toBe("atlas_register");
    expect(domainForKind("identity_correction")).toBe("atlas_register");
  });
});

describe("replay and idempotence", () => {
  it("acknowledges an exact retry with no new effect", () => {
    const req = request({ approvals: [approval()] }, "approved");
    expect(classifyReplay({ ...req, now: "2026-10-13T00:01:00.000Z" }, replayReceipt(req))).toBe(
      "idempotent-replay",
    );
  });

  it("treats a first sighting as fresh", () => {
    expect(classifyReplay(request({}, "held"), null)).toBe("fresh");
  });

  it("includes the replay schema version in its fingerprint", () => {
    const req = request({ reason: "original intent" }, "held");
    expect(replayFingerprint(req)).toContain('"version":"guardian-transition/replay/v1"');
  });

  it("refuses a retry with the same client ref and a different reason", () => {
    const recorded = request({ reason: "original intent" }, "held");
    const changed = request({ reason: "different intent" }, "held");
    expect(changed.proposal.clientRequestRef).toBe(recorded.proposal.clientRequestRef);
    expect(classifyReplay(changed, replayReceipt(recorded))).toBe("replay-conflict");
  });

  it("normalizes insignificant reason whitespace and Unicode before comparing", () => {
    const recorded = request({ reason: "  Re\u0301ason \n here " }, "held");
    const retry = request({ reason: "Réason here" }, "held");
    expect(classifyReplay(retry, replayReceipt(recorded))).toBe("idempotent-replay");
  });

  it("treats approval ordering as immaterial in the fingerprint", () => {
    const first = approval();
    const second = approval({
      approverId: "steward-cobby-2",
      provenanceRef: "approval_requests:10",
    });
    const recorded = request({ approvals: [first, second] }, "approved");
    const retry = request({ approvals: [second, first] }, "approved");
    expect(classifyReplay(retry, replayReceipt(recorded))).toBe("idempotent-replay");
  });

  it.each([
    { proposal: {}, toStatus: "applied" as const },
    { proposal: { revision: 2 } },
    { proposal: { kind: "identity_correction" as const } },
    { proposal: { subject: { ...SUBJECT, entityId: "different-entity" } } },
    { proposal: { organisationId: "org-other" } },
    { proposal: { requestedAvailability: "dormant" as const } },
    { proposal: { clientRequestRef: "request-0002" } },
  ])(
    "refuses a conflicting retry under the same request ref: %o",
    ({ proposal: change, toStatus }) => {
      const recorded = request({}, "held");
      const retry = request({ ...recorded.proposal, ...change }, toStatus ?? recorded.toStatus);
      expect(classifyReplay(retry, replayReceipt(recorded))).toBe("replay-conflict");
    },
  );

  it("does not acknowledge a retry without a nonblank client ref", () => {
    const req = request({ clientRequestRef: " " }, "held");
    expect(classifyReplay(req, replayReceipt(req))).toBe("replay-conflict");
  });

  it("does not acknowledge a recorded replay receipt with a blank ref", () => {
    const req = request({}, "held");
    expect(classifyReplay(req, { ...replayReceipt(req), clientRequestRef: " " })).toBe(
      "replay-conflict",
    );
  });
});

describe("supersession is append-only", () => {
  it("permits proposed → superseded when a replacement is referenced", () => {
    const out = evaluateGuardianTransition(request({ supersedes: undefined }, "superseded"));
    expect(out.permitted).toBe(true);
    expect(out.terminal).toBe(true);
  });

  it("a superseding proposal is a new record at a bumped revision", () => {
    const next = proposal({
      proposalId: "gt-0002",
      revision: 2,
      supersedes: "gt-0001",
      status: "proposed",
    });
    expect(next.supersedes).toBe("gt-0001");
    const out = evaluateGuardianTransition({ proposal: next, toStatus: "held", now: NOW });
    expect(out.permitted).toBe(true);
  });
});
