import { describe, expect, it } from 'vitest'
import { createSeed, PERSONAS, SOURCE_LABELS, assetById, findingById } from '../src/domain/seed'
import { decide } from '../src/domain/priority'
import { undecidedSuggestions, actionableFindings } from '../src/domain/dedupe'
import { formatScenarioTime, diffMinutes } from '../src/domain/clock'
import { cmd, confirmed, ok } from './helpers'

describe('D01 seed scenario (spec §8)', () => {
  const seed = createSeed()

  it('loads 6 findings, 5 assets, 1 duplicate suggestion, no cases, no events', () => {
    expect(seed.findings).toHaveLength(6)
    expect(seed.assets).toHaveLength(5)
    expect(undecidedSuggestions(seed)).toHaveLength(1)
    expect(seed.cases).toHaveLength(0)
    expect(seed.events).toHaveLength(0)
    expect(seed.duplicateDecisions).toHaveLength(0)
  })

  it('starts at Day 1 · 09:00, stored as the §7.4 anchor', () => {
    expect(seed.clock).toBe('2027-01-11T09:00:00Z')
    expect(formatScenarioTime(seed.clock)).toBe('Day 1 · 09:00')
  })

  it('returns a fresh copy each time', () => {
    const other = createSeed()
    expect(other).toEqual(seed)
    expect(other).not.toBe(seed)
    expect(other.findings).not.toBe(seed.findings)
  })

  it('has three personas with the three roles, first names only', () => {
    expect(PERSONAS.map((p) => [p.id, p.name, p.role])).toEqual([
      ['avery', 'Avery', 'coordinator'],
      ['jordan', 'Jordan', 'engineer'],
      ['morgan', 'Morgan', 'reviewer'],
    ])
    for (const p of PERSONAS) expect(p.name).not.toMatch(/\s/)
  })

  it('labels both sources as simulated', () => {
    expect(SOURCE_LABELS['sim-ai-review']).toBe('AI code review (simulated)')
    expect(SOURCE_LABELS['sim-scanner']).toBe('Vulnerability scanner (simulated)')
  })

  it('matches the §8 asset table', () => {
    const rows = seed.assets.map((a) => [a.id, a.name, a.lane, a.businessProcess, a.exposure, a.criticality])
    expect(rows).toEqual([
      ['A1', 'Sample dealer portal', 'Dealer Portal', 'Quote and order access', 'external', 'high'],
      ['A2', 'Sample identity service', 'Platform Operations', 'Staff sign-in', 'internal', 'high'],
      ['A3', 'Sample analytics workspace', 'Data & Reporting', 'Reporting', 'internal', 'medium'],
      ['A4', 'Sample service desk', 'Service Desk', 'Employee assistance', 'internal', 'medium'],
      ['A5', 'Sample integration worker', 'Dealer Portal', 'Order data exchange', 'unknown', 'high'],
    ])
  })

  it('every finding carries a one-sentence question in plain words (D-49), fictional and generic', () => {
    expect(seed.findings.map((f) => [f.id, f.question])).toEqual([
      ['F01', "Can one dealer's user read or change another dealer's quotes through the quote API?"],
      ['F02', 'Does the quote API check the dealer scope on the server for every request?'],
      ['F03', 'Was the quarterly access review of the staff directory done, with evidence, for this period?'],
      ['F04', 'Has the outdated library in the report runtime been reviewed and either updated or accepted with a reason?'],
      ['F05', 'Is every administrative account on the service desk backed by a recorded approval?'],
      ['F06', 'Who owns the order-sync integration, and what data and exposure do its controls need to cover?'],
    ])
    for (const f of seed.findings) {
      expect(f.question.endsWith('?')).toBe(true)
      expect(f.question.split('. ')).toHaveLength(1)
    }
  })

  it('matches the §8 finding table', () => {
    const rows = seed.findings.map((f) => [
      f.id, f.source, f.assetId, f.ruleKey, f.componentKey, f.title, f.severity, f.exploitation, f.mergedInto,
    ])
    expect(rows).toEqual([
      ['F01', 'sim-ai-review', 'A1', 'authz-server-side', 'quote-api', 'Server-side authorization review needed', 'critical', 'not-confirmed', null],
      ['F02', 'sim-scanner', 'A1', 'authz-server-side', 'quote-api', 'Authorization review needed on quote API', 'critical', 'not-confirmed', null],
      ['F03', 'sim-ai-review', 'A2', 'access-review-overdue', 'staff-directory', 'Access review evidence overdue', 'high', 'not-confirmed', null],
      ['F04', 'sim-scanner', 'A3', 'dependency-update-review', 'report-runtime', 'Dependency update review needed', 'medium', 'not-confirmed', null],
      ['F05', 'sim-scanner', 'A4', 'access-documentation', 'desk-admin', 'Approved-access documentation incomplete', 'low', 'not-confirmed', null],
      ['F06', 'sim-ai-review', 'A5', 'integration-control-context', 'order-sync', 'Integration control context missing', 'unknown', 'unknown', null],
    ])
    for (const f of seed.findings) {
      expect(assetById(seed, f.assetId)).toBeDefined()
      expect(f.summary.length).toBeGreaterThan(20)
      expect(f.observedAt < seed.clock).toBe(true)
    }
  })

  it('gives every finding the §8 expected priority', () => {
    const expected: Record<string, [string, string, boolean]> = {
      F01: ['P1', 'R2', false],
      F02: ['P1', 'R2', false],
      F03: ['P2', 'R3', false],
      F04: ['P3', 'R4', false],
      F05: ['P4', 'R5', false],
      F06: ['P2', 'R6', true],
    }
    for (const f of seed.findings) {
      const d = decide(f, assetById(seed, f.assetId)!)
      expect([f.id, d.priority, d.ruleId, d.provisional]).toEqual([f.id, ...expected[f.id]!])
      expect(d.policyVersion).toBe('v2')
    }
  })

  it('observes F01 five minutes before F02 so F01 is canonical', () => {
    const f01 = findingById(seed, 'F01')!
    const f02 = findingById(seed, 'F02')!
    expect(diffMinutes(f02.observedAt, f01.observedAt)).toBe(5)
    expect(undecidedSuggestions(seed)).toEqual([{ keepId: 'F01', mergedId: 'F02' }])
  })

  it('snapshots a decision equal to decide() on every case that can be opened', () => {
    let state = confirmed()
    for (const f of actionableFindings(state.findings)) {
      state = ok(state, cmd('OPEN_CASE', 'avery', null, { findingId: f.id }))
    }
    expect(state.cases).toHaveLength(5)
    for (const c of state.cases) {
      const f = findingById(state, c.findingId)!
      expect(c.decision).toEqual(decide(f, assetById(state, f.assetId)!))
      expect(c.lane).toBe(assetById(state, c.assetId)!.lane)
    }
  })
})
