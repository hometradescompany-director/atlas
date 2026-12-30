import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import { HOLON_TEMPLATE_BY_KEY, HOLON_TEMPLATES } from "../src/modules/holons/taxonomy.ts";
import { canAct, canAdvise, canConverse } from "../src/modules/holons/stages.ts";

const bytes = readFileSync(
  new URL("../docs/seed/holonata-2026-12-27/founding-office-cohort-v1.json", import.meta.url),
);
const office = JSON.parse(bytes.toString("utf8"));

test("founding office matches the Lovable packet and native template records", () => {
  // Original packet digest from the Lovable holonata-seed-packet.test.ts.
  assert.equal(
    createHash("sha256").update(bytes).digest("hex"),
    "09a1038b3421d01c3a5b45ef46dd184654ce3ef7235c3e394dca73ab7930148e",
  );
  assert.equal(office.source.template_count, HOLON_TEMPLATES.length);
  assert.equal(office.cohort.length, 7);
  assert.equal(new Set(office.activation_order).size, 7);
  assert.deepEqual(
    office.activation_order,
    office.cohort.map((role) => role.number),
  );
  for (const role of office.cohort) {
    const template = HOLON_TEMPLATE_BY_KEY[role.key];
    assert.equal(template.number, role.number);
    assert.equal(template.displayName, role.title);
    assert.equal(template.maturityState, role.canonical_maturity);
    assert.equal(template.maturityState, "template");
    assert.equal(role.activation, "pending_registry_instantiation");
    for (const gate of [canConverse, canAdvise, canAct]) {
      assert.equal(gate(template.maturityState), false);
    }
  }
});

test("office queue stays within the charter and creates no grants", () => {
  assert.equal(office.status, "local_office_prepared");
  assert.equal(office.queue.length, 9);
  for (const item of office.queue) assert.ok(office.activation_order.includes(item.owner));
  for (const [key, value] of Object.entries(office.authority)) {
    if (key !== "requires_explicit_approval") assert.equal(value, false, key);
  }
  assert.equal(office.lovable_build_requests_sent, 0);
});
