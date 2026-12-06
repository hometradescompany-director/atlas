# Publication blocker cutover and rollback checklist

## Static workload inventory

This change extends existing authority boundaries; it adds no registry, table, or device rows.

| Surface | Tracked workload |
| --- | --- |
| Quote assistance | One AI-backed POST server function; staff role required. |
| Council | Seat-status GET and round POST server functions; staff role required. |
| Portal imagery | Shared Street View server function plus the customer portal home and property pages; the address is derived server-side from the presented portal token's customer/property response. |
| Gateway administration | Three authenticated read functions; admin or owner role required. |
| GitHub Watch | Four authenticated schedule/state/run/acknowledgement functions; admin or owner role required; alert acknowledgement is constrained to its focus-account schedule. The scheduler route accepts only its dedicated secret header and runs enabled, due schedules. |
| Property/customer links | The resolver writes within the caller's active organisation; the link function checks an authorized role and both canonical records against that same organisation before insert or privileged ownership transfer. |
| Synthetic imports | Existing administrator-only importer now validates record types, per-target payload columns, and relationship columns before any write. |
| Devices | One additive trigger preserves the existing device policies; owners retain heartbeat writes with database-generated timestamps, while identity, status, ownership and capability fields remain steward-controlled. |

No tracked scheduler caller/configuration was found. Production record counts, device records, scheduler configuration and secret values were not accessed; there is no production workload count in this inventory.

## Scheduler cutover

- [ ] Locate and identify the actual external GitHub Watch scheduler caller; confirm its request cadence and that it invokes only `/api/public/v1/github-watch-run`.
- [ ] Pause that caller before changing its authentication.
- [ ] Provision `ATLAS_GITHUB_WATCH_SCHEDULER_SECRET` through the deployment's secret manager. Do not put its value in source, logs, command output or issue comments.
- [ ] Configure the caller to send the same secret in `x-github-watch-secret`; do not use a Supabase publishable/anon key or the shared `CRON_SECRET`.
- [ ] Deploy the code with the secret already present. Verify only in a non-production environment that a missing/wrong header receives 401 and the configured caller can invoke its intended scope.
- [ ] Resume the external schedule after a human confirms the cutover. This issue does not perform that production operation.

## Migration and rollback boundaries

- [ ] Review the additive migration and run a local migration dry-run before applying it anywhere.
- [ ] Apply it only through the normal reviewed migration process. It adds an organization-scoped resolver and a device mutation trigger; it performs no `INSERT`, `UPDATE` or `DELETE` against property or device records.
- [ ] Verify owner heartbeat still works and direct owner changes to trusted fields/capabilities are refused in an isolated test database.
- [ ] If deployment or caller coordination fails, keep the external scheduler paused and retain the new secret-only route. Fix forward; do not restore the former publishable-key scheduler authorization.
- [ ] If the application build must be rolled back, retain the additive property resolver and device guard. Roll back application code only after ensuring the scheduler remains paused; a route rollback that accepts a public key is not an acceptable security rollback.
- [ ] Any database rollback proposal must preserve owner-field protection and the original admin/owner stewardship path. No migration reversal or production rollback is authorized by this issue.
