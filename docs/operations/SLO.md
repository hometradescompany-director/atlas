# Atlas service-level objectives

Status: **targets only**. No compliance claim is made until production telemetry measures these indicators.

## Proposed indicators

When Atlas is operated as a production service, measure at minimum:
- availability of public/gateway contract endpoints;
- request success/refusal/error rates by contract;
- p95/p99 request latency;
- event-ingest durability and reconciliation lag;
- failed or diverged integration deliveries;
- security-control and migration-gate failures.

## Initial targets

Initial targets should be set only after a representative production baseline exists. Until then, record observations without inventing percentages.

## Error budgets

Once targets are adopted, define an error budget per externally relied-upon service. Exhaustion should pause non-reliability changes until the service returns within policy.

## Review

Review SLOs after material architecture changes and after SEV-1/SEV-2 incidents. SLOs describe user-visible reliability; they are not substitutes for test coverage.
