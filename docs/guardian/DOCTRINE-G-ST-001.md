# Decision record G-ST-001 — bounded Guardian transition contract

**Status:** proposed (incubation seed, class D)
**Date:** 2026-10-13
**Scope:** `src/modules/guardian-transition/` — a pure, typed proposal/evaluation
contract for transitions _about_ existing Atlas identities. No storage, no I/O,
no promotion, no authority.

## Decision

Introduce one narrow adjudication contract — and no new registry — to answer:
_may a proposed transition about an existing identity advance one step?_

- **One status ladder** — `candidate, proposed, held, approved, rejected,
superseded, applied` — with an explicit legality table. Absence from the
  table is refusal. `applied`, `rejected` and `superseded` are terminal.
- **Availability is not adjudication.** `entity_register.status`
  (`active | dormant`) remains the register's own vocabulary and is untouched.
  A proposal being `approved` never implies the register changed; application
  is a separate, witnessed step.
- **Availability is not admission.** `register_availability`,
  `mythic_halls_admission`, `elysium_consideration` and `identity_correction`
  are distinct kinds. None of them mints identity, renumbers codes, or moves
  UUIDs.
- **No autonomous promotion.** `approved`/`applied` require recorded approvals
  bound to proposal id + target status + revision, from someone other than the
  proposer, unexpired, well-formed, provenance-bearing, and scope-matched.
- **Connection is never authority.** Permission evidence (the existing
  `has_permission` / `approval_requests` spine) corroborates; it never
  substitutes for approval. A `denied` decision always refuses.
- **Fail closed.** Unknown state, unknown kind, unnamed subject, missing
  witness provenance, ungoverned domain: all typed refusals, never inferences.
- **Replay-safe.** A nonblank `clientRequestRef` retry must match the versioned
  intent fingerprint; evaluation time is excluded, and proposal reason is
  compared after NFC, whitespace and trim normalization. Exact retries are
  acknowledged without new effect; divergence is a `replay-conflict` refusal.
- **Timestamp profile.** Evaluation, approval and expiry times require an ISO-8601
  extended calendar date-time with seconds, optional 1–3 digit fractional
  seconds (`00`–`59`) and an explicit `Z` or numeric `±HH:MM` offset. Calendar
  dates must exist, years are `0001`–`9999`, offsets are limited to `±14:00`, and
  `-00:00` (unknown offset) is rejected; locale dates, zone-less values and
  malformed offsets fail closed. Replay fingerprints use
  `guardian-transition/replay/v1` and include the proposal reason after NFC,
  whitespace and trim normalization.
- **No irreversible autonomy.** Supersession is append-only by reference; no
  record is ever edited or deleted.

## Inventory — implemented vs planned vs unknown (current `main`)

Evidence-backed as of 2026-10-13. "Implemented" means code exists on main;
citations are file:line.

| Area                                                                                                            | Status                              | Evidence                                                                                                                           |
| --------------------------------------------------------------------------------------------------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| Identity store (`entity_register`, UUID PK, unique `entity_code`, culture/tier/house, `status active\|dormant`) | implemented                         | `supabase/migrations/20260805184057_*.sql` (CREATE TABLE public.entity_register; status default 'dormant'; RLS active-public-read) |
| Companions read surface + adapter seam (`CompanionsAdapter`, one canonical surface)                             | implemented                         | `src/modules/companions/integration.ts:28-48`; `registry/entity-register.server.ts:43-51`                                          |
| Held state for identities (from 2026-08-05 Lovable plan)                                                        | **planned — not in schema**         | entity_register has only active/dormant; `held` exists in this slice's _adjudication_ ladder, deliberately separate                |
| Hall Manager (from 2026-08-05 plan)                                                                             | **planned — no runtime**            | no code on main; this slice supplies the adjudication contract only                                                                |
| Diamond Threshold Guardian (security action evaluator)                                                          | implemented                         | `src/modules/diamond/lib/guardian.ts:64-288`                                                                                       |
| Self-Provenance Guardian (Atlas development steps)                                                              | implemented                         | `src/modules/self-provenance/lib/guardian.ts:266-401`                                                                              |
| Identity/domain transition contract                                                                             | **this slice (new)**                | `src/modules/guardian-transition/`                                                                                                 |
| Permission spine (`has_permission`, role_permissions, approval_requests, permission_checks)                     | implemented                         | `supabase/migrations/20260704085729_*`; `src/modules/permissions/lib/permissions.functions.ts:25-160`                              |
| Event spine / witness (`system_events`, service-role writes, staff reads)                                       | implemented                         | `supabase/migrations/20260609204010_*`; `src/modules/steward/lib/admin-emit.ts`                                                    |
| Stewardship transition boundary (durable-ready contract, shipped non-persistent mock)                           | implemented                         | `src/modules/software/stewardship-transition.ts:12-15,69-83`                                                                       |
| Developmental V1/V2 (skills vertical slice)                                                                     | partially, in review                | open PR #193 `feat/v1-executable-skills-vertical-slice-20261013`                                                                   |
| Organisation scoping (`entity_scope`, user_roles scope fields)                                                  | foundation only                     | `supabase/migrations/20260914210342_*`; `20260704085729_*`                                                                         |
| G-ST-001 identifier                                                                                             | **introduced here**                 | no prior occurrence in repo                                                                                                        |
| Elysium domain                                                                                                  | **proposed only**                   | no code, no schema; consideration may be recorded, approval/application refused until separate governance                          |
| Mythic Halls                                                                                                    | proposed domain, not identity store | companions register is the identity store; admission kind bounded pending ratified governance                                      |

### Overlap with active PRs

Checked open PRs on 2026-10-13. None implements a Guardian transition
contract. Nearest neighbours: #208 (triadic attribution / migration
provenance), #193 (V1 executable skills), #174 (doctrine promotion
ratification), #191 (triadic registry proposal). This slice touches none of
their files except the shared `src/atlas/subsystems.ts` registry list, where
it appends one class-D entry.

## Why no database migration in this slice

The contract is pure evaluation plus audit types. Durable persistence
(proposal ledger table + `system_events` emission + `approval_requests`
wiring) is a separate, reviewed slice, following the stewardship-transition
precedent: the shipped adapter must declare its persistence honestly
(`non-persistent-mock` until a durable table is reviewed in). Every
`GuardianTransitionAuditRecord` carries `persistence` and `persistenceNote`
so a mock can never masquerade as a production write.

When the durable slice lands it must:

1. add `guardian_transition_proposals` / `guardian_transition_events` with
   RLS scoped by `organisation_id` (fail closed on NULL scope, matching the
   `entity_scope` precedent);
2. write witness events through the existing `system_events` envelope only;
3. record permission checks through the existing `permission_checks` /
   `approval_requests` spine — never a parallel authority;
4. preserve UUIDs and cultural codes byte-for-byte (no renumbering).

## Rollback path

This slice is additive: one new module directory, one SUBSYSTEMS line, one
regenerated inventory line, this record. Rollback is `git revert` of the
slice commit; no data, schema, route, or live behaviour changes exist to
migrate back.

## Provenance references

- Issue: hometradescompany-director/atlas#209 (Guardian G-ST-001 slice)
- Follow-up: hometradescompany-director/atlas#216; remediation references
  [#211](https://github.com/hometradescompany-director/atlas/pull/211) and
  overlapping draft [#213](https://github.com/hometradescompany-director/atlas/pull/213).
- Companions Continuity plan (2026-08-05, Lovable — reference, not authority)
- Register of Entities plan (2026-08-05, Lovable — reference, not authority)
- Shipping the Gallery into Atlas (2026-08-05, Lovable — reference)
- Authority inspection (2026-10-05): permissions spine inventory
- Precedents: `src/modules/diamond/lib/guardian.ts`,
  `src/modules/self-provenance/lib/guardian.ts`,
  `src/modules/software/stewardship-transition.ts`
