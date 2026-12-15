import { describe, expect, it } from 'vitest'
import { cumulativeCommandCount, stepByNumber, TOUR_STEPS } from '../src/domain/tour'
import { isOffRoute, primaryLabel, pulseFor, returnTarget, stepPhase } from '../src/app/tourUi'

describe('tour rail helpers (spec §4.3, D-32)', () => {
  it('stepPhase reads before, partial and done off the event count', () => {
    expect(stepPhase(0, 1)).toBe('done')
    expect(stepPhase(0, 2)).toBe('before')
    expect(stepPhase(1, 2)).toBe('done')
    expect(stepPhase(1, 3)).toBe('before')
    expect(stepPhase(2, 3)).toBe('partial')
    expect(stepPhase(3, 3)).toBe('done')
    expect(stepPhase(12, 11)).toBe('done')
    expect(stepPhase(cumulativeCommandCount(8), 8)).toBe('done')
    expect(stepPhase(cumulativeCommandCount(7), 8)).toBe('before')
  })

  it('primaryLabel carries the step label until its commands ran, then Next, and Finish on the last step', () => {
    expect(primaryLabel(stepByNumber(2), false)).toBe('Confirm the match')
    expect(primaryLabel(stepByNumber(2), true)).toBe('Next')
    expect(primaryLabel(stepByNumber(8), false)).toBe('Verify and close')
    expect(primaryLabel(stepByNumber(8), true)).toBe('Next')
    expect(primaryLabel(stepByNumber(1), true)).toBe('Next')
    expect(primaryLabel(stepByNumber(11), true)).toBe('Finish')
    for (const s of TOUR_STEPS) {
      if (s.commands.length === 0) expect(primaryLabel(s, true)).toBe(s.buttonLabel)
    }
  })

  it('pulseFor names the target only while the commands wait', () => {
    expect(pulseFor(stepByNumber(2), false)).toBe('confirm-duplicate')
    expect(pulseFor(stepByNumber(2), true)).toBeNull()
    expect(pulseFor(stepByNumber(1), false)).toBeNull()
    expect(pulseFor(stepByNumber(6), false)).toBe('record-remediation')
  })

  it('returnTarget and isOffRoute follow the before and after routes', () => {
    const s3 = stepByNumber(3)
    expect(returnTarget(s3, false)).toBe('/findings')
    expect(returnTarget(s3, true)).toBe('/cases/C-001')
    expect(returnTarget(stepByNumber(4), true)).toBe('/cases/C-001')
    expect(isOffRoute('/findings', s3)).toBe(false)
    expect(isOffRoute('/cases/C-001', s3)).toBe(false)
    expect(isOffRoute('/value', s3)).toBe(true)
    expect(isOffRoute('/', stepByNumber(1))).toBe(false)
  })
})
