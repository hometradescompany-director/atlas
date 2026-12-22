/**
 * Reconcile existing A1-A1 / Alice evidence without inventing runtime authority.
 * Product identity and perspective doctrine are distinct evidence classes.
 */
import { SUBJECTS } from "./subjects";

export interface PerspectiveStanding {
  readonly subjectId: string;
  readonly hasDeclaredPerspective: boolean;
  readonly hasObservedRuntime: boolean;
  readonly promotedToHolon: boolean;
  readonly classification: string;
  readonly evidenceSources: readonly string[];
}

export function perspectiveStanding(subjectId: "alice" | "a1-a1"): PerspectiveStanding {
  const subject = SUBJECTS.find((candidate) => candidate.id === subjectId);
  if (!subject) throw new Error("Perspective subject missing from canonical registry");
  const evidenceSources = subject.evidence.map((e) => e.source);
  return {
    subjectId,
    hasDeclaredPerspective: evidenceSources.some((s) => s.includes("mem/doctrine/")),
    // Evidence of a code file alone is not proof of a running identity.
    hasObservedRuntime: false,
    promotedToHolon: subject.promotedToHolon,
    classification: subject.currentClassification,
    evidenceSources,
  };
}
