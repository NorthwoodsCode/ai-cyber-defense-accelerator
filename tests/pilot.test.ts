import { describe, expect, it } from 'vitest'
import { assistedText, clamped, largestSwingSentence, rateText, swingLabel, swingText, volumeText } from '../src/app/pilot'
import { assumptionSwing, pilotThresholds } from '../src/domain/pilot'
import { computeValue, INPUT_RANGES, PRESETS, type ValueInputs } from '../src/domain/value'

const withRows = (inputs: ValueInputs, patch: (r: ValueInputs['rows'][number]) => Partial<ValueInputs['rows'][number]>): ValueInputs => ({
  ...inputs,
  rows: inputs.rows.map((r) => ({ ...r, ...patch(r) })),
})

describe('pilot thresholds (D-53): where along each slider the first year, setup included, is zero or better', () => {
  const atLeast = (value: number) => ({ kind: 'at-least', value })
  const atMost = (value: number) => ({ kind: 'at-most', value })
  const any = { kind: 'any' }
  const none = { kind: 'none' }

  it('pins the Base preset: a loaded rate of at least $24, assisted time at most 18, 34 and 48 minutes, any volume', () => {
    const t = pilotThresholds(PRESETS.base)
    expect(t.loadedRate).toEqual(atLeast(24))
    expect(t.rows.map((r) => [r.id, r.assisted, r.volume])).toEqual([
      ['triage', atMost(18), any],
      ['verification', atMost(34), any],
      ['access-review', atMost(48), any],
    ])
  })

  it('agrees with computeValue at each bound and one step past it', () => {
    const base = PRESETS.base
    const t = pilotThresholds(base)
    expect(computeValue({ ...base, loadedRate: 24 }).firstYear).toBeGreaterThanOrEqual(0)
    expect(computeValue({ ...base, loadedRate: 23 }).firstYear).toBeLessThan(0)
    for (const row of t.rows) {
      const ceiling = row.assisted.kind === 'at-most' ? row.assisted.value : NaN
      const at = (assistedMinutes: number) => computeValue(withRows(base, (r) => (r.id === row.id ? { assistedMinutes } : {}))).firstYear
      expect(at(ceiling)).toBeGreaterThanOrEqual(0)
      expect(at(ceiling + 1)).toBeLessThan(0)
    }
  })

  it('pins the Conservative preset, which starts below zero: at least $77, at most 5, 8 and 8 minutes, at least 185, 100 and 75 events', () => {
    const t = pilotThresholds(PRESETS.conservative)
    expect(computeValue(PRESETS.conservative).firstYear).toBeLessThan(0)
    expect(t.loadedRate).toEqual(atLeast(77))
    expect(t.rows.map((r) => [r.id, r.assisted, r.volume])).toEqual([
      ['triage', atMost(5), atLeast(185)],
      ['verification', atMost(8), atLeast(100)],
      ['access-review', atMost(8), atLeast(75)],
    ])
    const c = PRESETS.conservative
    expect(computeValue(withRows(c, (r) => (r.id === 'triage' ? { volumePerMonth: 185 } : {}))).firstYear).toBeGreaterThanOrEqual(0)
    expect(computeValue(withRows(c, (r) => (r.id === 'triage' ? { volumePerMonth: 180 } : {}))).firstYear).toBeLessThan(0)
  })

  it('leaves out switched-off rows and finds no rate when no row adds capacity', () => {
    const off = withRows(PRESETS.base, () => ({ enabled: false }))
    const t = pilotThresholds(off)
    expect(t.rows).toEqual([])
    expect(t.loadedRate).toEqual(none)
    const oneRow = withRows(PRESETS.base, (r) => ({ enabled: r.id === 'triage' }))
    expect(pilotThresholds(oneRow).rows.map((r) => r.id)).toEqual(['triage'])
  })

  it('reads any when the whole slider is covered and none when nothing on it is', () => {
    // Zero costs: the first year is the value of the hours; the other two rows carry each ceiling far above its own manual minutes.
    const free = { ...PRESETS.base, toolCost: 0, maintenanceHours: 0, setupCost: 0 }
    const t = pilotThresholds(free)
    expect(t.loadedRate).toEqual(any)
    expect(t.rows.map((r) => r.volume)).toEqual([any, any, any])
    expect(t.rows.map((r) => r.assisted)).toEqual([atMost(28), atMost(55), atMost(79)])
    // A tool too dear for any rate, volume or assisted time in the ranges.
    const dear = { ...PRESETS.base, toolCost: INPUT_RANGES.toolCost.max, setupCost: INPUT_RANGES.setupCost.max }
    const d = pilotThresholds(dear)
    expect(d.loadedRate).toEqual(none)
    expect(d.rows.map((r) => [r.assisted, r.volume])).toEqual([
      [none, none],
      [none, none],
      [none, none],
    ])
  })

  it('turns the volume bound around when the assisted process is slower: covered up to a volume, not from one', () => {
    // Triage assisted 18 against manual 15 loses capacity with every event, while the other rows cover the costs.
    const slower = withRows(PRESETS.base, (r) => (r.id === 'triage' ? { assistedMinutes: 18 } : {}))
    const t = pilotThresholds(slower)
    const triage = t.rows.find((r) => r.id === 'triage')!
    expect(computeValue(slower).firstYear).toBeGreaterThan(0)
    expect(triage.volume).toEqual(atMost(125))
    expect(computeValue(withRows(slower, (r) => (r.id === 'triage' ? { volumePerMonth: 125 } : {}))).firstYear).toBeGreaterThanOrEqual(0)
    expect(computeValue(withRows(slower, (r) => (r.id === 'triage' ? { volumePerMonth: 130 } : {}))).firstYear).toBeLessThan(0)
    // The assisted ceiling does not depend on where the slider sits now: 18 minutes, as for the Base preset.
    expect(triage.assisted).toEqual(atMost(18))
    // Adoption at zero: the row's volume and assisted time change nothing, so the whole slider is covered.
    const idle = withRows(PRESETS.base, (r) => (r.id === 'triage' ? { adoption: 0 } : {}))
    const idleTriage = pilotThresholds(idle).rows.find((r) => r.id === 'triage')!
    expect([idleTriage.assisted, idleTriage.volume]).toEqual([any, any])
  })
})

describe('assumption swing (D-53): the first year with each input a quarter down and up, the others as set', () => {
  it('ranks the Base preset: the loaded rate first, then the manual minutes of each row', () => {
    const s = assumptionSwing(PRESETS.base)
    expect(s).toHaveLength(16)
    const near = (x: number) => expect.closeTo(x, 6)
    expect(s.slice(0, 4).map((x) => [x.field, x.rowId, x.lowInput, x.highInput, x.atLow, x.atHigh, x.span])).toEqual([
      ['loadedRate', null, 45, 75, near(7210), near(17350), 10140],
      ['manualMinutes', 'triage', 11.25, 18.75, near(8500), near(16060), 7560],
      ['manualMinutes', 'verification', 18.75, 31.25, near(9130), near(15430), 6300],
      ['manualMinutes', 'access-review', 22.5, 37.5, near(9760), near(14800), 5040],
    ])
    for (let i = 1; i < s.length; i++) expect(s[i - 1]!.span).toBeGreaterThanOrEqual(s[i]!.span)
    for (const x of s) expect(x.span).toBeCloseTo(Math.abs(x.atHigh - x.atLow), 2)
  })

  it('keeps the input order on a tie: a row\'s volume before its adoption, shared inputs before rows', () => {
    const s = assumptionSwing(PRESETS.base)
    const triage = s.filter((x) => x.rowId === 'triage').map((x) => [x.field, x.span])
    expect(triage).toEqual([
      ['manualMinutes', 7560],
      ['volumePerMonth', 4536],
      ['adoption', 4536],
      ['assistedMinutes', 3024],
    ])
    const ties = s.filter((x) => x.span === 3024).map((x) => `${x.rowId}:${x.field}`)
    expect(ties).toEqual(['triage:assistedMinutes', 'access-review:volumePerMonth', 'access-review:adoption'])
  })

  it('clamps the moved value to the slider range and reports the value it used', () => {
    const floorRate = { ...PRESETS.base, loadedRate: INPUT_RANGES.loadedRate.min }
    const rate = assumptionSwing(floorRate).find((x) => x.field === 'loadedRate')!
    expect([rate.lowInput, rate.highInput]).toEqual([1, 1.25])
    const high = assumptionSwing({ ...PRESETS.base, rows: PRESETS.base.rows.map((r) => ({ ...r, adoption: 0.9 })) }).find((x) => x.field === 'adoption')!
    expect([high.lowInput, high.highInput]).toEqual([0.675, 1])
  })

  it('moves nothing from zero and leaves out switched-off rows', () => {
    const noSetup = { ...PRESETS.base, setupCost: 0 }
    const setup = assumptionSwing(noSetup).find((x) => x.field === 'setupCost')!
    expect([setup.lowInput, setup.highInput, setup.span]).toEqual([0, 0, 0])
    const off = withRows(PRESETS.base, (r) => ({ enabled: r.id === 'triage' }))
    expect(assumptionSwing(off).filter((x) => x.rowId !== null).every((x) => x.rowId === 'triage')).toBe(true)
    expect(assumptionSwing(off)).toHaveLength(8)
  })
})

describe('pilot wording (D-53)', () => {
  it('words each bound with the current value', () => {
    const base = PRESETS.base
    const t = pilotThresholds(base)
    expect(rateText(t.loadedRate, base.loadedRate)).toBe('Loaded rate at least $24/hour (now $60/hour).')
    expect(rateText({ kind: 'any' }, 60)).toBe('Any loaded rate in the slider range (now $60/hour).')
    expect(rateText({ kind: 'none' }, 60)).toBe('No loaded rate in the slider range covers the costs (now $60/hour).')
    expect(rateText({ kind: 'at-most', value: 30 }, 60)).toBe('Loaded rate at most $30/hour, since the maintenance hours outweigh the hours gained (now $60/hour).')
    expect(assistedText({ kind: 'at-most', value: 18 }, 6)).toBe('assisted minutes at or under 18 (now 6)')
    expect(assistedText({ kind: 'at-least', value: 18 }, 6)).toBe('assisted minutes at or above 18 (now 6)')
    expect(assistedText({ kind: 'any' }, 6)).toBe('any assisted time in the slider range (now 6 min)')
    expect(assistedText({ kind: 'none' }, 6)).toBe('no assisted time in the slider range covers the costs (now 6 min)')
    expect(volumeText({ kind: 'at-least', value: 185 }, 120)).toBe('at least 185 events a month (now 120)')
    expect(volumeText({ kind: 'at-most', value: 125 }, 120)).toBe('at most 125 events a month, since the assisted process is slower here (now 120)')
    expect(volumeText({ kind: 'any' }, 120)).toBe('covered at any volume (now 120 a month)')
    expect(volumeText({ kind: 'none' }, 120)).toBe('no volume in the slider range covers the costs (now 120 a month)')
  })

  it('labels and words a swing, and names the largest in one sentence for the report', () => {
    const s = assumptionSwing(PRESETS.base)
    expect(swingLabel(s[0]!)).toBe('Loaded rate')
    expect(swingText(s[0]!)).toBe('first year $7,210 at $45/hour to $17,350 at $75/hour')
    expect(swingLabel(s[1]!)).toBe('Finding triage and routing: manual minutes per event')
    expect(swingText(s[1]!)).toBe('first year $8,500 at 11.25 min to $16,060 at 18.75 min')
    const adoption = s.find((x) => x.field === 'adoption' && x.rowId === 'triage')!
    expect(swingText(adoption)).toBe('first year $10,012 at 52.5% to $14,548 at 87.5%')
    expect(largestSwingSentence(s)).toBe('Most sensitive assumption: loaded rate; a quarter down or up ($45/hour to $75/hour) gives a first year of $7,210 to $17,350.')
    const still = assumptionSwing({ ...withRows(PRESETS.base, () => ({ enabled: false })), toolCost: 0, maintenanceHours: 0, setupCost: 0 })
    expect(largestSwingSentence(still)).toBe('No assumption moves the first year with these settings.')
    // A move the slider range cut short says so, and an input at zero cannot move.
    const rateHigh = assumptionSwing({ ...PRESETS.base, loadedRate: 450 }).find((x) => x.field === 'loadedRate')!
    expect([clamped(rateHigh), clamped(s[0]!)]).toEqual([true, false])
    expect(largestSwingSentence([rateHigh])).toBe('Most sensitive assumption: loaded rate; a quarter down or up, cut to the slider range ($338/hour to $500/hour) gives a first year of $106,075 to $161,000.')
    const noSetup = assumptionSwing({ ...PRESETS.base, setupCost: 0 }).find((x) => x.field === 'setupCost')!
    expect(swingText(noSetup)).toBe('first year $15,280 either way (no move from $0)')
  })
})
