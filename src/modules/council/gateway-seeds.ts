import type { ModelCapability, ModelTransportProtocol, SemanticEnvelope } from "./model-roads";

export const GATEWAY_SEED_CONTRACT = "GatewaySeed/v0" as const;

export type GatewaySeedStanding = "research-only" | "docs-verified" | "retired";
export type GatewaySeedClass = "model-provider" | "agent-platform" | "specialist-ai-platform";

export interface GatewaySeed {
  id: string;
  owner: string;
  product: string;
  class: GatewaySeedClass;
  standing: GatewaySeedStanding;
  protocolCandidates: readonly ModelTransportProtocol[];
  semanticEnvelopeCandidates: readonly SemanticEnvelope[];
  capabilities: readonly ModelCapability[];
  publicDocs: readonly string[];
  authEnvNames: readonly string[];
  interoperability: readonly string[];
  nextProof: string;
  notes?: string;
}

/**
 * Research seeds are deliberately NOT ModelProviderAdapters.
 *
 * A public API or official documentation is enough to justify investigation,
 * not enough to claim Atlas has credentials, a working transport, a webhook,
 * a safe authority path, budget approval, or runtime readiness.
 */
export const SOVEREIGN_MODEL_PROVIDER_SEEDS: readonly GatewaySeed[] = [
  {
    id: "seed.provider.openai",
    owner: "OpenAI",
    product: "OpenAI API / Responses",
    class: "model-provider",
    standing: "docs-verified",
    protocolCandidates: ["http-json", "mcp", "sdk"],
    semanticEnvelopeCandidates: ["natural-language", "json", "native"],
    capabilities: ["respond_text", "reason", "code", "tool_calling", "search", "vision", "image_generation", "audio_input", "audio_output", "agentic_task"],
    publicDocs: [
      "https://platform.openai.com/docs/quickstart",
      "https://platform.openai.com/docs/api-reference/introduction",
    ],
    authEnvNames: ["OPENAI_API_KEY"],
    interoperability: ["Responses API tools", "function/custom tools", "remote MCP", "Agents SDK"],
    nextProof: "Build a non-executing adapter fixture against the current Responses request/response schema, then validate secret handling and tool-call provenance.",
  },
  {
    id: "seed.provider.anthropic",
    owner: "Anthropic",
    product: "Claude API / Messages",
    class: "model-provider",
    standing: "docs-verified",
    protocolCandidates: ["http-json", "mcp", "sdk"],
    semanticEnvelopeCandidates: ["natural-language", "json", "native"],
    capabilities: ["respond_text", "reason", "code", "tool_calling", "vision", "agentic_task"],
    publicDocs: ["https://docs.anthropic.com/en/docs/agents-and-tools/tool-use/overview"],
    authEnvNames: ["ANTHROPIC_API_KEY"],
    interoperability: ["Messages API tool use", "client/server tools", "MCP ecosystem"],
    nextProof: "Validate current Messages tool-call schema and a typed tool-result round-trip without executing an external tool.",
  },
  {
    id: "seed.provider.google",
    owner: "Google",
    product: "Gemini API",
    class: "model-provider",
    standing: "docs-verified",
    protocolCandidates: ["google-generate-content", "sdk", "a2a", "mcp"],
    semanticEnvelopeCandidates: ["natural-language", "json", "native"],
    capabilities: ["respond_text", "reason", "code", "tool_calling", "search", "vision", "image_generation", "audio_input", "audio_output", "agentic_task"],
    publicDocs: [
      "https://ai.google.dev/gemini-api/docs/function-calling",
      "https://google.github.io/adk-docs/",
    ],
    authEnvNames: ["GEMINI_API_KEY", "GOOGLE_API_KEY"],
    interoperability: ["Gemini function calling", "Google ADK", "A2A", "MCP"],
    nextProof: "Reconcile the existing Lovable-routed Gemini road with a direct Gemini candidate without treating them as the same transport.",
    notes: "Atlas already has an observed Gemini route through the Lovable AI Gateway; this seed is for a distinct direct/provider path.",
  },
  {
    id: "seed.provider.xai",
    owner: "xAI",
    product: "xAI API / Grok",
    class: "model-provider",
    standing: "docs-verified",
    protocolCandidates: ["http-json", "sdk"],
    semanticEnvelopeCandidates: ["natural-language", "json", "native"],
    capabilities: ["respond_text", "reason", "tool_calling", "search", "code", "image_generation", "agentic_task"],
    publicDocs: [
      "https://docs.x.ai/developers/tools/overview",
      "https://docs.x.ai/developers/tools/function-calling",
    ],
    authEnvNames: ["XAI_API_KEY"],
    interoperability: ["built-in tools", "custom function calling", "parallel function calling"],
    nextProof: "Fixture the current tool-call envelope and distinguish server-executed built-ins from client-executed custom tools.",
  },
  {
    id: "seed.provider.mistral",
    owner: "Mistral AI",
    product: "Mistral API / Agents & Conversations",
    class: "model-provider",
    standing: "docs-verified",
    protocolCandidates: ["http-json", "sdk"],
    semanticEnvelopeCandidates: ["natural-language", "json", "native"],
    capabilities: ["respond_text", "reason", "code", "tool_calling", "agentic_task"],
    publicDocs: ["https://docs.mistral.ai/studio/agents/agents-api"],
    authEnvNames: ["MISTRAL_API_KEY"],
    interoperability: ["Agents API", "Conversations API", "tools"],
    nextProof: "Model Agent, Conversation and Entry objects as non-authoritative external receipts before adding any callable transport.",
  },
  {
    id: "seed.provider.cohere",
    owner: "Cohere",
    product: "Cohere Chat / Command",
    class: "model-provider",
    standing: "docs-verified",
    protocolCandidates: ["http-json", "sdk"],
    semanticEnvelopeCandidates: ["natural-language", "json", "native"],
    capabilities: ["respond_text", "reason", "tool_calling", "search", "agentic_task", "embeddings"],
    publicDocs: [
      "https://docs.cohere.com/v2/docs/tool-use-overview/",
      "https://docs.cohere.com/docs/tools",
    ],
    authEnvNames: ["COHERE_API_KEY"],
    interoperability: ["Chat tool use", "multi-step tool use", "citations"],
    nextProof: "Validate tool definition/result projection and citation provenance before considering an adapter observed.",
  },
  {
    id: "seed.provider.deepseek",
    owner: "DeepSeek",
    product: "DeepSeek API",
    class: "model-provider",
    standing: "docs-verified",
    protocolCandidates: ["openai-compatible-chat", "http-json", "sdk"],
    semanticEnvelopeCandidates: ["natural-language", "json", "native"],
    capabilities: ["respond_text", "reason", "code", "tool_calling", "agentic_task"],
    publicDocs: ["https://api-docs.deepseek.com/guides/tool_calls/"],
    authEnvNames: ["DEEPSEEK_API_KEY"],
    interoperability: ["OpenAI-compatible client shape", "tool calls", "chat completions"],
    nextProof: "Confirm the currently documented compatibility subset and model the differences rather than assuming OpenAI-wire equivalence.",
  },
];

/**
 * Seven independently owned application/orchestration surfaces worth roadwork.
 * They are not asserted to be equivalent products. Their common property is a
 * documented machine-facing integration surface that can participate in a
 * bounded Atlas adapter investigation.
 */
export const AGENT_PLATFORM_SEEDS: readonly GatewaySeed[] = [
  {
    id: "seed.agent.openai",
    owner: "OpenAI",
    product: "Agents SDK / Agent Builder",
    class: "agent-platform",
    standing: "docs-verified",
    protocolCandidates: ["sdk", "mcp", "http-json"],
    semanticEnvelopeCandidates: ["natural-language", "json", "native"],
    capabilities: ["agentic_task", "tool_calling", "respond_text", "reason"],
    publicDocs: ["https://platform.openai.com/docs/quickstart"],
    authEnvNames: ["OPENAI_API_KEY"],
    interoperability: ["Agents SDK", "handoffs", "Responses tools", "remote MCP"],
    nextProof: "Represent one handoff trace as HIR without granting the external agent Atlas authority.",
  },
  {
    id: "seed.agent.google-adk",
    owner: "Google",
    product: "Agent Development Kit (ADK)",
    class: "agent-platform",
    standing: "docs-verified",
    protocolCandidates: ["a2a", "mcp", "sdk", "http-json"],
    semanticEnvelopeCandidates: ["natural-language", "json", "native"],
    capabilities: ["agentic_task", "tool_calling", "code", "search", "reason"],
    publicDocs: ["https://google.github.io/adk-docs/", "https://adk.dev/llms.txt"],
    authEnvNames: [],
    interoperability: ["A2A", "MCP", "multi-agent", "Cloud Run / Agent Runtime deployment"],
    nextProof: "Create a discovery-only A2A manifest fixture and verify agent-card identity/provenance before any task delegation.",
  },
  {
    id: "seed.agent.microsoft-copilot-studio",
    owner: "Microsoft",
    product: "Copilot Studio",
    class: "agent-platform",
    standing: "docs-verified",
    protocolCandidates: ["a2a", "mcp", "http-json", "sdk"],
    semanticEnvelopeCandidates: ["natural-language", "json", "native"],
    capabilities: ["agentic_task", "tool_calling", "search", "respond_text"],
    publicDocs: [
      "https://learn.microsoft.com/microsoft-copilot-studio",
      "https://learn.microsoft.com/en-us/microsoft-copilot-studio/add-agent-agent-to-agent",
    ],
    authEnvNames: [],
    interoperability: ["Power Platform connectors", "REST API tools", "A2A", "MCP", "Agents SDK / Direct Line"],
    nextProof: "Choose one read-only public/API fixture and model connector, A2A and REST-tool paths as separate road classes.",
  },
  {
    id: "seed.agent.salesforce-agentforce",
    owner: "Salesforce",
    product: "Agentforce",
    class: "agent-platform",
    standing: "docs-verified",
    protocolCandidates: ["http-json", "sdk"],
    semanticEnvelopeCandidates: ["natural-language", "json", "native"],
    capabilities: ["agentic_task", "tool_calling", "respond_text", "search"],
    publicDocs: [
      "https://developer.salesforce.com/docs/ai/agentforce/guide/get-started-agents.html",
      "https://developer.salesforce.com/docs/ai/agentforce/references/agent-api",
    ],
    authEnvNames: [],
    interoperability: ["Agent API", "REST sessions", "streaming", "SDKs", "testing API"],
    nextProof: "Model start/send/end session lifecycle as external event receipts before considering any write-capable tool integration.",
  },
  {
    id: "seed.agent.mistral-agents",
    owner: "Mistral AI",
    product: "Mistral Agents & Conversations",
    class: "agent-platform",
    standing: "docs-verified",
    protocolCandidates: ["http-json", "sdk"],
    semanticEnvelopeCandidates: ["natural-language", "json", "native"],
    capabilities: ["agentic_task", "tool_calling", "respond_text", "reason"],
    publicDocs: ["https://docs.mistral.ai/studio/agents/agents-api"],
    authEnvNames: ["MISTRAL_API_KEY"],
    interoperability: ["Agents", "Conversations", "Entries", "tools"],
    nextProof: "Map Conversation Entries to witnessed transition receipts and test orphaned/partial conversation recovery.",
  },
  {
    id: "seed.agent.cohere-multistep",
    owner: "Cohere",
    product: "Cohere multi-step tool use",
    class: "agent-platform",
    standing: "docs-verified",
    protocolCandidates: ["http-json", "sdk"],
    semanticEnvelopeCandidates: ["natural-language", "json", "native"],
    capabilities: ["agentic_task", "tool_calling", "search", "respond_text", "reason"],
    publicDocs: ["https://docs.cohere.com/v1/docs/multi-step-tool-use"],
    authEnvNames: ["COHERE_API_KEY"],
    interoperability: ["multi-step tool use", "Chat API", "citations"],
    nextProof: "Capture a multi-step plan/tool/result sequence as HIR events and relations, keeping provider plan text non-authoritative.",
  },
  {
    id: "seed.agent.adobe-firefly",
    owner: "Adobe",
    product: "Firefly Services",
    class: "specialist-ai-platform",
    standing: "docs-verified",
    protocolCandidates: ["http-json", "sdk"],
    semanticEnvelopeCandidates: ["natural-language", "json", "native"],
    capabilities: ["image_generation", "agentic_task"],
    publicDocs: [
      "https://developer.adobe.com/firefly-services/docs/firefly-api/",
      "https://developer.adobe.com/firefly-services/docs/guides/",
    ],
    authEnvNames: ["FIREFLY_SERVICES_CLIENT_ID", "FIREFLY_SERVICES_CLIENT_SECRET"],
    interoperability: ["REST APIs", "Node SDK", "asynchronous job status", "Creative Cloud APIs"],
    nextProof: "Model async job creation/status/result as a specialist road with explicit provenance and no assumption that job URLs are webhooks.",
  },
];

export interface GatewaySeedViolation {
  code: "duplicate-id" | "missing-docs" | "runtime-claim" | "secret-shaped-env";
  id: string;
  message: string;
}

const looksSecretShaped = (value: string): boolean =>
  value.includes("=") || value.includes(" ") || value.startsWith("sk-") || value.startsWith("Bearer ");

export const gatewaySeedViolations = (
  seeds: readonly GatewaySeed[] = [...SOVEREIGN_MODEL_PROVIDER_SEEDS, ...AGENT_PLATFORM_SEEDS],
): GatewaySeedViolation[] => {
  const issues: GatewaySeedViolation[] = [];
  const ids = new Set<string>();
  for (const seed of seeds) {
    if (ids.has(seed.id)) issues.push({ code: "duplicate-id", id: seed.id, message: "Gateway seed id is duplicated." });
    ids.add(seed.id);
    if (seed.publicDocs.length === 0) issues.push({ code: "missing-docs", id: seed.id, message: "Research seed has no public documentation evidence." });
    if (seed.standing === "research-only" && seed.nextProof.trim().length === 0) {
      issues.push({ code: "runtime-claim", id: seed.id, message: "Research-only seed must state its next proof rather than imply runtime readiness." });
    }
    for (const envName of seed.authEnvNames) {
      if (looksSecretShaped(envName)) issues.push({ code: "secret-shaped-env", id: seed.id, message: `Only environment-variable names may be stored: ${envName}` });
    }
  }
  return issues;
};

export const GATEWAY_SEED_INVARIANTS: readonly string[] = [
  "A documentation-verified seed is not a connected Atlas road.",
  "A public API does not imply credentials, authority, budget, safety or webhook availability.",
  "Provider/model identity is separate from agent-platform identity and from Atlas Council residence.",
  "OpenAI-compatible wire shape is not semantic equivalence and must be tested as a compatibility subset.",
  "A2A, MCP, REST, SDK and gateway transports remain distinct roads even when they reach the same owner.",
  "Only environment-variable names may be committed; secret values never enter the seed catalog.",
  "Promotion from seed to observed ModelProviderAdapter requires a separate receipt and focused test.",
];
