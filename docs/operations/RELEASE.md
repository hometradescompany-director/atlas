# Atlas release policy

Status: operating policy. This document does not itself create a release.

## Release conditions

A versioned release may be cut only from `main` when:
- repository-wide tests pass;
- production build passes;
- security and migration gates pass;
- known incompatible contract changes are documented;
- unresolved failures are typed and explicitly accepted rather than hidden.

## Versioning

Use semantic version tags (`vMAJOR.MINOR.PATCH`).
- PATCH: compatible fixes and internal hardening.
- MINOR: additive compatible capabilities/contracts.
- MAJOR: intentional incompatible public-contract change.

## Release receipt

Every release should record:
- source commit SHA;
- tag/version;
- verification run links;
- notable changes and known limitations;
- migration requirements;
- rollback target.

A merge is not automatically a release.

## Rollback

Rollback means returning runtime/deployment state to a known release while preserving the event/provenance record of the failed change. Never rewrite history to make the incident disappear.
