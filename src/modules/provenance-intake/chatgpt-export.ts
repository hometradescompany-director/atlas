import type { ChatTurnCaptureInput, ChatTurnRole } from "./chat-turn";

type ExportNode = { id?: unknown; parent?: unknown; message?: { id?: unknown; author?: { role?: unknown }; create_time?: unknown; content?: { content_type?: unknown; parts?: unknown } } | null };
type ExportConversation = { id?: unknown; mapping?: Record<string, ExportNode> };
type ChatGptExport = { conversations?: unknown };

function stringValue(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}
function role(value: unknown): ChatTurnRole | null {
  return value === "user" || value === "assistant" || value === "system" || value === "tool" ? value : null;
}
function contentText(message: NonNullable<ExportNode["message"]>): string {
  const parts = message.content?.parts;
  if (!Array.isArray(parts)) return "";
  return parts.filter((part): part is string => typeof part === "string").join("\n").trim();
}
function occurredAt(createTime: unknown): string | null {
  if (typeof createTime === "number" && Number.isFinite(createTime)) return new Date(createTime * 1000).toISOString();
  if (typeof createTime === "string") {
    const ms = Date.parse(createTime);
    if (Number.isFinite(ms)) return new Date(ms).toISOString();
  }
  return null;
}

/**
 * Convert a ChatGPT data-export conversations.json payload into the existing
 * Atlas turn-capture contract. This is an export adapter, not a live account connector.
 */
export function parseChatGptExport(
  input: unknown,
  options: { accountRef: string; observedAt: string },
): ChatTurnCaptureInput[] {
  if (!input || typeof input !== "object") throw new Error("ChatGPT export must be an object");
  if (!Array.isArray((input as ChatGptExport).conversations)) throw new Error("ChatGPT export must contain a conversations array");

  const turns: ChatTurnCaptureInput[] = [];
  for (const rawConversation of (input as ChatGptExport).conversations) {
    if (!rawConversation || typeof rawConversation !== "object") continue;
    const conversation = rawConversation as ExportConversation;
    const conversationRef = stringValue(conversation.id);
    if (!conversationRef || !conversation.mapping) continue;

    for (const [nodeId, node] of Object.entries(conversation.mapping)) {
      const message = node?.message;
      if (!message) continue;
      const messageRef = stringValue(message.id) ?? nodeId;
      const messageRole = role(message.author?.role);
      const content = contentText(message);
      if (!messageRole || !content) continue;

      const parentNodeId = stringValue(node.parent);
      const previousMessageRef = parentNodeId
        ? stringValue(conversation.mapping[parentNodeId]?.message?.id) ?? parentNodeId
        : null;

      turns.push({
        source: {
          provider: "chatgpt",
          accountRef: options.accountRef,
          conversationRef,
          messageRef,
          previousMessageRef,
          identityStanding: message.id ? "source_native" : "caller_minted",
        },
        role: messageRole,
        content,
        occurredAt: occurredAt(message.create_time),
        observedAt: options.observedAt,
      });
    }
  }
  return turns;
}
