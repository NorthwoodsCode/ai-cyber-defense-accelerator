import { describe, expect, it } from 'vitest'
import { adoptionSentence } from '../src/app/adoption'
import { adoptionToCover, PRESETS } from '../src/domain/value'

describe('the adoption sentence (D-51): both thresholds, the exact share in brackets, every edge spelled out', () => {
  it('reads the presets', () => {
    expect(adoptionSentence(adoptionToCover(PRESETS.base))).toBe(
      'If every enabled work type ran at the same adoption: the recurring cost is covered from 25% (exact 22.8%); the first year, setup included, from 35% (exact 32.1%).',
    )
    expect(adoptionSentence(adoptionToCover(PRESETS.optimistic))).toBe(adoptionSentence(adoptionToCover(PRESETS.base)))
    expect(adoptionSentence(adoptionToCover(PRESETS.conservative))).toBe(
      'If every enabled work type ran at the same adoption: the recurring cost is covered from 35% (exact 34.3%); the first year, setup included, from 50% (exact 48.1%).',
    )
  })

  it('says when nothing covers the cost, when nothing under 100% does, and when a cost is zero', () => {
    const none = { ...PRESETS.base, rows: PRESETS.base.rows.map((r) => ({ ...r, enabled: false })) }
    const NONE = 'No adoption level adds capacity with these volumes and timings, so none covers the costs.'
    expect(adoptionSentence(adoptionToCover(none))).toBe(NONE)
    // Zero costs but assisted time above manual time: net falls as adoption rises, so nothing is "covered from".
    const slowerAndFree = { ...PRESETS.base, toolCost: 0, maintenanceHours: 0, setupCost: 0, rows: PRESETS.base.rows.map((r) => ({ ...r, assistedMinutes: r.manualMinutes + 1 })) }
    expect(adoptionSentence(adoptionToCover(slowerAndFree))).toBe(NONE)
    expect(adoptionSentence(adoptionToCover({ ...PRESETS.base, toolCost: 100_000 }))).toBe(
      'No adoption level under 100% covers the recurring cost with these volumes and timings.',
    )
    // $29,000 + $2,400 recurring against $32,400 at full adoption: net needs 96.9%, the first year 106%.
    expect(adoptionSentence(adoptionToCover({ ...PRESETS.base, toolCost: 29_000 }))).toBe(
      'If every enabled work type ran at the same adoption: the recurring cost is covered from 100% (exact 96.9%); no adoption level under 100% pays back the setup in the first year.',
    )
    expect(adoptionSentence(adoptionToCover({ ...PRESETS.base, toolCost: 0, maintenanceHours: 0 }))).toBe(
      'If every enabled work type ran at the same adoption: the recurring cost is covered at any adoption; the first year, setup included, from 10% (exact 9.3%).',
    )
    expect(adoptionSentence(adoptionToCover({ ...PRESETS.base, toolCost: 0, maintenanceHours: 0, setupCost: 0 }))).toBe(
      'If every enabled work type ran at the same adoption: the recurring cost is covered at any adoption; the first year, setup included, at any adoption.',
    )
  })
})
