import { readFileSync } from "node:fs";
import { resolve } from "node:path";

export function generatedRoutePaths(source: string): string[] {
  return Array.from(source.matchAll(/fullPath:\s*'([^']+)'/g), (match) => match[1]!)
    .filter((path, index, paths) => paths.indexOf(path) === index);
}

export function loadGeneratedRoutePaths(): string[] {
  return generatedRoutePaths(
    readFileSync(resolve(process.cwd(), "src/routeTree.gen.ts"), "utf8"),
  );
}

export function normalizeRoutePath(href: string): string {
  const path = new URL(href, "http://atlas.test").pathname;
  if (path === "/") return path;
  return path.replace(/\/+$/, "");
}

function routePattern(path: string): RegExp {
  const normalized = normalizeRoutePath(path);
  const segments = normalized.split("/").map((segment) => {
    if (segment === "$") return ".*";
    if (segment.startsWith("$")) return "[^/]+";
    return segment.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  });
  return new RegExp(`^${segments.join("/")}/?$`);
}

export function hasGeneratedRoute(href: string, routes: string[]): boolean {
  const path = normalizeRoutePath(href);
  return routes.some((route) => routePattern(route).test(path));
}
