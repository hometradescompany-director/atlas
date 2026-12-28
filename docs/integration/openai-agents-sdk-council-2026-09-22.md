# OpenAI Agents SDK Council road — implementation receipt, 2026-09-22

Decision actor: Jarrod Cobb. Continuing steward: Endless Technologies.

## Decision

Bind the existing **Sol** Council/Model Commons identity to the official
OpenAI Agents SDK alongside the already-evidenced Gemini road.

This is a binding of an existing identity, not a new Council seat and not a
second provider registry.

## Architectural answers

### What owns it?

No new truth owner is created.

- Council/v0 continues to own advisory session/turn semantics.
- Model Commons continues to project residence/binding state.
- Model roads continue to describe provider/adaptor/offering topology.
- OpenAI owns its provider runtime and API behavior.
- Atlas remains the owner of Atlas identity, evidence, permissions and event
  semantics.

### What does it know?

The Sol binding knows only:

- provider: OpenAI;
- transport: official `@openai/agents` SDK;
- model: `gpt-5.6-sol`;
- configuration name: `OPENAI_API_KEY`;
- bounded advisory prompt and final text output.

The configuration value itself is never written to Council state, evidence,
turns or documentation.

### What events does it emit?

This slice adds no new Atlas event vocabulary. Council turns retain the existing
turn/evidence path. A later provider-trace bridge must reconcile against the
existing AI-agent and gateway event vocabulary before adding event names.

### What relationships does it maintain?

- Sol seat -> OpenAI Agents SDK model road;
- model road -> OpenAI adapter;
- adapter -> `OPENAI_API_KEY` configuration name;
- Council turn -> provider/model evidence string.

No relationship grants authority.

## Runtime boundary

The OpenAI road is implemented in:

`src/modules/council/openai-agents.server.ts`

The adapter creates one text Agent with:

- explicit `gpt-5.6-sol` model;
- no function tools;
- no MCP servers;
- no handoffs;
- one maximum agent turn;
- bounded output tokens;
- bounded timeout;
- `toolChoice: "none"`.

The Agents SDK may provide much broader agentic capability, but Council/v0 does
not inherit those capabilities merely because the transport can support them.

## Gemini parity

Gemini remains connected through the Lovable AI Gateway when
`LOVABLE_API_KEY` is present.

Sol becomes connected through the OpenAI Agents SDK when `OPENAI_API_KEY` is
present.

Both remain advisory-only and both retain the same literal
`grantsAuthority: false` Council invariant.

## Source standing

The implementation was reconciled against OpenAI's first-party Agents SDK
documentation on 2026-09-22. The official TypeScript SDK documents:

- installation through `@openai/agents`;
- Agent + `run()` execution;
- `OPENAI_API_KEY` as the standard OpenAI credential;
- explicit model selection including `gpt-5.6-sol`;
- `maxTurns`, abort signals and model settings;
- `maxTokens`, `timeoutMs` and `toolChoice` model settings.

Public documentation is evidence for the external API contract. Repository code
is the evidence that Atlas actually implements the road.

## Non-claims

This change does not claim:

- access to private OpenAI internal swarm infrastructure;
- that ChatGPT account state is available to Atlas;
- that Sol's name grants OpenAI identity or authority;
- that an OpenAI model can mutate Atlas;
- that Agents SDK tools, MCP, handoffs, sandbox or computer use are enabled in
  Council/v0;
- that presence in Model Commons creates routing priority or trust.

## Acceptance chain

```
Sol identity
  -> evidenced provider/model/transport binding
  -> configuration presence
  -> bounded Agents SDK call
  -> advisory text result or explicit failure
  -> existing Council turn/evidence projection
```

A failure remains a failure. Missing configuration remains typed unavailable.
No fallback silently impersonates Sol through another provider.
