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
| Post-reboot actual generation | Independently verified through Desktop Commander; successful fixed-prompt generation, 3008 ms, exit 0 |
| WSL cold boot and recovery | Boot 2026-12-13 16:25:45 AEDT (15:25:45 AEST); Swarm active after 6 seconds; benchmark service after 9 seconds; both NRestarts=0 |
| Machine-generated receipt | post-reboot-20261213-164653.log; SHA-256 71cacd85ee920706f733cd4aa82cb9aadc8285723141e94f72e6fdcfa005cffd |
| Remote management | Reconnected after relaunch of the local agent; Desktop Commander 0.3.6; remote benchmark and receipt retrieval succeeded |

The initial benchmark receipt and model artifacts are stored user-locally on the node. The original post-reboot screenshot was steward-provided evidence; a later machine-generated receipt independently corroborates service health and actual post-reboot generation.

## Admission boundary

- This document does not register a live provider or bind a Council seat.
- The observed capability is limited to a fixed text benchmark; no general-purpose API, tool dispatch, or agent execution is added.
- No credentials, network routes, deployment, Swarm job integration, or runtime configuration changes are included.
- The observation is **inspect-only**. Post-reboot fixed-purpose generation is now verified; no broader inference capability or continuous operation is claimed.
- Any future proposed integration is a separate review; this note grants no authority.

This is a documentation-only continuity receipt. No runtime handoff or execution is implied.
