// Run with sibling downstream checkouts: node scripts/discover-mcp-directory.mjs ../atlas ../swarm-hub-control
// Writes one JSON directory to stdout. All evidence is read from pinned Git commits.
import { execFileSync } from "node:child_process";
import { basename, resolve } from "node:path";

const manifestPath = ".lovable/mcp/manifest.json";
const adapterPaths = new Map([
  ["src/lib/mcp/causality-gundam.server.ts", "causality-gundam"],
  ["src/integrations/mcp/web-transport.ts", "swarm-home"],
]);

function git(directory, ...args) {
  return execFileSync("git", ["-C", directory, ...args], { encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
}

function discover(directory) {
  const revision = git(directory, "rev-parse", "HEAD").trim();
  const paths = new Set(git(directory, "ls-tree", "-r", "--name-only", "-z", revision).split("\0"));
  const checkout = basename(resolve(directory));
  const entries = [];
  if (paths.has(manifestPath)) {
    const manifest = JSON.parse(git(directory, "show", revision + ":" + manifestPath));
    const name = manifest.mcp?.server?.name;
    if (typeof name !== "string" || !name || typeof manifest.path !== "string" || !Array.isArray(manifest.mcp.tools)) {
      throw new Error(checkout + ": invalid MCP manifest");
    }
    entries.push({ name, checkout, revision, source: manifestPath, route: manifest.path, tools: manifest.mcp.tools.map(tool => tool.name), evidence: "manifest" });
  }
  for (const [source, name] of adapterPaths) {
    if (paths.has(source)) entries.push({ name, checkout, revision, source, evidence: "adapter-source" });
  }
  return entries;
}

const directories = [...new Set(process.argv.slice(2).map(directory => resolve(directory)))].sort();
if (!directories.length) throw new Error("Supply at least one downstream Git checkout");
const entries = directories.flatMap(discover);
process.stdout.write(JSON.stringify({ version: 1, entries }, null, 2) + "\n");
