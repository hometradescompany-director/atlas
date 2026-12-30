# Business Administration Office reconciliation

[Lovable Atlas Project](https://lovable.dev/projects/d387b620-9214-499c-9e87-1890a12131ad) · 27 December 2026 packet · Atlas main target 5dda450876238849516b532f8edd1f5712c3a91f

The recovered first-office plan is a prepared charter. Its objective is to serve the founder, find the first genuine fan or customer and avoid premature expansion. It lists seven occupational templates in proposed order. All seven remain pending registry instantiation. Advisory scope is proposed only.

## Source and identity checks

The local copy of [founding-office-cohort-v1.json](../seed/holonata-2026-12-27/founding-office-cohort-v1.json) is byte-for-byte identical to the Lovable source. SHA-256 `09a1038b3421d01c3a5b45ef46dd184654ce3ef7235c3e394dca73ab7930148e` matches both the Lovable packet README and `src/modules/companions/registry/__tests__/holonata-seed-packet.test.ts`. The README identifies Hero base `003647ab7189658caaca349ce1a39b8994bb82f7`. That is a provenance reference, not a verified current Lovable HEAD. Only the office JSON was recovered into this checkout. The parent genome was not imported or independently verified.

The line numbers refer to the [occupational seed](../seed/atlas-holons-occupational-identity-registry-seed-v0.1-2026-08-29.md). Each number, key, title and template standing was checked against [HOLON_TEMPLATE_BY_KEY](../../src/modules/holons/taxonomy.ts).

| Number | Template | Key | Seed line | Charter mandate |
|---|---|---|---|---|
| 85 | Business Administration Officer | `business-administration-officer` | 191 | Office lead: task inbox, decision register, approvals, scheduling and handoffs. |
| 112 | Agent Systems Engineer | `agent-systems-engineer` | 221 | Build planning, integration, tests, local reproducibility and technical handoffs. |
| 113 | Cybersecurity Architect | `cybersecurity-architect` | 225 | Defensive security, trust boundaries, PKI, least privilege and evidence review. |
| 87 | Marketing Manager | `marketing-manager` | 193 | Campaign planning, founder outreach drafts, brand and first-customer feedback. |
| 33 | Plumber | `plumber` | 133 | Trade-domain expertise, practical workflows and construction product feedback. |
| 13 | Carpenter | `carpenter` | 110 | Trade-domain expertise, construction workflows and practical design feedback. |
| 185 | Artist / Cultural Critic | `artist-cultural-critic` | 344 | Proposed editorial and creative lead for Funny Pages and Shitshow Productions; not a canonical publisher title. |

Only #85 and #112 overlap Dot's six by number. #86, #129, #75 and #131 are outside this charter. #110 and #123 are future candidates. No role substitution or promotion follows from either list.

## Nine planned tasks, in source order

1. **#85** Consolidate current tasks, pending approvals and project status.
2. **#85** Verify requested publication commit against live deployment before recording completion.
3. **#85** Prepare V1-V3 witness intake for verified registry acceptance; do not claim ingestion.
4. **#112** Prepare bounded engineering work queue and acceptance checks.
5. **#113** Review existing local defensive genome and trust boundaries; preserve ancestry and deduplicate.
6. **#87** Draft founder outreach and a first-fan campaign backlog; do not send or spend.
7. **#33** Collect plumbing workflow and product feedback needs.
8. **#13** Collect carpentry workflow and product feedback needs.
9. **#185** Prepare editorial calendar and original creative briefs for Funny Pages and Shitshow Productions.

## Reviewed draft-only patch

The Lovable reads matched the pre-patch target text of the taxonomy, register loader, Witness SDK and all four existing files modified by the patch (stages, reconciliation test, Witness route and IndexedDB store). The office JSON was absent on the target branch. This patch adds it once at the original packet path. Lovable already holds that JSON, so skip its addition when comparing with that tree.

- #87 is the explicit planning owner for outreach drafts and the campaign backlog. The reviewed form can help a human prepare one email or campaign outline at a time. It does not create a backlog, manage the nine tasks or speak for #87. Advice is a structured comparison of supplied information, without professional standing.
- [Review preview](../../src/modules/holons/review-preview.ts) retains null identity and mandatory human review. A Witness observation binds a fingerprint to a device receipt. It neither records a role assignment nor proves human approval. The packet's V1–V3 intake is a distinct uncompleted task.
- [Register loading](../../src/modules/companions/registry/entity-register.server.ts) uses entity codes and slugs. [Conversation history](../../src/modules/companions/adapter.functions.ts) resolves the entity before opening a user/context thread. No charter entry supplies an instantiated code, verified slug binding, continuity number or thread. No live database was queried.
- No grants, agent start, registry change, external outreach, spend, deployment or production mutation are authorized. The packet requires explicit approval for delegation, external sends, paid campaigns and publication changes. Existing lifecycle labels remain provisional. An expiring envelope alone cannot establish an issuer, supervisor, evidence or permissions.

The local reconciliation adds documentation and a Node regression test only. No production code imports the packet. Run `node --test scripts/holon-*.test.mjs` on Node 24. The test uses the existing native gates and does not run an agent.
