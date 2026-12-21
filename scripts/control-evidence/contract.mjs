import { createHash } from "node:crypto";

export const CONTROL_EVIDENCE_SCHEMA = "AtlasControlEvidence/v0.1";
export const TRUST_SERVICE_CATEGORIES = Object.freeze([
  "security",
  "availability",
  "confidentiality",
  "processing_integrity",
  "privacy",
]);
export const EVIDENCE_STANDINGS = Object.freeze([
  "observed_pass",
  "observed_fail",
  "configured",
  "skipped",
  "missing",
  "inaccessible",
  "expired",
  "manual_attestation_required",
  "not_applicable",
]);
export const EVIDENCE_TYPES = Object.freeze([
  "workflow_configuration",
  "test_result",
  "security_scan",
  "migration_check",
  "provenance_record",
  "environment_capability",
  "external_observation",
  "manual_attestation",
]);
export const GAP_REASONS = Object.freeze([
  "missing_evidence",
  "skipped_check",
  "inaccessible_source",
  "expired_evidence",
  "manual_attestation_required",
  "paused_integration",
  "unverified_external_owner",
]);
export const OWNER_CLASSES = Object.freeze([
  "repository",
  "platform",
  "operator",
  "management",
  "auditor",
  "external_provider",
]);
export const TRIGGER_CLASSES = Object.freeze([
  "pull_request",
  "push_main",
  "workflow_dispatch",
  "schedule",
  "unknown",
]);
export const COLLECTION_METHODS = Object.freeze([
  "repository_scan",
  "generated_test",
  "imported_receipt",
  "manual_reference",
]);

const TOP_KEYS = [
  "schema", "repository", "commit", "generatedAt", "generator", "toolchain",
  "sourceContext", "controls", "workflows", "evidence", "gaps", "assertions",
];

const isObject = (value) => value !== null && typeof value === "object" && !Array.isArray(value);
const ISO_INSTANT = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/;
const isTimestamp = (value) => typeof value === "string" && ISO_INSTANT.test(value) && Number.isFinite(Date.parse(value));
const hasOnlyKeys = (value, keys) => Object.keys(value).every((key) => keys.includes(key));

function add(errors, code, path, message) {
  errors.push({ code, path, message });
}

function rejectUnknown(errors, value, keys, path) {
  if (!isObject(value)) return;
  for (const key of Object.keys(value)) {
    if (!keys.includes(key)) add(errors, "schema.unknown_key", `${path}.${key}`, "Unknown contract key.");
  }
}

function uniqueIds(errors, rows, path) {
  const seen = new Set();
  for (let index = 0; index < rows.length; index += 1) {
    const id = rows[index]?.id;
    if (typeof id !== "string" || id.length === 0) continue;
    if (seen.has(id)) add(errors, "id.duplicate", `${path}[${index}].id`, `Duplicate id ${id}.`);
    seen.add(id);
  }
}

function safeLocator(locator) {
  if (typeof locator !== "string" || locator.length === 0 || /[\u0000-\u001f\u007f]/.test(locator)) return false;
  if (/^[a-z][a-z0-9+.-]*:/i.test(locator)) {
    try {
      const parsed = new URL(locator);
      return parsed.protocol === "https:" && !parsed.username && !parsed.password;
    } catch {
      return false;
    }
  }
  if (locator.startsWith("/") || locator.includes("\\")) return false;
  return !locator.split("/").some((part) => part === ".." || part === "");
}

export function validateControlEvidence(input) {
  const errors = [];
  if (!isObject(input)) return { valid: false, errors: [{ code: "schema.object", path: "$", message: "Manifest must be an object." }] };
  rejectUnknown(errors, input, TOP_KEYS, "$" );

  if (input.schema !== CONTROL_EVIDENCE_SCHEMA) add(errors, "schema.identity", "$.schema", "Unsupported schema identity.");
  if (typeof input.repository !== "string" || !/^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(input.repository))
    add(errors, "repository.invalid", "$.repository", "Repository must be owner/name.");
  if (typeof input.commit !== "string" || !/^[a-f0-9]{40}$/i.test(input.commit))
    add(errors, "commit.invalid", "$.commit", "Commit must be a 40-character Git SHA.");
  if (!isTimestamp(input.generatedAt)) add(errors, "timestamp.invalid", "$.generatedAt", "generatedAt must be an ISO-compatible timestamp.");

  if (!isObject(input.generator)) add(errors, "generator.invalid", "$.generator", "Generator metadata is required.");
  else {
    rejectUnknown(errors, input.generator, ["name", "version"], "$.generator");
    if (typeof input.generator.name !== "string" || !input.generator.name) add(errors, "generator.name", "$.generator.name", "Generator name is required.");
    if (typeof input.generator.version !== "string" || !input.generator.version) add(errors, "generator.version", "$.generator.version", "Generator version is required.");
  }

  if (!isObject(input.toolchain)) add(errors, "toolchain.invalid", "$.toolchain", "Toolchain metadata is required.");
  else {
    rejectUnknown(errors, input.toolchain, ["node", "bun"], "$.toolchain");
    if (typeof input.toolchain.node !== "string" || !input.toolchain.node) add(errors, "toolchain.node", "$.toolchain.node", "Node version is required.");
    if (!(input.toolchain.bun === null || typeof input.toolchain.bun === "string")) add(errors, "toolchain.bun", "$.toolchain.bun", "Bun version must be a string or null.");
  }

  if (input.sourceContext !== null) {
    if (!isObject(input.sourceContext)) add(errors, "source_context.invalid", "$.sourceContext", "sourceContext must be an object or null.");
    else {
      rejectUnknown(errors, input.sourceContext, ["event", "headCommit", "baseCommit"], "$.sourceContext");
      if (typeof input.sourceContext.event !== "string" || !input.sourceContext.event) add(errors, "source_context.event", "$.sourceContext.event", "Event is required when sourceContext is present.");
      for (const key of ["headCommit", "baseCommit"]) {
        if (!(input.sourceContext[key] === null || /^[a-f0-9]{40}$/i.test(input.sourceContext[key] ?? "")))
          add(errors, "source_context.commit", `$.sourceContext.${key}`, `${key} must be a Git SHA or null.`);
      }
    }
  }

  for (const key of ["controls", "workflows", "evidence", "gaps"]) {
    if (!Array.isArray(input[key])) add(errors, "schema.array", `$.${key}`, `${key} must be an array.`);
  }
  const controls = Array.isArray(input.controls) ? input.controls : [];
  const workflows = Array.isArray(input.workflows) ? input.workflows : [];
  const evidence = Array.isArray(input.evidence) ? input.evidence : [];
  const gaps = Array.isArray(input.gaps) ? input.gaps : [];
  uniqueIds(errors, [...controls, ...workflows, ...evidence, ...gaps], "$collections");

  const evidenceIds = new Set(evidence.map((row) => row?.id));
  const controlIds = new Set(controls.map((row) => row?.id));

  controls.forEach((control, index) => {
    const path = `$.controls[${index}]`;
    if (!isObject(control)) return add(errors, "control.invalid", path, "Control must be an object.");
    rejectUnknown(errors, control, ["id", "category", "description", "standing", "evidenceRefs"], path);
    if (typeof control.id !== "string" || !control.id.startsWith("atlas.tsc.")) add(errors, "control.id", `${path}.id`, "Control id must use the atlas.tsc.* namespace.");
    if (!TRUST_SERVICE_CATEGORIES.includes(control.category)) add(errors, "control.category", `${path}.category`, "Unknown Trust Services Category.");
    if (typeof control.description !== "string" || !control.description) add(errors, "control.description", `${path}.description`, "Control description is required.");
    if (!EVIDENCE_STANDINGS.includes(control.standing)) add(errors, "control.standing", `${path}.standing`, "Unknown evidence standing.");
    if (!Array.isArray(control.evidenceRefs)) add(errors, "control.evidence_refs", `${path}.evidenceRefs`, "evidenceRefs must be an array.");
    else control.evidenceRefs.forEach((ref, refIndex) => {
      if (!evidenceIds.has(ref)) add(errors, "control.evidence_ref", `${path}.evidenceRefs[${refIndex}]`, "Unknown evidence reference.");
    });
  });

  workflows.forEach((workflow, index) => {
    const path = `$.workflows[${index}]`;
    if (!isObject(workflow)) return add(errors, "workflow.invalid", path, "Workflow must be an object.");
    rejectUnknown(errors, workflow, ["id", "path", "triggers", "standing"], path);
    if (typeof workflow.id !== "string" || !workflow.id) add(errors, "workflow.id", `${path}.id`, "Workflow id is required.");
    if (!safeLocator(workflow.path) || /^[a-z][a-z0-9+.-]*:/i.test(workflow.path ?? "")) add(errors, "locator.unsafe", `${path}.path`, "Workflow path must be repository-relative.");
    if (!Array.isArray(workflow.triggers) || workflow.triggers.some((trigger) => !TRIGGER_CLASSES.includes(trigger))) add(errors, "workflow.triggers", `${path}.triggers`, "Unknown trigger class.");
    if (workflow.standing !== "configured") add(errors, "workflow.standing", `${path}.standing`, "Scanned workflows may only claim configured standing.");
  });

  evidence.forEach((item, index) => {
    const path = `$.evidence[${index}]`;
    if (!isObject(item)) return add(errors, "evidence.invalid", path, "Evidence must be an object.");
    rejectUnknown(errors, item, ["id", "type", "standing", "locator", "sha256", "observedAt", "expiresAt", "collectionMethod"], path);
    if (typeof item.id !== "string" || !item.id) add(errors, "evidence.id", `${path}.id`, "Evidence id is required.");
    if (!EVIDENCE_TYPES.includes(item.type)) add(errors, "evidence.type", `${path}.type`, "Unknown evidence type.");
    if (!EVIDENCE_STANDINGS.includes(item.standing)) add(errors, "evidence.standing", `${path}.standing`, "Unknown evidence standing.");
    if (!safeLocator(item.locator)) add(errors, "locator.unsafe", `${path}.locator`, "Evidence locator is unsafe.");
    if (!(item.sha256 === null || (typeof item.sha256 === "string" && /^[a-f0-9]{64}$/.test(item.sha256)))) add(errors, "evidence.sha256", `${path}.sha256`, "sha256 must be a lowercase digest or null.");
    if (!isTimestamp(item.observedAt)) add(errors, "timestamp.invalid", `${path}.observedAt`, "observedAt must be a timestamp.");
    if (!(item.expiresAt === null || isTimestamp(item.expiresAt))) add(errors, "timestamp.invalid", `${path}.expiresAt`, "expiresAt must be a timestamp or null.");
    if (!COLLECTION_METHODS.includes(item.collectionMethod)) add(errors, "evidence.collection_method", `${path}.collectionMethod`, "Unknown collection method.");
  });

  gaps.forEach((gap, index) => {
    const path = `$.gaps[${index}]`;
    if (!isObject(gap)) return add(errors, "gap.invalid", path, "Gap must be an object.");
    rejectUnknown(errors, gap, ["id", "reason", "controlId", "requiredEvidence", "ownerClass"], path);
    if (typeof gap.id !== "string" || !gap.id) add(errors, "gap.id", `${path}.id`, "Gap id is required.");
    if (!GAP_REASONS.includes(gap.reason)) add(errors, "gap.reason", `${path}.reason`, "Unknown gap reason.");
    if (!controlIds.has(gap.controlId)) add(errors, "gap.control", `${path}.controlId`, "Gap must name a known control.");
    if (typeof gap.requiredEvidence !== "string" || !gap.requiredEvidence) add(errors, "gap.required_evidence", `${path}.requiredEvidence`, "Required evidence description is required.");
    if (!OWNER_CLASSES.includes(gap.ownerClass)) add(errors, "gap.owner_class", `${path}.ownerClass`, "Unknown owner class.");
  });

  const evidenceById = new Map(evidence.map((item) => [item?.id, item]));
  controls.forEach((control, index) => {
    if (!isObject(control) || !Array.isArray(control.evidenceRefs)) return;
    const referenced = control.evidenceRefs.map((ref) => evidenceById.get(ref)).filter(Boolean);
    if (["observed_pass", "observed_fail"].includes(control.standing)) {
      const hasMatchingObservation = referenced.some((item) => item.standing === control.standing);
      const hasContradiction = control.standing === "observed_pass" && referenced.some((item) =>
        ["observed_fail", "skipped", "missing", "inaccessible", "expired", "manual_attestation_required"].includes(item.standing));
      if (!hasMatchingObservation || hasContradiction)
        add(errors, "control.standing_unsupported", `$.controls[${index}].standing`, "Control standing is not supported by its referenced evidence.");
    }
    if (referenced.some((item) => item.standing === "expired") &&
        !gaps.some((gap) => gap?.reason === "expired_evidence" && gap?.controlId === control.id))
      add(errors, "evidence.expired_gap_missing", "$.gaps", `Expired evidence for ${control.id} requires a matching expired_evidence gap.`);
  });

  evidence.forEach((item, index) => {
    if (!isObject(item) || item.standing !== "expired" || !isTimestamp(item.expiresAt) || !isTimestamp(input.generatedAt)) return;
    if (Date.parse(item.expiresAt) > Date.parse(input.generatedAt))
      add(errors, "evidence.expiry_in_future", `$.evidence[${index}].expiresAt`, "Expired evidence must expire no later than generatedAt.");
  });

  if (!isObject(input.assertions)) add(errors, "assertion.invalid", "$.assertions", "Assertions object is required.");
  else {
    rejectUnknown(errors, input.assertions, ["certificationClaimed", "auditorOpinionClaimed", "managementAttestationClaimed"], "$.assertions");
    for (const key of ["certificationClaimed", "auditorOpinionClaimed", "managementAttestationClaimed"]) {
      if (input.assertions[key] !== false) add(errors, "assertion.forbidden", `$.assertions.${key}`, `${key} must be false in generated evidence.`);
    }
  }

  return { valid: errors.length === 0, errors };
}

function canonicalValue(value, key = "") {
  if (Array.isArray(value)) {
    const rows = value.map((item) => canonicalValue(item));
    if (rows.every((item) => isObject(item) && typeof item.id === "string")) rows.sort((a, b) => a.id.localeCompare(b.id));
    else if (["evidenceRefs", "triggers"].includes(key)) rows.sort();
    return rows;
  }
  if (!isObject(value)) return value;
  return Object.fromEntries(Object.keys(value).sort().map((childKey) => [childKey, canonicalValue(value[childKey], childKey)]));
}

export function canonicalControlEvidence(input) {
  return `${JSON.stringify(canonicalValue(input), null, 2)}\n`;
}

export function sha256Text(text) {
  return createHash("sha256").update(text, "utf8").digest("hex");
}

export function sha256Bytes(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}
