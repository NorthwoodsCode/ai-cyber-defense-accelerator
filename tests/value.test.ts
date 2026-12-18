import { describe, expect, it } from 'vitest'
import {
  INPUT_RANGES, PRESETS, PRESET_LABELS, VALUE_CAPTION, WORK_TYPES, adoptionToCover, computeValue, normalizeInputs, presetMatching,
  type ValueInputs,
} from '../src/domain/value'

const near = (x: number, digits = 6) => expect.closeTo(x, digits)

describe('D06 capacity model (spec §11)', () => {
  it('shares the §11 defaults and work types', () => {
    expect(WORK_TYPES.map((w) => [w.id, w.label, w.volumePerMonth, w.manualMinutes, w.assistedBase, w.assistedConservative])).toEqual([
      ['triage', 'Finding triage and routing', 120, 15, 6, 9],
      ['verification', 'Verification and evidence packaging', 60, 25, 10, 15],
      ['access-review', 'Access review documentation', 40, 30, 12, 18],
    ])
    for (const p of Object.values(PRESETS)) {
      expect([p.loadedRate, p.toolCost, p.maintenanceHours, p.setupCost]).toEqual([60, 5000, 40, 3000])
      expect(p.rows.every((r) => r.enabled)).toBe(true)
    }
  })

  it.each([
    ['conservative', 0.4, 144.0, 8640, 7400, 1240, -1760],
    ['base', 0.7, 378.0, 22680, 7400, 15280, 12280],
    ['optimistic', 0.85, 459.0, 27540, 7400, 20140, 17140],
  ] as const)('preset %s: adoption %d gives %f hours, value %d, recurring %d, net %d, first year %d', (id, adoption, hours, value, recurring, net, firstYear) => {
    const inputs = PRESETS[id]
    expect(inputs.rows.every((r) => r.adoption === adoption)).toBe(true)
    const r = computeValue(inputs)
    expect(r.hours).toEqual(near(hours))
    expect(r.value).toEqual(near(value))
    expect(r.recurring).toEqual(near(recurring))
    expect(r.net).toEqual(near(net))
    expect(r.firstYear).toEqual(near(firstYear))
    expect(presetMatching(inputs)).toBe(id)
  })

  it('breaks the preset hours down by row', () => {
    const base = computeValue(PRESETS.base).rows.map((r) => [r.id, r.hours])
    expect(base).toEqual([['triage', near(151.2)], ['verification', near(126)], ['access-review', near(100.8)]])
    const cons = computeValue(PRESETS.conservative).rows.map((r) => [r.id, r.hours])
    expect(cons).toEqual([['triage', near(57.6)], ['verification', near(48)], ['access-review', near(38.4)]])
  })

  it('carries the fixed caption and preset labels', () => {
    expect(VALUE_CAPTION).toBe(
      'Illustrative assumptions. Capacity equivalent, not cash savings. Excludes staffing, licensing terms and opportunity cost. A real pilot would measure these.',
    )
    expect(PRESET_LABELS).toEqual({ conservative: 'Conservative', base: 'Base', optimistic: 'Optimistic' })
  })

  it('break-even is 123.3 hours a year at the defaults and 173.3 hours in the first year', () => {
    const r = computeValue(PRESETS.base)
    expect(r.breakEvenHours).toEqual(near(7400 / 60))
    expect(r.breakEvenHours).toEqual(expect.closeTo(123.3, 1))
    expect(r.firstYearBreakEvenHours).toEqual(near(10400 / 60))
    expect(r.firstYearBreakEvenHours).toEqual(expect.closeTo(173.3, 1))
    expect(r.breakEvenHoursPerWeek).toEqual(expect.closeTo(2.4, 1))
  })

  it('reports hours per week and share of a 2,080-hour year (base: 7.3 h/week, 18.2 %)', () => {
    const r = computeValue(PRESETS.base)
    expect(r.hoursPerWeek).toEqual(expect.closeTo(7.3, 1))
    expect(r.shareOfYear).toEqual(expect.closeTo(0.182, 3))
  })

  it('the negative example: triage only, assisted 18 minutes, 70 % adoption gives −50.4 hours and −$10,424 net', () => {
    const base = PRESETS.base
    const inputs: ValueInputs = {
      ...base,
      rows: base.rows.map((r) => (r.id === 'triage' ? { ...r, assistedMinutes: 18 } : { ...r, enabled: false })),
    }
    const r = computeValue(inputs)
    expect(r.hours).toEqual(near(-50.4))
    expect(r.value).toEqual(near(-3024))
    expect(r.net).toEqual(near(-10424))
    expect(r.firstYear).toEqual(near(-13424))
    expect(presetMatching(inputs)).toBeNull()
  })

  it('a disabled row contributes zero and keeps its own numbers', () => {
    const base = PRESETS.base
    const inputs: ValueInputs = { ...base, rows: base.rows.map((r) => (r.id === 'verification' ? { ...r, enabled: false } : r)) }
    const r = computeValue(inputs)
    expect(r.hours).toEqual(near(378 - 126))
    expect(r.rows.find((x) => x.id === 'verification')!.hours).toBe(0)
    expect(r.rows.find((x) => x.id === 'triage')!.hours).toEqual(near(151.2))
  })

  it('zero volume gives zero hours and a negative net equal to the recurring cost', () => {
    const base = PRESETS.base
    const inputs: ValueInputs = { ...base, rows: base.rows.map((r) => ({ ...r, volumePerMonth: 0 })) }
    const r = computeValue(inputs)
    expect(r.hours).toBe(0)
    expect(r.value).toBe(0)
    expect(r.net).toBe(-7400)
    expect(r.firstYear).toBe(-10400)
    expect(r.hoursPerWeek).toBe(0)
    expect(r.shareOfYear).toBe(0)
  })

  it('normalizeInputs accepts a valid payload, rejects shapes and out-of-range values, and never throws', () => {
    expect(normalizeInputs(PRESETS.base)).toEqual(PRESETS.base)
    expect(normalizeInputs(JSON.parse(JSON.stringify(PRESETS.conservative)))).toEqual(PRESETS.conservative)
    expect(normalizeInputs(null)).toBeNull()
    expect(normalizeInputs('x')).toBeNull()
    expect(normalizeInputs({ ...PRESETS.base, loadedRate: 0 })).toBeNull()
    expect(normalizeInputs({ ...PRESETS.base, toolCost: -1 })).toBeNull()
    expect(normalizeInputs({ ...PRESETS.base, rows: [] })).toBeNull()
    expect(normalizeInputs({ ...PRESETS.base, rows: PRESETS.base.rows.map((r) => ({ ...r, adoption: 1.5 })) })).toBeNull()
    expect(normalizeInputs({ ...PRESETS.base, rows: PRESETS.base.rows.map((r) => ({ ...r, volumePerMonth: Number.NaN })) })).toBeNull()
    expect(normalizeInputs({ ...PRESETS.base, rows: PRESETS.base.rows.map((r) => ({ ...r, id: 'other' })) })).toBeNull()
    expect(INPUT_RANGES.loadedRate.min).toBeGreaterThan(0)
    expect(INPUT_RANGES.adoption).toEqual({ min: 0, max: 1, step: 0.05 })
  })
})

describe('adoption to cover the costs (D-51)', () => {
  const uniform = (inputs: ValueInputs, adoption: number): ValueInputs => ({ ...inputs, rows: inputs.rows.map((r) => ({ ...r, adoption })) })

  it('the presets: Base and Optimistic share timings, so they share thresholds; Conservative needs more', () => {
    const base = adoptionToCover(PRESETS.base)
    expect(base.hoursAtFull).toEqual(near(540))
    expect(base.net).toEqual({ exact: near(7400 / 32400), step: 0.25 })
    expect(base.firstYear).toEqual({ exact: near(10400 / 32400), step: 0.35 })
    expect(adoptionToCover(PRESETS.optimistic)).toEqual(base)
    const cons = adoptionToCover(PRESETS.conservative)
    expect(cons.hoursAtFull).toEqual(near(360))
    expect(cons.net).toEqual({ exact: near(7400 / 21600), step: 0.35 })
    expect(cons.firstYear).toEqual({ exact: near(10400 / 21600), step: 0.5 })
  })

  it('the step is the lowest slider level at which the figure is zero or better: at the step it is, one step below it is not', () => {
    for (const inputs of Object.values(PRESETS)) {
      const a = adoptionToCover(inputs)
      for (const [key, pick] of [['net', (r: ReturnType<typeof computeValue>) => r.net], ['firstYear', (r: ReturnType<typeof computeValue>) => r.firstYear]] as const) {
        const step = a[key].step!
        expect(pick(computeValue(uniform(inputs, step)))).toBeGreaterThanOrEqual(-1e-6)
        expect(pick(computeValue(uniform(inputs, step - INPUT_RANGES.adoption.step)))).toBeLessThan(0)
        expect(pick(computeValue(uniform(inputs, a[key].exact!)))).toEqual(expect.closeTo(0, 6))
      }
    }
  })

  it('no capacity to gain means no threshold: every row disabled, or assisted time not below manual time', () => {
    const none = { ...PRESETS.base, rows: PRESETS.base.rows.map((r) => ({ ...r, enabled: false })) }
    expect(adoptionToCover(none)).toEqual({ hoursAtFull: 0, net: { exact: null, step: null }, firstYear: { exact: null, step: null } })
    const slower = { ...PRESETS.base, rows: PRESETS.base.rows.map((r) => ({ ...r, assistedMinutes: r.manualMinutes + 1 })) }
    expect(adoptionToCover(slower).hoursAtFull).toBeLessThan(0)
    expect(adoptionToCover(slower).net).toEqual({ exact: null, step: null })
  })

  it('a share above 100% keeps its exact value and has no step; zero costs are covered at any adoption', () => {
    const dear = adoptionToCover({ ...PRESETS.base, toolCost: 100_000 })
    expect(dear.net.exact).toBeGreaterThan(1)
    expect(dear.net.step).toBeNull()
    expect(dear.firstYear.step).toBeNull()
    const free = adoptionToCover({ ...PRESETS.base, toolCost: 0, maintenanceHours: 0, setupCost: 0 })
    expect(free.net).toEqual({ exact: 0, step: 0 })
    expect(free.firstYear).toEqual({ exact: 0, step: 0 })
    const setupOnly = adoptionToCover({ ...PRESETS.base, toolCost: 0, maintenanceHours: 0 })
    expect(setupOnly.net).toEqual({ exact: 0, step: 0 })
    expect(setupOnly.firstYear).toEqual({ exact: near(3000 / 32400), step: 0.1 })
  })

  it('zero costs with no capacity to gain: null when capacity falls with adoption, zero when nothing moves', () => {
    const free = { ...PRESETS.base, toolCost: 0, maintenanceHours: 0, setupCost: 0 }
    const slower = { ...free, rows: free.rows.map((r) => ({ ...r, assistedMinutes: r.manualMinutes + 1 })) }
    expect(adoptionToCover(slower).net).toEqual({ exact: null, step: null })
    expect(adoptionToCover(slower).firstYear).toEqual({ exact: null, step: null })
    const idle = { ...free, rows: free.rows.map((r) => ({ ...r, enabled: false })) }
    expect(adoptionToCover(idle).net).toEqual({ exact: 0, step: 0 })
  })

  it('a net threshold with no first-year one: the setup pushes the exact share past 100%', () => {
    const a = adoptionToCover({ ...PRESETS.base, toolCost: 29_000 })
    expect(a.net).toEqual({ exact: near(31400 / 32400), step: 1 })
    expect(a.firstYear.exact).toEqual(near(34400 / 32400))
    expect(a.firstYear.step).toBeNull()
    // Exactly 100%: $32,400 of recurring cost against $32,400 at full adoption.
    expect(adoptionToCover({ ...PRESETS.base, toolCost: 32_400, maintenanceHours: 0 }).net).toEqual({ exact: near(1), step: 1 })
  })

  it('grid points: a share on a point keeps it, a share a hair above is pushed to the next', () => {
    // At the Base timings full adoption is worth $32,400 a year; a recurring cost of share × $32,400 lands on the share.
    const at = (share: number) => adoptionToCover({ ...PRESETS.base, maintenanceHours: 0, toolCost: share * 32_400 }).net
    expect(at(0.05)).toEqual({ exact: near(0.05), step: 0.05 })
    expect(at(0.5)).toEqual({ exact: near(0.5), step: 0.5 })
    expect(at(0.95)).toEqual({ exact: near(0.95), step: 0.95 })
    expect(at(0.5 + 1e-6).step).toBe(0.55)
    expect(at(0.5 - 1e-6).step).toBe(0.5)
  })

  it('an exact share that sits on a step reports that step, not the one above', () => {
    // 540 h × $60 = $32,400 at full adoption; a recurring cost of $8,100 is exactly a quarter of it.
    const onStep = adoptionToCover({ ...PRESETS.base, toolCost: 8100, maintenanceHours: 0 })
    expect(onStep.net).toEqual({ exact: near(0.25), step: 0.25 })
  })
})
