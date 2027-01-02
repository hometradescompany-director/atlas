import assert from "node:assert/strict";
import test from "node:test";
import { validateAuthorityEnvelope } from "../src/modules/holons/stages.ts";

const envelope = {
  purpose: "quote review",
  scope: ["quotes:read"],
  expiresAt: "2030-01-01T00:00:00Z",
  reversibility: "revoke delegation",
  auditTrail: "system_events",
  humanEscalation: "steward",
};

test("delegation lapses at the exact instant, including timezone offsets", (t) => {
  const expiry = Date.parse(envelope.expiresAt);
  t.mock.timers.enable({ apis: ["Date"], now: expiry - 1 });
  assert.equal(validateAuthorityEnvelope(envelope).valid, true);
  t.mock.timers.tick(1);
  assert.deepEqual(validateAuthorityEnvelope(envelope).missing, ["expiresAt"]);
  t.mock.timers.tick(1);
  assert.equal(
    validateAuthorityEnvelope({ ...envelope, expiresAt: "2030-01-01T10:00:00+10:00" }).valid,
    false,
  );
});

test("rejects invalid or ambiguous expiry and malformed delegation fields", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse(envelope.expiresAt) - 1 });
  assert.equal(validateAuthorityEnvelope(envelope).valid, true);
  for (const expiresAt of ["never", "2099-02-29T00:00:00Z", "2099-01-01T00:00:00", "2099-01-01"]) {
    assert.deepEqual(validateAuthorityEnvelope({ ...envelope, expiresAt }).missing, ["expiresAt"]);
  }
  for (const scope of ["quotes:read", [], ["quotes:read", " "], [1], Array(1)]) {
    assert.deepEqual(validateAuthorityEnvelope({ ...envelope, scope }).missing, ["scope"]);
  }
  for (const key of ["purpose", "reversibility", "auditTrail", "humanEscalation"]) {
    for (const value of ["  ", true, ["x"]]) {
      assert.deepEqual(validateAuthorityEnvelope({ ...envelope, [key]: value }).missing, [key]);
    }
  }
  assert.equal(validateAuthorityEnvelope(Object.create(envelope)).valid, false);
});
