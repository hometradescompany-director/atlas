export function canonicalMcpResource(origin: string | undefined): string {
  if (!origin || origin !== origin.trim()) {
    throw new Error("VITE_MCP_PUBLIC_ORIGIN must be configured as a canonical HTTPS origin");
  }

  let url: URL;
  try {
    url = new URL(origin);
  } catch {
    throw new Error("VITE_MCP_PUBLIC_ORIGIN must be configured as a canonical HTTPS origin");
  }

  if (
    url.protocol !== "https:" ||
    !url.hostname ||
    url.username ||
    url.password ||
    url.pathname !== "/" ||
    url.search ||
    url.hash
  ) {
    throw new Error("VITE_MCP_PUBLIC_ORIGIN must be configured as a canonical HTTPS origin");
  }

  return new URL("/mcp", url.origin).toString();
}
