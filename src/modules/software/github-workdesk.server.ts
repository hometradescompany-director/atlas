import { WORKDESK_OWNER, repositoryObservation, pullObservation, type WorkdeskReceipt } from "./github-workdesk";
const BASE = "https://connector-gateway.lovable.dev/github";
type Read = (path: string) => Promise<unknown>;
export async function readWorkdeskPage(path: string): Promise<unknown> {
  const connection = process.env["GITHUB_API_KEY"], platform = process.env["LOVABLE_API_KEY"];
  if (!connection || !platform) throw new Error("Workspace GitHub connector is not configured");
  const res = await fetch(BASE + "/" + path, {
    method: "GET", redirect: "error", signal: AbortSignal.timeout(12_000),
    headers: { Accept: "application/vnd.github+json", Authorization: "Bearer " + platform, "X-Connection-Api-Key": connection },
  });
  if (!res.ok) throw new Error("GitHub connector HTTP " + res.status);
  if (!res.body) throw new Error("Empty GitHub response");
  const reader = res.body.getReader(), decoder = new TextDecoder();
  let size = 0, body = "";
  try {
    for (;;) {
      const part = await reader.read();
      if (part.done) break;
      size += part.value.byteLength;
      if (size > 8_000_000) { await reader.cancel(); throw new Error("GitHub page exceeded size ceiling"); }
      body += decoder.decode(part.value, { stream: true });
    }
    return JSON.parse(body + decoder.decode());
  } finally { reader.releaseLock(); }
}
export async function observeEngineeringWorkdesk(read: Read = readWorkdeskPage): Promise<WorkdeskReceipt> {
  const result: WorkdeskReceipt = { id: crypto.randomUUID(), observedAt: new Date().toISOString(), owner: WORKDESK_OWNER,
    state: "blocked", repositories: [], pulls: [], reportedOpen: null, reasons: [], auditRecorded: false };
  let phase = "identity";
  let identityVerified = false;
  try {
    const viewer = await read("user") as { login?: unknown };
    if (viewer?.login !== WORKDESK_OWNER) { result.reasons.push("Connector identity does not match the declared owner"); return result; }
    identityVerified = true;
    phase = "repository enumeration";
    const repos = new Map<string, WorkdeskReceipt["repositories"][number]>();
    for (let page = 1; page <= 10; page++) {
      const rows = await read("user/repos?affiliation=owner&visibility=all&per_page=100&page=" + page);
      if (!Array.isArray(rows)) throw new Error("Unexpected repository response");
      for (const row of rows) {
        const repo = repositoryObservation(row);
        if (repo) repos.set(repo.name, repo);
        else result.reasons.push("A repository entry was outside scope or malformed");
      }
      result.repositories = [...repos.values()].sort((a, b) => a.name.localeCompare(b.name));
      if (rows.length < 100) break;
      if (page === 10) result.reasons.push("Repository pagination ceiling reached");
    }
    if (repos.size === 0) result.reasons.push("Connector enumerated no owned repositories; access may be incomplete");
    phase = "open pull request census";
    const pulls = new Map<string, WorkdeskReceipt["pulls"][number]>();
    for (let page = 1; page <= 10; page++) {
      const response = await read("search/issues?q=" + encodeURIComponent("user:" + WORKDESK_OWNER + " is:pr is:open") + "&sort=created&order=asc&per_page=100&page=" + page) as { total_count?: unknown; incomplete_results?: unknown; items?: unknown };
      if (typeof response?.total_count !== "number" || !Array.isArray(response.items)) throw new Error("Unexpected search response");
      if (result.reportedOpen !== null && result.reportedOpen !== response.total_count) result.reasons.push("Search total changed during observation");
      result.reportedOpen = response.total_count;
      if (response.incomplete_results !== false) result.reasons.push("GitHub search did not certify complete results");
      for (const row of response.items) {
        const pull = pullObservation(row, new Set(repos.keys()));
        if (pull) pulls.set(pull.repository + "#" + pull.number, pull);
        else result.reasons.push("A pull request was outside enumerated scope or malformed");
      }
      result.pulls = [...pulls.values()];
      if (response.items.length < 100) break;
      if (page === 10) result.reasons.push("GitHub search pagination ceiling reached");
    }
    if (result.reportedOpen !== result.pulls.length) result.reasons.push("Observed pull count differs from GitHub search total");
    result.state = result.reasons.length ? "partial" : "complete";
  } catch (error) {
    const msg = error instanceof Error ? error.message : "";
    const safe = /^GitHub connector HTTP [0-9]{3}$/.test(msg) || msg === "Workspace GitHub connector is not configured";
    result.reasons.push(phase + ": " + (safe ? msg : "read failed or malformed response"));
    result.state = identityVerified ? "partial" : "blocked";
  }
  result.reasons = [...new Set(result.reasons)];
  return result;
}
