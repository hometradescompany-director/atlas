import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const route = readFileSync(
  "src/routes/api/public/hooks/chatgpt-provenance.ts",
  "utf8",
);

describe("ChatGPT provenance auth boundary", () => {
  it("uses the existing Atlas Gateway instead of a route-local shared secret", () => {
    expect(route).toContain("serveGateway(");
    expect(route).toContain('verb: "observe", subjectKind: "continuity.chat_turn"');
    expect(route).not.toContain("CHATGPT_PROVENANCE_INGEST_SECRET");
    expect(route).not.toContain("x-provenance-secret");
    expect(route).not.toContain("process.env");
  });

  it("keeps provenance intake behind an observation capability", () => {
    expect(route).toContain("captureChatTurn(input)");
    expect(route).not.toContain('verb: "propose"');
    expect(route).not.toContain('verb: "read"');
  });
});
