// Human Seed Ingress — a bounded contract over the existing Steward Research loop.
//
// This is NOT a new registry, authority layer, queue, council or runtime. A seed
// is normalised here, then stored as an existing research_mission and preserved
// on the system event spine. Promotion remains a separate human-reviewed act.

export const HUMAN_SEED_CONTRACT = "HumanSeedIngress/v0" as const;
export const HUMAN_SEED_MAX_TITLE = 160;
export const HUMAN_SEED_MAX_TEXT = 8_000;
export const HUMAN_SEED_MAX_TAGS = 12;
export const HUMAN_SEED_MAX_TAG_LENGTH = 48;

export interface HumanSeedInput {
  title?: string;
  text: string;
  tags?: string[];
}

export interface HumanSeedDraft {
  contract: typeof HUMAN_SEED_CONTRACT;
  title: string;
  text: string;
  tags: string[];
}

function deriveTitle(text: string): string {
  const firstLine = text.split(/\r?\n/, 1)[0]?.trim() ?? "";
  const candidate = firstLine || text.trim();
  return candidate.slice(0, HUMAN_SEED_MAX_TITLE) || "Untitled seed";
}

export function normaliseHumanSeed(input: HumanSeedInput): HumanSeedDraft {
  if (!input || typeof input !== "object") throw new Error("Invalid seed input.");

  const text = typeof input.text === "string" ? input.text.trim() : "";
  if (!text) throw new Error("A seed needs some human-authored text.");
  if (text.length > HUMAN_SEED_MAX_TEXT) {
    throw new Error(`Seed text exceeds ${HUMAN_SEED_MAX_TEXT} characters.`);
  }

  const explicitTitle = typeof input.title === "string" ? input.title.trim() : "";
  const title = (explicitTitle || deriveTitle(text)).slice(0, HUMAN_SEED_MAX_TITLE);

  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of Array.isArray(input.tags) ? input.tags : []) {
    if (typeof raw !== "string") continue;
    const tag = raw.trim().toLowerCase().slice(0, HUMAN_SEED_MAX_TAG_LENGTH);
    if (!tag || seen.has(tag)) continue;
    seen.add(tag);
    tags.push(tag);
    if (tags.length >= HUMAN_SEED_MAX_TAGS) break;
  }

  return { contract: HUMAN_SEED_CONTRACT, title, text, tags };
}

export const HUMAN_SEED_INVARIANTS: readonly string[] = [
  "A human seed is input and evidence, never authority.",
  "The original human text is preserved on the event spine before any model interpretation.",
  "A seed reuses the existing research_missions identity and Steward Research loop; no parallel idea registry is created.",
  "Mining, modelling and Council discussion may challenge or transform interpretations without rewriting the submitted seed event.",
  "Council membership, model agreement, recurrence or semantic gravity cannot promote a seed by themselves.",
  "Promotion remains a separate human-reviewed transition under existing Steward Research controls.",
];
