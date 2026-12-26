import { spawn, type ChildProcess } from "node:child_process";
import type { TestProject } from "vitest/node";
import { BASE_URL } from "./page";
import { startSupabaseFixture } from "./supabase-fixture";

declare module "vitest" {
  export interface ProvidedContext {
    e2eSupabaseUrl: string;
  }
}

async function reachable(url: string) {
  try {
    const r = await fetch(url, { redirect: "manual" });
    return r.status > 0;
  } catch {
    return false;
  }
}

/** Reuse a running dev server (the Lovable sandbox keeps :8080 up); otherwise start one. */
export default async function setup(project: TestProject) {
  const supabase = await startSupabaseFixture();
  project.provide("e2eSupabaseUrl", supabase.url);
  process.env["SUPABASE_URL"] = supabase.url;
  process.env["SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_e2e";
  process.env["VITE_SUPABASE_URL"] = supabase.url;
  process.env["VITE_SUPABASE_PUBLISHABLE_KEY"] = "sb_publishable_e2e";
  process.env["VITE_MCP_PUBLIC_ORIGIN"] = "https://atlas.example.test";

  let server: ChildProcess | undefined;
  if (!(await reachable(BASE_URL))) {
    server = spawn("bun", ["run", "dev"], { stdio: "inherit", env: process.env });
  }
  const deadline = Date.now() + 120_000;
  while (!(await reachable(BASE_URL))) {
    if (Date.now() > deadline) {
      server?.kill();
      await supabase.close();
      throw new Error(`Dev server did not answer at ${BASE_URL} within 120s`);
    }
    await new Promise((r) => setTimeout(r, 1000));
  }
  try {
    const response = await fetch(new URL("/.well-known/oauth-protected-resource", BASE_URL));
    const metadata = await response.json();
    if (!response.ok || metadata.resource !== "https://atlas.example.test/mcp") {
      throw new Error("MCP metadata does not use the E2E fixture origin");
    }
  } catch (error) {
    server?.kill();
    await supabase.close();
    throw new Error(
      "E2E server must be started with VITE_MCP_PUBLIC_ORIGIN=https://atlas.example.test",
      { cause: error },
    );
  }
  return async () => {
    server?.kill();
    await supabase.close();
  };
}
