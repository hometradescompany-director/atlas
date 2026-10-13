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
  const REF = "client-req-0001";
  const replayReq = (
    over: Partial<GuardianTransitionProposal> = {},
    toStatus: GuardianTransitionStatus = "approved",
  ) => request({ approvals: [approval()], clientRequestRef: REF, ...over }, toStatus);
  const recordedFor = (req: GuardianTransitionRequest) => ({
    clientRequestRef: req.proposal.clientRequestRef as string,
    fingerprint: replayFingerprint(req),
  });

  it("treats a first sighting as fresh", () => {
    expect(classifyReplay(replayReq(), null)).toBe("fresh");
  });

  it("acknowledges an exact retry with no new effect, even at a later clock", () => {
    const recorded = recordedFor(replayReq());
    const retry = { ...replayReq(), now: "2026-10-13T00:05:00.000Z" };
    expect(classifyReplay(retry, recorded)).toBe("idempotent-replay");
  });

  it("treats approval order as immaterial", () => {
    const a1 = approval();
    const a2 = approval({ approverId: "steward-second", provenanceRef: "approval_requests:7f2e" });
    const recorded = recordedFor(replayReq({ approvals: [a1, a2] }));
    expect(classifyReplay(replayReq({ approvals: [a2, a1] }), recorded)).toBe("idempotent-replay");
  });

  it("refuses a retry that changes the target status or revision", () => {
    const recorded = recordedFor(replayReq());
    expect(classifyReplay(replayReq({}, "held"), recorded)).toBe("replay-conflict");
    expect(classifyReplay(replayReq({ revision: 2 }), recorded)).toBe("replay-conflict");
  });

  it("refuses a retry that changes the subject", () => {
    const recorded = recordedFor(replayReq());
    for (const subject of [
      { ...SUBJECT, entityId: "4f4d2a60-0000-4000-8000-000000000002" },
      { ...SUBJECT, entityCode: "HEL-HIS-000002" },
      { ...SUBJECT, slug: "sappho" },
    ]) {
      expect(classifyReplay(replayReq({ subject }), recorded)).toBe("replay-conflict");
    }
  });

  it("refuses a retry that changes the kind", () => {
    const recorded = recordedFor(replayReq());
    expect(classifyReplay(replayReq({ kind: "identity_correction" }), recorded)).toBe(
      "replay-conflict",
    );
  });

  it("refuses a retry that changes the organisation", () => {
    const recorded = recordedFor(replayReq());
    expect(classifyReplay(replayReq({ organisationId: "org-other" }), recorded)).toBe(
      "replay-conflict",
    );
    expect(classifyReplay(replayReq({ organisationId: null }), recorded)).toBe("replay-conflict");
  });

  it("refuses a retry that changes the requested availability", () => {
    const recorded = recordedFor(replayReq());
    expect(classifyReplay(replayReq({ requestedAvailability: "dormant" }), recorded)).toBe(
      "replay-conflict",
    );
  });

  it("refuses a retry that changes approval, permission or witness evidence", () => {
    const recorded = recordedFor(replayReq());
    expect(
      classifyReplay(
        replayReq({ approvals: [approval({ approverId: "steward-other" })] }),
        recorded,
      ),
    ).toBe("replay-conflict");
    expect(classifyReplay(replayReq({ permission: { decision: "allowed" } }), recorded)).toBe(
      "replay-conflict",
    );
    expect(classifyReplay(replayReq({ witness: { provenanceRef: "elsewhere" } }), recorded)).toBe(
      "replay-conflict",
    );
  });

  it("refuses a reused request reference carrying a different intent", () => {
    const recorded = recordedFor(replayReq({ proposalId: "gt-0001" }));
    const reused = replayReq({
      proposalId: "gt-0042",
      approvals: [approval({ proposalId: "gt-0042" })],
    });
    expect(reused.proposal.clientRequestRef).toBe(recorded.clientRequestRef);
    expect(classifyReplay(reused, recorded)).toBe("replay-conflict");
  });

  it("refuses when the request reference is missing, blank or does not match the record", () => {
    const recorded = recordedFor(replayReq());
    expect(classifyReplay(replayReq({ clientRequestRef: undefined }), recorded)).toBe(
      "replay-conflict",
    );
    expect(classifyReplay(replayReq({ clientRequestRef: "   " }), recorded)).toBe(
      "replay-conflict",
    );
    expect(classifyReplay(replayReq({ clientRequestRef: "client-req-9999" }), recorded)).toBe(
      "replay-conflict",
    );
  });
});

describe("evaluation clock fails closed", () => {
  it.each(["not-a-date", "", "2026-13-45T99:99:99Z"])(
    "refuses a malformed request.now (%j) before weighing approvals",
    (now) => {
      const out = evaluateGuardianTransition({
        proposal: proposal({ approvals: [approval({ expiresAt: "2026-10-12T00:00:00.000Z" })] }),
        toStatus: "approved",
        now,
      });
      expect(out.permitted).toBe(false);
      expect(out.outcome).toBe("unknown");
      expect(out.refusals.map((r) => r.code)).toEqual(["invalid-evaluation-time"]);
    },
  );

  it("refuses a non-string request.now from untyped callers", () => {
    for (const now of [Number.NaN, Infinity, 0, null, {}]) {
      const out = evaluateGuardianTransition({
        proposal: proposal({ approvals: [approval()] }),
        toStatus: "approved",
        now: now as never,
      });
      expect(out.permitted).toBe(false);
      expect(out.refusals.some((r) => r.code === "invalid-evaluation-time")).toBe(true);
    }
  });

  it("approvalRefusals refuses an approval checked against a non-finite clock", () => {
    for (const badNow of [Number.NaN, Infinity, -Infinity]) {
      expect(approvalRefusals(approval(), proposal(), "approved", badNow).length).toBeGreaterThan(
        0,
      );
    }
  });

  it("still refuses an expired approval at a valid clock (regression)", () => {
    const out = evaluateGuardianTransition({
      proposal: proposal({ approvals: [approval({ expiresAt: "2026-10-12T23:59:59.999Z" })] }),
      toStatus: "approved",
      now: NOW,
    });
    expect(out.permitted).toBe(false);
    expect(
      approvalRefusals(approval({ expiresAt: NOW }), proposal(), "approved", nowMs).some(
        (r) => r.code === "approval-expired",
      ),
    ).toBe(true);
  });

  it("still refuses a future-dated approval at a valid clock (regression)", () => {
    const out = evaluateGuardianTransition({
      proposal: proposal({ approvals: [approval({ approvedAt: "2026-10-13T00:00:00.001Z" })] }),
      toStatus: "approved",
      now: NOW,
    });
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "no-approval")).toBe(true);
  });

  it("accepts an approval issued before and expiring after a valid clock", () => {
    const out = evaluateGuardianTransition({
      proposal: proposal({
        approvals: [
          approval({
            approvedAt: "2026-10-12T00:00:00.000Z",
            expiresAt: "2026-10-14T00:00:00.000Z",
          }),
        ],
      }),
      toStatus: "approved",
      now: NOW,
    });
    expect(out.permitted).toBe(true);
  });
});

describe("approver identity is required", () => {
  it.each(["", "   ", "\t\n"])("refuses an approval with a blank approverId (%j)", (approverId) => {
    const out = evaluateGuardianTransition(
      request({ approvals: [approval({ approverId })] }, "approved"),
    );
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "no-approval")).toBe(true);
    expect(
      approvalRefusals(approval({ approverId }), proposal(), "approved", nowMs).some(
        (r) => r.code === "approval-malformed",
      ),
    ).toBe(true);
  });

  it("refuses an approval with a missing or non-string approverId", () => {
    for (const approverId of [undefined, null, 42]) {
      const out = evaluateGuardianTransition(
        request({ approvals: [approval({ approverId: approverId as never })] }, "approved"),
      );
      expect(out.permitted).toBe(false);
    }
  });

  it("treats a whitespace-padded proposer id as self-approval", () => {
    const out = evaluateGuardianTransition(
      request({ approvals: [approval({ approverId: " steward-jarrod " })] }, "approved"),
    );
    expect(out.permitted).toBe(false);
    expect(out.refusals.some((r) => r.code === "self-approval")).toBe(true);
  });
});

describe("unrecognised permission decisions fail closed", () => {
  it.each(["grant", "ALLOWED", "", "true"])(
    "refuses an unrecognised decision (%j) even with a valid approval",
    (decision) => {
      const out = evaluateGuardianTransition(
        request(
          { approvals: [approval()], permission: { decision: decision as never } },
          "approved",
        ),
      );
      expect(out.permitted).toBe(false);
      expect(out.refusals.some((r) => r.code === "permission-unknown")).toBe(true);
    },
  );

  it("refuses untyped JSON permission evidence with a missing or non-string decision", () => {
    for (const raw of [
      '{"permissionKey":"companions.manage"}',
      '{"decision":true}',
      '{"decision":null}',
    ]) {
      const permission = JSON.parse(raw);
      const out = evaluateGuardianTransition(
        request({ approvals: [approval()], permission }, "approved"),
      );
      expect(out.permitted).toBe(false);
      expect(out.refusals.some((r) => r.code === "permission-unknown")).toBe(true);
    }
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
