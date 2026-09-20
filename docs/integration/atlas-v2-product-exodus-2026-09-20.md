# Atlas V2 product exodus lane - 2026-09-20

## Purpose

This lane makes product separation a cutover proof rather than a repository
operation.

It is stacked on the V2 HTC ownership-boundary slice. The boundary establishes
that HTC domain truth is product-owned even while physically fused. This lane
asks the next question: what evidence is required before the fused runtime can
actually leave Atlas?

## Required gates

A product exodus is not ready until all of these are evidenced:

1. ownership boundary;
2. ratified standalone destination;
3. independent database boundary;
4. independent auth boundary;
5. independent deployment;
6. data cutover and consistency proof;
7. federation handoff back to Atlas;
8. rollback rehearsal.

Creating a repository satisfies none of the other seven gates.

## Current HTC standing

The ownership boundary is evidenced by `htc-boundary/v1`.

The live `hometradescompany-director/trade-hubs` repository and its open PR #1
are retained as candidate destination evidence only.

No decision in this lane promotes that repository into the canonical standalone
HTC runtime.

Database, auth, deployment, data cutover, handoff and rollback rehearsal remain
unresolved.

## Source ownership map

The read-only ownership map keeps HTC domain modules on the product side and
Atlas substrate modules on the Atlas side.

Examples:

- product: jobs, quotes, customers, pricing;
- Atlas: registry, relationships, steward/event substrate.

The map emits no file move, copy, delete, migration or authority operation.
