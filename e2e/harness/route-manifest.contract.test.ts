import { describe, expect, it } from "vitest";
import {
  generatedRoutePaths,
  hasGeneratedRoute,
  normalizeRoutePath,
} from "./route-manifest";

describe("generated route matching", () => {
  const routes = generatedRoutePaths(`
    fullPath: '/'
    fullPath: '/atlas/hub'
    fullPath: '/more/properties/'
    fullPath: '/more/properties/$id'
    fullPath: '/files/$'
    fullPath: '/atlas/hub'
  `);

  it("extracts unique generated paths", () => {
    expect(routes).toEqual([
      "/",
      "/atlas/hub",
      "/more/properties/",
      "/more/properties/$id",
      "/files/$",
    ]);
  });

  it("normalizes query strings, hashes and trailing slashes", () => {
    expect(normalizeRoutePath("/more/properties/?tab=active#top")).toBe("/more/properties");
  });

  it.each([
    "/",
    "/atlas/hub",
    "/atlas/hub/",
    "/more/properties",
    "/more/properties/property-123?tab=timeline",
    "/files/evidence/receipt.pdf",
  ])("matches the generated route for %s", (href) => {
    expect(hasGeneratedRoute(href, routes)).toBe(true);
  });

  it("rejects paths absent from the generated route tree", () => {
    expect(hasGeneratedRoute("/more/not-a-real-module", routes)).toBe(false);
  });
});
