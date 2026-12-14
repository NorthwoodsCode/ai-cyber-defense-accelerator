import { describe, expect, it } from 'vitest'
import { createSeed, findingById } from '../src/domain/seed'
import { actionableFindings, duplicateKey, suggestDuplicates, undecidedSuggestions } from '../src/domain/dedupe'
import { apply } from '../src/domain/workflow'
import { cmd, expectRejected, ok } from './helpers'

describe('D03 duplicate correlation (spec §7.2)', () => {
  it('suggests only when assetId + ruleKey + componentKey match across different sources', () => {
    const seed = createSeed()
    expect(duplicateKey(findingById(seed, 'F01')!)).toBe('A1|authz-server-side|quote-api')
    expect(suggestDuplicates(seed.findings)).toEqual([{ keepId: 'F01', mergedId: 'F02' }])

    // Same key, same source: no suggestion.
    const sameSource = seed.findings.map((f) => (f.id === 'F02' ? { ...f, source: 'sim-ai-review' as const } : f))
    expect(suggestDuplicates(sameSource)).toEqual([])

    // Same title and severity but a different component: no suggestion. Never match on title.
    const otherComponent = seed.findings.map((f) =>
      f.id === 'F02' ? { ...f, componentKey: 'order-api', title: findingById(seed, 'F01')!.title } : f,
    )
    expect(suggestDuplicates(otherComponent)).toEqual([])
  })

  it('keeps the earlier observation as canonical regardless of ID order', () => {
    const seed = createSeed()
    const swapped = seed.findings.map((f) => {
      if (f.id === 'F01') return { ...f, observedAt: '2027-01-11T08:50:00Z' }
      if (f.id === 'F02') return { ...f, observedAt: '2027-01-11T08:40:00Z' }
      return f
    })
    expect(suggestDuplicates(swapped)).toEqual([{ keepId: 'F02', mergedId: 'F01' }])
  })

  it('compares observation instants, not strings, when choosing the canonical record', () => {
    const seed = createSeed()
    const offset = seed.findings.map((f) => {
      if (f.id === 'F01') return { ...f, observedAt: '2027-01-11T08:50:00Z' }
      if (f.id === 'F02') return { ...f, observedAt: '2027-01-11T10:40:00+02:00' } // 08:40Z, the earlier instant
      return f
    })
    expect(suggestDuplicates(offset)).toEqual([{ keepId: 'F02', mergedId: 'F01' }])
    const tie = seed.findings.map((f) => (f.id === 'F02' ? { ...f, observedAt: findingById(seed, 'F01')!.observedAt } : f))
    expect(suggestDuplicates(tie)).toEqual([{ keepId: 'F01', mergedId: 'F02' }])
  })

  it('confirming leaves 5 actionable findings and keeps both source records', () => {
    const state = ok(createSeed(), cmd('CONFIRM_DUPLICATE', 'avery', null, { keepId: 'F01', mergedId: 'F02' }))
    expect(actionableFindings(state.findings).map((f) => f.id)).toEqual(['F01', 'F03', 'F04', 'F05', 'F06'])
    expect(state.findings).toHaveLength(6)
    expect(findingById(state, 'F02')!.mergedInto).toBe('F01')
    expect(findingById(state, 'F01')!.mergedInto).toBeNull()
    expect(undecidedSuggestions(state)).toEqual([])
    expect(state.duplicateDecisions).toEqual([{ keepId: 'F01', mergedId: 'F02', decision: 'confirmed' }])
    expect(state.events).toHaveLength(1)
    expect(state.events[0]!.type).toBe('CONFIRM_DUPLICATE')
  })

  it('accepts the pair in either order and still keeps the earlier observation', () => {
    const state = ok(createSeed(), cmd('CONFIRM_DUPLICATE', 'avery', null, { keepId: 'F02', mergedId: 'F01' }))
    expect(findingById(state, 'F02')!.mergedInto).toBe('F01')
    expect(state.duplicateDecisions[0]).toEqual({ keepId: 'F01', mergedId: 'F02', decision: 'confirmed' })
  })

  it('rejecting leaves 6 actionable findings and removes the suggestion', () => {
    const state = ok(createSeed(), cmd('REJECT_DUPLICATE', 'avery', null, { keepId: 'F01', mergedId: 'F02' }))
    expect(actionableFindings(state.findings)).toHaveLength(6)
    expect(undecidedSuggestions(state)).toEqual([])
    expect(state.duplicateDecisions).toEqual([{ keepId: 'F01', mergedId: 'F02', decision: 'rejected' }])
  })

  it('rejects opening a case while the duplicate suggestion is undecided', () => {
    const seed = createSeed()
    expectRejected(seed, cmd('OPEN_CASE', 'avery', null, { findingId: 'F01' }), 'F01 has an undecided duplicate suggestion')
    expectRejected(seed, cmd('OPEN_CASE', 'avery', null, { findingId: 'F02' }), 'F02 has an undecided duplicate suggestion')
    // Other findings are not blocked by someone else's suggestion.
    expect(apply(seed, cmd('OPEN_CASE', 'avery', null, { findingId: 'F03' })).ok).toBe(true)
  })

  it('rejects a second decision on the same pair and decisions by non-coordinators', () => {
    const seed = createSeed()
    const pair = { keepId: 'F01', mergedId: 'F02' }
    expectRejected(seed, cmd('CONFIRM_DUPLICATE', 'jordan', null, pair), 'Only a coordinator can decide a duplicate')
    expectRejected(seed, cmd('REJECT_DUPLICATE', 'morgan', null, pair), 'Only a coordinator can decide a duplicate')
    const decided = ok(seed, cmd('REJECT_DUPLICATE', 'avery', null, pair))
    expectRejected(decided, cmd('CONFIRM_DUPLICATE', 'avery', null, pair), 'No undecided duplicate suggestion for F01 and F02')
    expectRejected(seed, cmd('CONFIRM_DUPLICATE', 'avery', null, { keepId: 'F03', mergedId: 'F04' }), 'No undecided duplicate suggestion for F03 and F04')
  })

  it('cannot open a case on a merged finding after confirmation', () => {
    const state = ok(createSeed(), cmd('CONFIRM_DUPLICATE', 'avery', null, { keepId: 'F01', mergedId: 'F02' }))
    expectRejected(state, cmd('OPEN_CASE', 'avery', null, { findingId: 'F02' }), 'F02 was merged into F01 and is not actionable')
  })
})
