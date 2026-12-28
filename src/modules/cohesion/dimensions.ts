export const COHESION_DIMENSIONS = [
  'goal',
  'model',
  'reality',
  'temporal',
  'social',
  'provenance',
] as const

export type CohesionDimension = (typeof COHESION_DIMENSIONS)[number]
export type CohesionEffect = 'supporting' | 'counterevidence' | 'unknown' | 'context'
export type CohesionPosture = 'supported' | 'mixed' | 'contradicted' | 'insufficient_evidence'

export interface CohesionIndicatorDefinition {
  key: string
  diagnostic: boolean
  description: string
}

export interface CohesionObservation {
  /** Stable identity of the observation/retelling event itself. The event survives even when its claim is disproved. */
  eventRef: string
  dimension: CohesionDimension
  indicator: string
  effect: CohesionEffect
  /** Evidence supporting the effect. Unknown observations may legitimately lack evidence. */
  evidenceRef?: string
  /** Optional lineage pointer to the earlier event/claim being re-examined. */
  aboutEventRef?: string
  note?: string
}

export interface ContinuityCue {
  eventRef: string
  dimension: CohesionDimension
  reason: 'cohesion_mismatch'
  preservesEvent: true
  aboutEventRef?: string
  evidenceRef?: string
  recommendation: 'reinspect_lineage_or_resume_stalled_timeline'
}

export interface CohesionAssessment {
  dimension: CohesionDimension
  posture: CohesionPosture
  coverage: number
  diagnosticObserved: number
  diagnosticTotal: number
  supportingEvidence: number
  counterevidence: number
  unknownEvidence: number
  contextObservations: number
  preservedEvents: string[]
  continuityCues: ContinuityCue[]
}

/**
 * v0.1 answers the question "cohesion with what?" using six independent lenses.
 * No global cohesion score is produced because disagreement between dimensions is information.
 */
export const COHESION_INDICATORS = {
  goal: [
    { key: 'declared_target', diagnostic: true, description: 'A target or intended state is explicitly declared.' },
    { key: 'action_alignment', diagnostic: true, description: 'Observed actions are consistent with the declared target.' },
    { key: 'progress_evidence', diagnostic: true, description: 'Observable state changes reduce distance to the declared target.' },
    { key: 'course_correction', diagnostic: true, description: 'Contrary evidence can change the route without silently changing the target.' },
  ],
  model: [
    { key: 'internal_consistency', diagnostic: true, description: 'The model does not depend on unresolved internal contradiction being ignored.' },
    { key: 'assumption_visibility', diagnostic: true, description: 'Load-bearing assumptions are explicit and inspectable.' },
    { key: 'contradiction_handling', diagnostic: true, description: 'Conflicting evidence is represented rather than flattened away.' },
    { key: 'predictive_contact', diagnostic: true, description: 'The model is exposed to observations that can support, refine, or weaken it.' },
  ],
  reality: [
    { key: 'external_observation', diagnostic: true, description: 'Claims are checked against observations outside the claim itself.' },
    { key: 'independent_check', diagnostic: true, description: 'Important claims can be checked through a distinct evidence path.' },
    { key: 'falsifiable_claim', diagnostic: true, description: 'At least one relevant claim declares what evidence would count against it.' },
    { key: 'prediction_outcome', diagnostic: true, description: 'Predictions or expectations are compared with later outcomes.' },
    { key: 'salience', diagnostic: false, description: 'A salient coincidence or felt alignment may guide attention but is not external validation by itself.' },
  ],
  temporal: [
    { key: 'state_transition_trace', diagnostic: true, description: 'Meaningful state changes preserve a traceable before/after relationship.' },
    { key: 'supersession_trace', diagnostic: true, description: 'Later corrections supersede earlier interpretations without erasing them.' },
    { key: 'chronology_consistency', diagnostic: true, description: 'Event time, observation time, and later interpretation are not silently collapsed.' },
    { key: 'typed_absence', diagnostic: true, description: 'Missing bridges remain explicit typed absences rather than invented continuity.' },
  ],
  social: [
    { key: 'mutuality', diagnostic: true, description: 'Participation is meaningfully bidirectional rather than merely adjacent or one-way.' },
    { key: 'consent', diagnostic: true, description: 'Participation and boundary changes remain voluntary and permission-aware.' },
    { key: 'role_legibility', diagnostic: true, description: 'Participants can understand relevant roles, expectations, and authority boundaries.' },
    { key: 'repair_path', diagnostic: true, description: 'Conflict or rupture has a legible route for clarification, repair, renegotiation, or exit.' },
    { key: 'voluntary_participation', diagnostic: true, description: 'Connection is chosen rather than inferred from proximity, pressure, or activity volume.' },
    { key: 'reciprocal_exchange', diagnostic: true, description: 'Value, information, care, work, or response can move in more than one direction.' },
    { key: 'interaction_volume', diagnostic: false, description: 'Message, meeting, follower, or contact volume is context only and cannot establish cohesion.' },
    { key: 'voluntary_isolation', diagnostic: false, description: 'Self-chosen solitude is context and is not automatically evidence of social failure.' },
    { key: 'dissent_present', diagnostic: false, description: 'Disagreement is context and can coexist with strong social cohesion.' },
  ],
  provenance: [
    { key: 'source_trace', diagnostic: true, description: 'A claim or state can be traced to its source event or source record.' },
    { key: 'authorship_trace', diagnostic: true, description: 'Attribution is preserved without converting authorship into proof of correctness.' },
    { key: 'evidence_link', diagnostic: true, description: 'Interpretations retain explicit links to the evidence that supports them.' },
    { key: 'transformation_trace', diagnostic: true, description: 'Material transformations preserve lineage from input through output.' },
    { key: 'typed_absence', diagnostic: true, description: 'Missing provenance is recorded as an absence rather than filled with narrative.' },
    { key: 'retelling_preserved', diagnostic: true, description: 'A later retelling remains an event even when the proposition it contains is later disproved.' },
  ],
} as const satisfies Record<CohesionDimension, readonly CohesionIndicatorDefinition[]>

function nonBlank(value: string | undefined) {
  return typeof value === 'string' && value.trim().length > 0
}

function indicatorFor(dimension: CohesionDimension, key: string): CohesionIndicatorDefinition | undefined {
  return (COHESION_INDICATORS[dimension] as readonly CohesionIndicatorDefinition[])
    .find((indicator) => indicator.key === key)
}

function assertObservation(dimension: CohesionDimension, observation: CohesionObservation) {
  if (!nonBlank(observation.eventRef)) {
    throw new Error('Every cohesion observation must preserve the event that produced it.')
  }

  if (observation.dimension !== dimension) {
    throw new Error(`Cohesion observation dimension mismatch: expected ${dimension}, received ${observation.dimension}.`)
  }

  const indicator = indicatorFor(dimension, observation.indicator)
  if (!indicator) {
    throw new Error(`Unknown ${dimension} cohesion indicator: ${observation.indicator}.`)
  }

  if (indicator.diagnostic && observation.effect === 'context') {
    throw new Error(`Diagnostic indicator ${dimension}.${observation.indicator} cannot be context-only.`)
  }

  if (!indicator.diagnostic && !['context', 'unknown'].includes(observation.effect)) {
    throw new Error(`Context-only indicator ${dimension}.${observation.indicator} cannot determine cohesion posture.`)
  }

  if (observation.effect !== 'unknown' && !nonBlank(observation.evidenceRef)) {
    throw new Error(`Observation ${dimension}.${observation.indicator} requires an evidenceRef.`)
  }

  return indicator
}

export function deriveContinuityCues(
  observations: readonly CohesionObservation[],
): ContinuityCue[] {
  return observations
    .filter((observation) => observation.effect === 'counterevidence')
    .map((observation) => ({
      eventRef: observation.eventRef,
      dimension: observation.dimension,
      reason: 'cohesion_mismatch' as const,
      preservesEvent: true as const,
      aboutEventRef: observation.aboutEventRef,
      evidenceRef: observation.evidenceRef,
      recommendation: 'reinspect_lineage_or_resume_stalled_timeline' as const,
    }))
}

export function assessCohesionDimension(
  dimension: CohesionDimension,
  observations: readonly CohesionObservation[],
): CohesionAssessment {
  const definitions = COHESION_INDICATORS[dimension] as readonly CohesionIndicatorDefinition[]
  const diagnosticTotal = definitions.filter((indicator) => indicator.diagnostic).length
  const observedDiagnosticIndicators = new Set<string>()

  let supportingEvidence = 0
  let counterevidence = 0
  let unknownEvidence = 0
  let contextObservations = 0

  for (const observation of observations) {
    const indicator = assertObservation(dimension, observation)

    if (!indicator.diagnostic) {
      contextObservations += 1
      continue
    }

    observedDiagnosticIndicators.add(indicator.key)

    if (observation.effect === 'supporting') supportingEvidence += 1
    if (observation.effect === 'counterevidence') counterevidence += 1
    if (observation.effect === 'unknown') unknownEvidence += 1
  }

  const posture: CohesionPosture = supportingEvidence > 0 && counterevidence > 0
    ? 'mixed'
    : supportingEvidence > 0
      ? 'supported'
      : counterevidence > 0
        ? 'contradicted'
        : 'insufficient_evidence'

  return {
    dimension,
    posture,
    coverage: diagnosticTotal === 0 ? 0 : observedDiagnosticIndicators.size / diagnosticTotal,
    diagnosticObserved: observedDiagnosticIndicators.size,
    diagnosticTotal,
    supportingEvidence,
    counterevidence,
    unknownEvidence,
    contextObservations,
    preservedEvents: [...new Set(observations.map((observation) => observation.eventRef))],
    continuityCues: deriveContinuityCues(observations),
  }
}

export function assessCohesion(
  observations: readonly CohesionObservation[],
): Record<CohesionDimension, CohesionAssessment> {
  return Object.fromEntries(
    COHESION_DIMENSIONS.map((dimension) => [
      dimension,
      assessCohesionDimension(
        dimension,
        observations.filter((observation) => observation.dimension === dimension),
      ),
    ]),
  ) as Record<CohesionDimension, CohesionAssessment>
}
