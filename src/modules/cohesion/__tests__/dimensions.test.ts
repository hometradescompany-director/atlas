import { describe, expect, it } from 'vitest'
import {
  COHESION_DIMENSIONS,
  assessCohesion,
  assessCohesionDimension,
  deriveContinuityCues,
  type CohesionObservation,
} from '../dimensions'

describe('dimensional cohesion evaluator', () => {
  it('exposes the six declared cohesion lenses without collapsing them into one score', () => {
    expect(COHESION_DIMENSIONS).toEqual([
      'goal',
      'model',
      'reality',
      'temporal',
      'social',
      'provenance',
    ])
  })

  it('keeps salient coincidences contextual rather than treating them as reality validation', () => {
    const result = assessCohesionDimension('reality', [
      {
        eventRef: 'evt:salience-1',
        dimension: 'reality',
        indicator: 'salience',
        effect: 'context',
        evidenceRef: 'evidence:felt-salience',
      },
    ])

    expect(result.posture).toBe('insufficient_evidence')
    expect(result.supportingEvidence).toBe(0)
    expect(result.contextObservations).toBe(1)
  })

  it('does not equate voluntary isolation with failed social cohesion', () => {
    const result = assessCohesionDimension('social', [
      {
        eventRef: 'evt:voluntary-isolation',
        dimension: 'social',
        indicator: 'voluntary_isolation',
        effect: 'context',
        evidenceRef: 'evidence:self-report',
      },
      {
        eventRef: 'evt:mutuality',
        dimension: 'social',
        indicator: 'mutuality',
        effect: 'supporting',
        evidenceRef: 'evidence:reciprocal-project-work',
      },
    ])

    expect(result.posture).toBe('supported')
    expect(result.contextObservations).toBe(1)
    expect(result.supportingEvidence).toBe(1)
  })

  it('does not equate interaction volume with social cohesion', () => {
    const result = assessCohesionDimension('social', [
      {
        eventRef: 'evt:high-volume',
        dimension: 'social',
        indicator: 'interaction_volume',
        effect: 'context',
        evidenceRef: 'evidence:message-count',
      },
    ])

    expect(result.posture).toBe('insufficient_evidence')
    expect(result.contextObservations).toBe(1)
  })

  it('preserves a disproved retelling as an event and emits a continuity cue', () => {
    const observations: CohesionObservation[] = [
      {
        eventRef: 'evt:retelling-two-weeks-later',
        aboutEventRef: 'evt:original-claim',
        dimension: 'provenance',
        indicator: 'retelling_preserved',
        effect: 'supporting',
        evidenceRef: 'evidence:transcript',
      },
      {
        eventRef: 'evt:later-correction',
        aboutEventRef: 'evt:original-claim',
        dimension: 'provenance',
        indicator: 'evidence_link',
        effect: 'counterevidence',
        evidenceRef: 'evidence:canonical-record',
      },
    ]

    const result = assessCohesionDimension('provenance', observations)

    expect(result.posture).toBe('mixed')
    expect(result.preservedEvents).toContain('evt:retelling-two-weeks-later')
    expect(result.preservedEvents).toContain('evt:later-correction')
    expect(result.continuityCues).toEqual([
      expect.objectContaining({
        eventRef: 'evt:later-correction',
        aboutEventRef: 'evt:original-claim',
        preservesEvent: true,
        reason: 'cohesion_mismatch',
      }),
    ])
  })

  it('uses counterevidence as a lineage-inspection cue rather than deleting history', () => {
    const cues = deriveContinuityCues([
      {
        eventRef: 'evt:correction',
        aboutEventRef: 'evt:prior-interpretation',
        dimension: 'temporal',
        indicator: 'chronology_consistency',
        effect: 'counterevidence',
        evidenceRef: 'evidence:timestamped-source',
      },
    ])

    expect(cues).toEqual([
      {
        eventRef: 'evt:correction',
        dimension: 'temporal',
        reason: 'cohesion_mismatch',
        preservesEvent: true,
        aboutEventRef: 'evt:prior-interpretation',
        evidenceRef: 'evidence:timestamped-source',
        recommendation: 'reinspect_lineage_or_resume_stalled_timeline',
      },
    ])
  })

  it('keeps dimensions independent so one strong axis cannot hide another weak axis', () => {
    const result = assessCohesion([
      {
        eventRef: 'evt:goal-progress',
        dimension: 'goal',
        indicator: 'progress_evidence',
        effect: 'supporting',
        evidenceRef: 'evidence:state-change',
      },
      {
        eventRef: 'evt:social-break',
        dimension: 'social',
        indicator: 'repair_path',
        effect: 'counterevidence',
        evidenceRef: 'evidence:no-repair-path',
      },
    ])

    expect(result.goal.posture).toBe('supported')
    expect(result.social.posture).toBe('contradicted')
  })

  it('records mixed evidence instead of forcing a clean answer', () => {
    const result = assessCohesionDimension('model', [
      {
        eventRef: 'evt:model-consistency',
        dimension: 'model',
        indicator: 'internal_consistency',
        effect: 'supporting',
        evidenceRef: 'evidence:model-check',
      },
      {
        eventRef: 'evt:model-assumption-failure',
        dimension: 'model',
        indicator: 'assumption_visibility',
        effect: 'counterevidence',
        evidenceRef: 'evidence:hidden-assumption',
      },
    ])

    expect(result.posture).toBe('mixed')
  })

  it('requires attributable evidence for determinate observations', () => {
    expect(() => assessCohesionDimension('goal', [
      {
        eventRef: 'evt:unsupported',
        dimension: 'goal',
        indicator: 'progress_evidence',
        effect: 'supporting',
      },
    ])).toThrow('requires an evidenceRef')
  })

  it('requires every observation to remain a preserved event', () => {
    expect(() => assessCohesionDimension('temporal', [
      {
        eventRef: '',
        dimension: 'temporal',
        indicator: 'typed_absence',
        effect: 'unknown',
      },
    ])).toThrow('must preserve the event')
  })
})
