# Engineering Workdesk, custody and contextual creation — 2026-12-31

## Witness / change receipt

- Parent: 79fb18345e7d5aa6961925d1717de7568e2f7878 (GitHub main, observed before edits).
- Separately observed published Atlas Lovable revision: ef09278c5b742f384e2c417d5f6d26a7a7870770. These are different snapshots; this branch does not claim to replace or synchronize the published runtime.
- Production evidence from the preceding read-only inspection: one daily GitHub watch, 45 successful status observations, latest 2026-12-30 11:15:03 UTC, viewer hometradescompany-director, zero installation-visible repositories. Google Cloud Storage and Secret Manager disabled, last errors missing_credentials; nine existing private Supabase storage buckets are not Google Cloud custody. No matching approval record found.
- No Lovable builder invocation, deployment, cloud resource creation, GitHub repository mutation beyond this source change, permission change or production database write.

## Architecture and boundaries

GitHub owns repositories and PR state; Software Hub extends its existing GitHub inspector with a derived, on-demand account-scoped census and private receipt export. The existing event spine records a summary receipt with actor, scope, counts and posture (not PR titles). The connector authenticates the fixed owner before enumerating owned repos and open PR search results; limits, access failures and incomplete results are typed. Search is not merge readiness, not a dependency graph, and no GitHub write executor was added. No new database or registry.

Cloud Console reuses the existing private custody provisioner, exact-policy confirmation, owner/admin server authority, global emergency disable and a summary spine receipt. A planned name is not proof of existence; a conflict does not prove project ownership. Creation verifies the exact bucket in the configured project and its policy. Runtime configuration is not silently changed; set GCS_BUCKET to the verified target and enable/test the integration. Existing differently configured buckets are not displaced. Google Cloud still requires a real project identity with narrowly scoped provisioning permissions.

Reality Generator's contextual interface contract resolves only existing mounted forms (customer, lead, property, registry, quote and private custody). It does not infer authorities or invent new persistence; all existing form handlers and mutation guards remain authoritative. Unknown screens report an unavailable action instead of opening Search. No new domain truth or storage.

## Verification

Nine local isolated behavioral assertions passed with Node 24: owner-scoped census, wrong identity denied, partial scope, provider error redaction, contextual routing, dry-run no network, verified bucket creation, conflict not ownership, mismatched configuration denied. Tests used synthetic responses and a stubbed cloud auth adapter, no real provider writes. Added focused Vitest regressions for the same boundaries. Full dependency install, application build, browser smoke, actual connector read and deployment were not performed in this workspace. CI and reconciliation against the published Lovable revision remain release gates.
