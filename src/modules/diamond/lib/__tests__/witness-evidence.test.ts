import { describe, expect, it } from "vitest";
import { projectWitnessVerification } from "../witness-evidence";
import type { VerificationReport } from "../../../../witness/protocol/types";
const base: VerificationReport = {
  protocolVersion: "witness/0.1" as VerificationReport["protocolVersion"],
  verifiedAt: "2026-11-04T00:00:00Z", entryCount: 1,
  headHash: "abc", intact: true, signaturesChecked: 1, findings: [],
};
describe("Diamond Witness evidence projection", () => {
  it("projects a complete verified chain without granting authority", () => {
    expect(projectWitnessVerification(base)).toMatchObject({standing:"verified",reason:"verified_chain"});
    expect("approved" in projectWitnessVerification(base)).toBe(false);
  });
  it("refuses empty evidence", () => {
    expect(projectWitnessVerification({...base,entryCount:0,headHash:null,signaturesChecked:0}).standing).toBe("unverified");
  });
  it("refuses missing signatures", () => {
    expect(projectWitnessVerification({...base,signaturesChecked:0}).reason).toBe("missing_signatures");
  });
  it("preserves integrity findings", () => {
    const finding = {code:"LINK_BROKEN" as const,entryId:"e1",sequence:0,message:"broken"};
    expect(projectWitnessVerification({...base,intact:false,findings:[finding]})).toMatchObject({standing:"unverified",findingCodes:["LINK_BROKEN"]});
  });
  it("refuses contradictory reports", () => {
    expect(projectWitnessVerification({...base,intact:false}).reason).toBe("inconsistent_report");
  });
});
