# Rivendell — NewBook local inference observation

Date: 2026-12-13 (Australia/Brisbane)
Status: observed for fixed-purpose benchmark only; not admitted as a callable runtime.

## Lineage

This observation belongs beside [Model Commons / Rivendell](model-commons-rivendell-2026-09-17.md), which separates a model's identity, an adapter's standing, an offering's evidence, and runtime permission. It is evidence for the existing architecture, not a new registry or provider implementation.

## Observed physical-node evidence

| Field | Observation |
|---|---|
| Device | NewBook_11; Ubuntu WSL on Windows; Intel N150, four logical CPUs |
| Model | SmolLM2-360M-Instruct, Q8_0 GGUF |
| Runtime | llama.cpp b13171 CPU build |
| Artifact verification | Both downloaded SHA-256 values matched the publishers' supplied digests |
| Initial generation | Fixed software-test prompt; successful actual text generation, exit 0 |
| Generation speed | 22.47 tokens/s |
| Peak process memory | 427 MiB |
| Elapsed wall time | 2.55 s |
| Persistent service | User-level systemd; fixed-purpose benchmark only; model loads on demand |
| Pre-reboot benchmark through service | Successful, 3420 ms |
| Post-reboot health | Steward-provided terminal screenshot: WSL uptime 10 min; both Swarm and benchmark services active and both health checks returned ok |
| Post-reboot actual generation | Not independently observed; pending receipt |
| Remote management | Desktop Commander connection unavailable at last verification; no inference failure inferred from this |

The initial benchmark receipt and model artifacts are stored user-locally on the node. The post-reboot screenshot is steward-provided evidence, distinct from a remotely recovered machine-generated benchmark receipt.

## Admission boundary

- This document does not register a live provider or bind a Council seat.
- The observed capability is limited to a fixed text benchmark; no general-purpose API, tool dispatch, or agent execution is added.
- No credentials, network routes, deployment, Swarm job integration, or runtime configuration changes are included.
- The observation is **inspect-only**. The missing post-reboot generation result remains explicitly unresolved.
- Any future proposed integration is a separate review; this note grants no authority.

This is a documentation-only continuity receipt. No runtime handoff or execution is implied.
