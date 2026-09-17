# Model Road Reconnaissance — 2026-09-17

Status: research seed only. No provider below is promoted to an observed Atlas runtime road by this document.

## Purpose

The present AI ecosystem is already large enough that Atlas cannot model integration as a hand-written list of Council seats. The architecture merged in Model Commons / Rivendell therefore separates:

`provider/API -> adapter -> offering -> optional residence -> optional Council seat`

This reconnaissance pass deliberately samples only **seven independently owned model-provider systems** and **seven independently owned agent/application systems**. It is a bounded first map, not an attempt to enumerate the whole ecosystem.

A public API, SDK, tool system or agent protocol is evidence that a road may be buildable. It is **not** evidence that Atlas has credentials, authority, budget, safe write capability, webhook support, production readiness or a tested semantic bridge.

## Lane A — seven model-provider systems

| Owner | Surface | Documented machine-facing capability worth investigating | First Atlas proof |
| --- | --- | --- | --- |
| OpenAI | Responses API | tools, custom/function calls, built-in tools, remote MCP, Agents SDK | non-executing Responses fixture with tool-call provenance |
| Anthropic | Claude Messages API | tool use and tool results, client/server tool patterns | typed Messages tool-call/result round-trip |
| Google | Gemini API | function calling; broader ADK/A2A/MCP ecosystem | reconcile direct Gemini candidate separately from existing Lovable-routed Gemini road |
| xAI | Grok / xAI API | built-in tools and custom function calling | distinguish xAI-executed built-ins from client-executed functions |
| Mistral AI | Agents & Conversations | Agent, Conversation and Entry objects plus tools | map external entries to attributable receipts before any runtime call |
| Cohere | Chat / Command | function calling, multi-step tool use, citations | preserve tool and citation provenance in a fixture |
| DeepSeek | DeepSeek API | chat-completion tool calls and OpenAI-compatible client shape | prove the compatibility subset rather than assuming wire/semantic equivalence |

## Lane B — seven agent/application systems

| Owner | Surface | Integration primitives | First Atlas proof |
| --- | --- | --- | --- |
| OpenAI | Agents SDK / Agent Builder | agent handoffs, Responses tools, remote MCP | encode one handoff trace as HIR without importing external authority |
| Google | Agent Development Kit | A2A, MCP, multi-agent orchestration, deployable runtimes | discovery-only A2A fixture with explicit external-agent identity |
| Microsoft | Copilot Studio | connectors, REST API tools, A2A, MCP, Agents SDK / Direct Line | keep connector, REST and A2A paths as separate roads |
| Salesforce | Agentforce | Agent API sessions, sync/stream messages, SDKs, testing API | encode session lifecycle as external events/receipts before write-capable actions |
| Mistral AI | Agents & Conversations | predefined agents, conversations, entries and tools | test partial/orphan conversation recovery |
| Cohere | multi-step tool use | iterative tool planning and results through Chat | represent plan/tool/result sequence as HIR while keeping provider plan text non-authoritative |
| Adobe | Firefly Services | REST APIs, Node SDK, asynchronous job lifecycle, Creative Cloud APIs | specialist image road with explicit async-job provenance; do not call status URLs webhooks |

The second lane is intentionally heterogeneous. It contains agent orchestration systems and one specialist AI execution platform. The common criterion is not product equivalence. The criterion is a documented machine-facing integration surface that can be represented as a bounded Atlas road.

## Protocol posture

The immediate road vocabulary already has enough room for the first pass:

- HTTP/JSON
- OpenAI-compatible chat shapes
- Anthropic Messages
- Google generate-content style interfaces
- MCP
- A2A
- SDK-mediated transports
- unknown / discovery-only

The transport shape and semantic envelope must remain separate. A provider can expose an OpenAI-compatible request shape while differing in models, tool semantics, streaming events, error behavior, usage accounting and authority implications.

## HIR / HSN bridge

Gateway work should not invent a second semantic language per provider. When the Holoñata package seam is ready, provider traffic can be projected into a common experiment shape:

`external request/response -> provider adapter receipt -> HIR -> optional HSN transfer -> receiving system reconstruction`

The canonical comparison happens in HIR. HSN is the compact deterministic transport representation. HSL supplies stable semantic addresses and repeated constructors.

A provider-specific field that cannot be mapped without loss must remain provider-native evidence or declare projection loss. It must not be silently thrown away to make the adapters look uniform.

## Promotion gates

A GatewaySeed may become an observed `ModelProviderAdapter` only after all of the following are evidenced:

1. current official API/protocol documentation is pinned;
2. authentication configuration is referenced by secret **name**, never committed value;
3. request and response fixtures parse deterministically;
4. tool/action capability is separated from authority to execute it;
5. provider errors, timeout, rate-limit and malformed-response paths have explicit failure receipts;
6. semantic projection into HIR either round-trips or records declared loss;
7. provenance identifies provider, offering/model, transport and relevant request/response identifiers;
8. budget/spend boundary is explicit where a request can incur cost;
9. a focused test proves the adapter cannot become a Council residence merely by existing;
10. a separate transition receipt promotes the seed to observed runtime standing.

## Webhooks

Do not infer webhook support from the presence of asynchronous jobs, callbacks, streaming or status URLs. Each webhook/event subscription is a separate transport claim and requires its own documented contract, verification/authentication model, replay/idempotency rules and failure path.

## First implementation artifact

`src/modules/council/gateway-seeds.ts` contains the 7 + 7 bounded seed catalog. The seeds are not added to `MODEL_PROVIDER_ADAPTERS`, `MODEL_OFFERINGS` or `MODEL_ROADS`. They remain research inputs until a later PR supplies the missing runtime evidence.
