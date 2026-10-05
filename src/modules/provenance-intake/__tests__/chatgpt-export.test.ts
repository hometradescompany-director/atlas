import { describe, expect, it } from "vitest";
import { parseChatGptExport } from "@/modules/provenance-intake/chatgpt-export";

describe("ChatGPT export provenance adapter", () => {
  it("maps exported turns into the existing custody contract", () => {
    const turns = parseChatGptExport({
      conversations: [{
        id: "conv-1",
        mapping: {
          root: { id: "root", parent: null, message: null },
          userNode: {
            id: "userNode", parent: "root",
            message: { id: "msg-user", author: { role: "user" }, create_time: 1780617600, content: { content_type: "text", parts: ["Build Atlas."] } },
          },
          assistantNode: {
            id: "assistantNode", parent: "userNode",
            message: { id: "msg-assistant", author: { role: "assistant" }, create_time: 1780617660, content: { content_type: "text", parts: ["Done."] } },
          },
        },
      }],
    }, { accountRef: "acct-opaque", observedAt: "2026-10-05T05:00:00.000Z" });

    expect(turns).toHaveLength(2);
    expect(turns[0]).toMatchObject({
      role: "user",
      content: "Build Atlas.",
      occurredAt: "2026-06-04T00:00:00.000Z",
      source: {
        provider: "chatgpt", accountRef: "acct-opaque", conversationRef: "conv-1",
        messageRef: "msg-user", previousMessageRef: "root", identityStanding: "source_native",
      },
    });
    expect(turns[1].source.previousMessageRef).toBe("msg-user");
  });

  it("keeps missing source timestamps missing", () => {
    const turns = parseChatGptExport({
      conversations: [{
        id: "conv-2",
        mapping: {
          node: { id: "node", parent: null, message: { author: { role: "assistant" }, content: { content_type: "text", parts: ["No timestamp."] } } },
        },
      }],
    }, { accountRef: "acct", observedAt: "2026-10-05T05:00:00.000Z" });

    expect(turns[0]?.occurredAt).toBeNull();
    expect(turns[0]?.observedAt).toBe("2026-10-05T05:00:00.000Z");
    expect(turns[0]?.source.identityStanding).toBe("caller_minted");
  });

  it("does not manufacture turns from empty or non-text content", () => {
    const turns = parseChatGptExport({
      conversations: [{
        id: "conv-3",
        mapping: {
          empty: { id: "empty", parent: null, message: { id: "msg-empty", author: { role: "assistant" }, content: { content_type: "text", parts: [] } } },
          image: { id: "image", parent: null, message: { id: "msg-image", author: { role: "assistant" }, content: { content_type: "multimodal_text", parts: [{ asset_pointer: "opaque" }] } },
        },
      }],
    }, { accountRef: "acct", observedAt: "2026-10-05T05:00:00.000Z" });

    expect(turns).toEqual([]);
  });
});
