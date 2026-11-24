# Atlas, Hero, and Lovable lineage checkpoint — 2026-11-24

This is a bounded evidence checkpoint, not a completed three-way reconciliation.
The machine-readable summary is
[`lineage-checkpoint-2026-11-24.json`](./lineage-checkpoint-2026-11-24.json);
the Lovable path input is the separate
[`path-only inventory`](./lovable-atlas-path-inventory-2026-11-24.md).

## Pinned and observed inputs

| Source | Ref / identity | Captured evidence | Boundary |
| --- | --- | --- | --- |
| Atlas | `hometradescompany-director/atlas`, `main` at `328d59e3679739f5c86fd10b4a6efff5d36fe0e2` | Git tree `2f68e872aec94f5056892276e8670341701ab5cb`; 1,712 tracked paths; SHA-256 of sorted path/blob map `b51d78694ef8c5b2649ed17a7a79f23c2dcba7b0839986c3884e073bc5149d23`. The `package.json` blob is `1dcbabb81592b5067b071ee1160ff3795332f29d`. | This pins the Atlas tree only; it is not a recovery or runtime proof. |
| Lovable Atlas | Project `d387b620-9214-499c-9e87-1890a12131ad`; previously observed HEAD `7657d064898ba6a32a7fa999918a22061f1a1d4d` | PR #274 recorded 1,766 unique paths across 18 exhausted pages. | The list was not pinned to that HEAD and contains no file contents or content hashes. |
| Hero | `hometradescompany-director/onsite-hero-app`, requested `main` | The GitHub API returned 404 for branch listing and repository search during this session. | This is an access/visibility blocker, not evidence that the repository does not exist. No Hero HEAD or tree is asserted. |

The path-set comparison is between Atlas's pinned tree and the unpinned
Lovable path listing using exact path-string matching (no normalization).
The Atlas path/blob-map digest above is SHA-256 over sorted UTF-8 lines in
`<mode> <type> <blob>\t<path>\n` form.

| Path-name result | Count | Interpretation |
| --- | ---: | --- |
| Same path string | 1,673 | Path overlap only; contents are not asserted equivalent. |
| Lovable listing only | 93 | Absent from the pinned Atlas tree by that path string; may be stale or may have changed since the listing. |
| Atlas `main` only | 39 | Absent from the Lovable listing by that path string; includes the #274 inventory artifact. |

This is not a classification of renames, semantic equivalents, current
Lovable-only files, conflicts, code versus documentation/scaffolding, or
working runtime behavior. The counts must not be used as a missing-feature
count. No file content was copied from any source.

## Capability and provenance ledger

| Capability / lineage question | Evidence and provenance | Runtime / tests | Decision |
| --- | --- | --- | --- |
| 1,673 same-named paths | Atlas tree at the pinned `main` commit; Lovable list in #274. | Not tested by path matching. | Treat as path overlap only; do not infer equal content or ancestry. |
| 93 Lovable-list-only and 39 Atlas-only names | Exact string comparison of the two inventories above. | Contents and origin commits unknown on the Lovable side. | Keep both histories intact; resolve only after stable refs and content hashes are available. |
| Three.js, React Three Fiber, Drizzle, PostgreSQL, Puppeteer, and CropZero manifest/script differences | Atlas's current manifest is pinned by the tree above; the Lovable/Hero comparison and originating commits are reported in the issue description but were not independently retrieved at pinned refs in this session. | Manifest declarations do not establish implementation, passing tests, or runtime use. | Candidate capability set only. Preserve both manifest lineages; make no dependency or script change yet. |
| Lovable ↔ GitHub native binding | Earlier continuity plan records broken sync and no shared ancestry as historical observations. | Neither harmless two-way canary was run in this checkpoint. | Do not claim sync is restored; do not spend credits or modify the binding. |
| Atlas branches and pull requests | Live Atlas API pagination returned 244 branch records and 226 pull-request records in three nonempty pages each; the next page was empty for each query. | Branch-only capabilities, commit ancestry, originating PRs, and full metadata capture have not been audited or archived here. | Keep branch and PR counts separate; perform lineage classification after the source evidence is retained and reviewed. |
| Source recovery | Existing `src/modules/software/recovery-rehearsal.ts` distinguishes source custody from isolated checkout, dependency restore, build, tests, and full-system restoration. | No isolated checkout or recovery rehearsal was performed for the external sources. | Existing fail-closed recovery model remains authoritative; source custody is not recovery proof. |

### Conflict decisions and preservation boundary

- `package.json` is a reported manifest conflict candidate. No merge or
  dependency/script update is authorized by manifest resemblance alone.
- The 132 path-set differences are not yet content conflicts. Do not copy,
  delete, or rename files based only on the current list comparison.
- Do not apply database migrations or move credentials, secrets, or tenancy
  data as part of this source-lineage work.
- No source/runtime files, migrations, deployments, or Lovable settings were
  changed. Production delivery issue
  [`#254`](https://github.com/hometradescompany-director/atlas/issues/254)
  remains independent and untouched.

## Remaining evidence needed

1. Restore authorized read access to the Hero repository and capture its full
   `main` SHA, recursive tree, blob hashes, all branch pages, and all PR pages.
2. Obtain a Lovable inventory bound to a specific project HEAD with content
   hashes (or a reproducible export), then compare that pinned tree with the
   pinned Git trees. Retain the exact source-page metadata.
3. Trace branch-only commits and PR provenance before building the capability
   ledger; separate code, documentation, scaffolds, and actual tested runtime
   behavior.
4. Open only bounded recovery PRs in the repository that owns each accepted
   change, with focused tests and user-path verification.
5. Run harmless Lovable-to-GitHub and GitHub-to-Lovable canaries before making
   any claim that native sync works.

Until those inputs are available, the three-way diff, complete capability
matrix, safe-recovery PRs, runtime proof, and sync status remain unresolved.
