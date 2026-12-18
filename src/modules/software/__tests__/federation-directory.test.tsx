import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// The barrel also exports the live event stream. Keep both rendered components
// real while avoiding unrelated server/database imports in this static view test.
vi.mock("@/components/htc", async () => ({
  ...(await import("@/components/htc/HtcCard")),
  ...(await import("@/components/htc/SectionHeader")),
}));

import { Route } from "@/routes/_app.more.software.federation";

describe("federation directory rendered front doors", () => {
  const render = () => renderToStaticMarkup(createElement(Route.options.component!));

  it("makes all three workbenches reachable with distinct owner anchors", () => {
    const html = render();
    expect(html.includes('aria-label="Workbench directory"')).toBe(true);
    for (const id of ["evidence-drift-workbench", "readiness-board", "swarm-home-hub"]) {
      expect(html.includes(`href="#federation-${id}"`)).toBe(true);
      expect(html.includes(`id="federation-${id}"`)).toBe(true);
    }
    expect(html.includes('href="https://atlas-build-release-readiness-board.gracefulalchemist.chatgpt.site/"')).toBe(true);
    expect(html.includes('href="https://github.com/hometradescompany-director/Swarm-Home-Hub/blob/f7a0b8e3cdfe6e7c4960da5924db78c25263f2a7/docs/BROWSER_WORKBENCH.md"')).toBe(true);
  });

  it("keeps project editors and internal Atlas navigation distinct", () => {
    const html = render();
    expect(html.includes('href="https://lovable.dev/projects/995593f6-bb03-4373-a951-10f637970a0d"')).toBe(true);
    expect(html.includes('href="/more/homeflow-integration"')).toBe(true);
    expect(html.includes("Open owner project (sign-in required)")).toBe(true);
    expect(html.includes("Open declared external reference")).toBe(true);
    expect(html.includes('href="/atlas/holons"')).toBe(false);
  });
});
