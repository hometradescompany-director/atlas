// Council/v0 — OpenAI Agents SDK adapter. SERVER ONLY.
//
// This adapter gives the existing Sol seat a bounded OpenAI transport. It does
// not expose tools, handoffs, sessions, repository writes or any other action
// surface. Council/v0 remains advisory-only.

import { Agent, run } from "@openai/agents";

export const OPENAI_COUNCIL_MODEL = "gpt-5.6-sol" as const;
export const OPENAI_COUNCIL_MAX_TURNS = 1 as const;
export const OPENAI_COUNCIL_MAX_OUTPUT_TOKENS = 700 as const;
export const OPENAI_COUNCIL_TIMEOUT_MS = 45_000 as const;

const SYSTEM = [
  "You hold an advisory seat on an Atlas council.",
  "You are one voice among several; other seats answer the same question separately.",
  "You have no authority over Atlas, its repository, its data or any external system.",
  "You cannot take actions, call tools, hand off work, or make decisions.",
  "Offer only an opinion, concern, or question.",
  "Be concise and specific. Say plainly when you do not know.",
].join(" ");

export interface OpenAICouncilCallResult {
  outcome: "spoken" | "failed";
  text: string;
  evidence: string[];
  latencyMs: number;
}

export async function callOpenAICouncilSeat(
  seatId: string,
  prompt: string,
): Promise<OpenAICouncilCallResult> {
  const started = Date.now();

  if (!process.env["OPENAI_API_KEY"]) {
    return {
      outcome: "failed",
      text: "",
      evidence: ["refused: missing configuration OPENAI_API_KEY"],
      latencyMs: 0,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), OPENAI_COUNCIL_TIMEOUT_MS);

  try {
    const agent = new Agent({
      name: `Atlas Council / ${seatId}`,
      instructions: `${SYSTEM} Your seat name is "${seatId}".`,
      model: OPENAI_COUNCIL_MODEL,
      tools: [],
      handoffs: [],
      modelSettings: {
        maxTokens: OPENAI_COUNCIL_MAX_OUTPUT_TOKENS,
        timeoutMs: OPENAI_COUNCIL_TIMEOUT_MS,
        toolChoice: "none",
        text: { verbosity: "low" },
      },
    });

    const result = await run(agent, prompt, {
      maxTurns: OPENAI_COUNCIL_MAX_TURNS,
      signal: controller.signal,
    });

    const text = typeof result.finalOutput === "string"
      ? result.finalOutput.trim()
      : "";

    if (!text) {
      return {
        outcome: "failed",
        text: "",
        evidence: [
          `openai-agents-sdk ${OPENAI_COUNCIL_MODEL}`,
          "failed: empty completion",
        ],
        latencyMs: Date.now() - started,
      };
    }

    return {
      outcome: "spoken",
      text,
      evidence: [
        `openai-agents-sdk ${OPENAI_COUNCIL_MODEL}`,
        "transport: OpenAI Responses API",
        "tools: none",
        "handoffs: none",
      ],
      latencyMs: Date.now() - started,
    };
  } catch (error) {
    const aborted =
      controller.signal.aborted ||
      (error instanceof Error && error.name === "AbortError");

    return {
      outcome: "failed",
      text: "",
      evidence: [
        `openai-agents-sdk ${OPENAI_COUNCIL_MODEL}`,
        aborted
          ? `failed: timeout after ${OPENAI_COUNCIL_TIMEOUT_MS}ms`
          : "failed: transport or provider error",
      ],
      latencyMs: Date.now() - started,
    };
  } finally {
    clearTimeout(timer);
  }
}
