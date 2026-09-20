# Contributing to Atlas

Atlas changes are expected to preserve the architecture boundary: Identity, Events, Relationships, Evidence, Stewardship.

## Change path

1. Search for the existing owner before adding a module, contract, table, route, or event.
2. State what the change owns, knows, emits, and relates to.
3. Prefer extending an existing owner over creating a parallel system.
4. Keep pull requests narrow and provenance-preserving.
5. Run the relevant focused tests and the complete repository test/build gate.
6. Do not merge a failing or still-running required verification.
7. Document uncertainty and non-claims instead of upgrading assumptions into facts.

Direct pushes to `main` are reserved for exceptional recovery only; normal work should arrive through reviewed pull requests.
