# CI investigation: Cohesion provenance build failure

Date: 2026-09-15

## Scope

This PR is a diagnostic probe for the final failing check observed on PR #23 after the migration-inventory cohesion repair was otherwise green.

The failed workflow was `Cohesion provenance baseline`, and the failing step was `bun run build`. The same attempt had already passed:

- `bun run test:cohesion`
- `bun run cohesion:validate`
- `bun run cohesion:dashboard`
- generated dashboard drift check
- the full `bun run test` suite

All other PR #23 workflows were green, including Steward Research guards, Protected migrations, Security regression, Holons gate, Read-only normalization gate, and Cloud coverage gate.

## Investigation rule

No runtime, schema, registry, event, capability, relationship, or product behavior is changed in this probe.

This documentation-only commit intentionally re-runs the pull-request workflow from the repaired `main` baseline. If the build returns green without code changes, classify the earlier build failure as transient/non-deterministic CI evidence rather than introducing an architectural repair for a defect that cannot be reproduced.

If the build fails again, inspect the fresh build output and only then propose the smallest causal fix.

## Atlas ownership gate

- **Owns:** no runtime truth; this document records CI evidence only.
- **Knows:** the observed workflow/check results from PR #23 and the repaired `main` baseline.
- **Emits:** no Atlas events; GitHub CI emits its normal workflow evidence.
- **Relationships:** this investigation is causally linked to PR #23 and its final build-check failure.
