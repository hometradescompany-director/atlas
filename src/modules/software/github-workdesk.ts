/** Derived observations only: GitHub remains authoritative. */
export const WORKDESK_OWNER = "hometradescompany-director";
export type RepositoryObservation = { name: string; fullName: string; archived: boolean; private: boolean };
export type PullObservation = { repository: string; number: number; title: string; updatedAt: string; createdAt: string; draft: boolean | null };
export type WorkdeskReceipt = {
  id: string; observedAt: string; owner: string; state: "complete" | "partial" | "blocked";
  repositories: RepositoryObservation[]; pulls: PullObservation[]; reportedOpen: number | null;
  reasons: string[]; auditRecorded: boolean;
};
export function repositoryObservation(value: unknown): RepositoryObservation | null {
  if (!value || typeof value !== "object") return null;
  const x = value as Record<string, unknown>;
  const name = x.name;
  if (typeof name !== "string" || !/^[A-Za-z0-9_.-]{1,100}$/.test(name) || name === "." || name === ".." ||
      x.full_name !== WORKDESK_OWNER + "/" + name || typeof x.private !== "boolean" || typeof x.archived !== "boolean") return null;
  return { name, fullName: WORKDESK_OWNER + "/" + name, private: x.private, archived: x.archived };
}
export function pullObservation(value: unknown, allowed: ReadonlySet<string>): PullObservation | null {
  if (!value || typeof value !== "object") return null;
  const x = value as Record<string, unknown>;
  const prefix = "https://api.github.com/repos/" + WORKDESK_OWNER + "/";
  if (typeof x.repository_url !== "string" || !x.repository_url.startsWith(prefix)) return null;
  const repository = x.repository_url.slice(prefix.length);
  if (!allowed.has(repository) || !x.pull_request || x.state !== "open" ||
      typeof x.number !== "number" || !Number.isSafeInteger(x.number) || x.number < 1 ||
      typeof x.title !== "string" || typeof x.updated_at !== "string" || typeof x.created_at !== "string") return null;
  return { repository, number: x.number, title: x.title.slice(0, 240), updatedAt: x.updated_at,
    createdAt: x.created_at, draft: typeof x.draft === "boolean" ? x.draft : null };
}
export function nextAction(pull: PullObservation): string {
  return pull.draft === true ? "Draft: complete author review" : "Verify exact head, base dependencies, reviews and CI before merge";
}
