import { describe, it, expect } from "vitest";
import { observeEngineeringWorkdesk } from "../github-workdesk.server";
import { WORKDESK_OWNER, nextAction } from "../github-workdesk";
import { contextualCreation } from "@/contracts/reality-generator/contextual-create";
const repo = { name: "atlas", full_name: WORKDESK_OWNER + "/atlas", private: false, archived: false };
const pull = { repository_url: "https://api.github.com/repos/" + WORKDESK_OWNER + "/atlas", pull_request: {}, state: "open", number: 175, title: "Foundation", created_at: "2026-01-01", updated_at: "2026-01-02", draft: false };
describe("Engineering Workdesk", () => {
  it("enumerates owned repository PRs without installation enumeration", async () => {
    const result = await observeEngineeringWorkdesk(async path => path === "user" ? { login: WORKDESK_OWNER } : path.startsWith("user/repos?") ? [repo] : { total_count: 1, incomplete_results: false, items: [pull] });
    expect(result.state).toBe("complete"); expect(result.pulls).toHaveLength(1); expect(result.repositories).toHaveLength(1);
    expect(nextAction(result.pulls[0]!)).toContain("Verify exact head"); expect(result.auditRecorded).toBe(false);
  });
  it("rejects a different viewer before any repo read", async () => {
    const calls: string[] = [];
    const result = await observeEngineeringWorkdesk(async path => { calls.push(path); return { login: "other" }; });
    expect(result.state).toBe("blocked"); expect(calls).toEqual(["user"]);
  });
  it("marks missing access or outside-scope PRs as partial", async () => {
    const result = await observeEngineeringWorkdesk(async path => path === "user" ? { login: WORKDESK_OWNER } : path.startsWith("user/repos?") ? [repo] : { total_count: 2, incomplete_results: false, items: [pull, { ...pull, repository_url: "https://api.github.com/repos/other/repo" }] });
    expect(result.state).toBe("partial"); expect(result.pulls).toHaveLength(1);
  });
  it("does not expose arbitrary provider errors", async () => {
    const result = await observeEngineeringWorkdesk(async () => { throw new Error("private-token-value"); });
    expect(JSON.stringify(result)).not.toContain("private-token-value"); expect(result.state).toBe("blocked");
  });
  it("routes only to actual registered creation forms", () => {
    expect(contextualCreation("/more/cloud/")?.id).toBe("custody-bucket");
    expect(contextualCreation("/customers")?.id).toBe("customer");
    expect(contextualCreation("/quotes")?.mode).toBe("route");
    expect(contextualCreation("/more/software/github")).toBeNull();
    expect(contextualCreation("/customers/123")).toBeNull();
    expect(contextualCreation("constructor")).toBeNull();
  });
});
