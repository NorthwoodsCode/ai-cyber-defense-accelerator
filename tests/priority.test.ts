import { describe, expect, it } from 'vitest'
import { decide, isElevated, RESPONSE_TARGET_DAYS, whatWouldChange } from '../src/domain/priority'
import type { Asset, Criticality, Exploitation, Exposure, Finding, Severity } from '../src/domain/types'

const asset = (exposure: Exposure, criticality: Criticality): Asset => ({
  id: 'A9', name: 'Sample asset', lane: 'Service Desk', businessProcess: 'Testing', exposure, criticality,
})

const finding = (severity: Severity, exploitation: Exploitation = 'not-confirmed'): Finding => ({
  id: 'F99', source: 'sim-scanner', assetId: 'A9', ruleKey: 'r', componentKey: 'c', title: 't', summary: 's', question: 'q?',
  severity, exploitation, observedAt: '2027-01-11T08:00:00Z', mergedInto: null,
})

describe('D02 priority policy v2 (spec §7.1)', () => {
  it('treats unknown exposure or criticality as elevated', () => {
    expect(isElevated(asset('external', 'low'))).toBe(true)
    expect(isElevated(asset('unknown', 'low'))).toBe(true)
    expect(isElevated(asset('internal', 'high'))).toBe(true)
    expect(isElevated(asset('internal', 'unknown'))).toBe(true)
    expect(isElevated(asset('internal', 'medium'))).toBe(false)
    expect(isElevated(asset('internal', 'low'))).toBe(false)
  })

  it('R1: confirmed exploitation on an elevated asset is P1', () => {
    const d = decide(finding('low', 'confirmed'), asset('external', 'low'))
    expect([d.priority, d.ruleId, d.provisional]).toEqual(['P1', 'R1', false])
  })

  it('R2: critical severity on an elevated asset is P1', () => {
    const d = decide(finding('critical'), asset('internal', 'high'))
    expect([d.priority, d.ruleId, d.provisional]).toEqual(['P1', 'R2', false])
  })

  it('R3: confirmed exploitation, or critical, or high on an elevated asset is P2', () => {
    expect(decide(finding('medium', 'confirmed'), asset('internal', 'low')).ruleId).toBe('R3')
    expect(decide(finding('medium', 'confirmed'), asset('internal', 'low')).priority).toBe('P2')
    expect(decide(finding('critical'), asset('internal', 'medium')).ruleId).toBe('R3')
    expect(decide(finding('critical'), asset('internal', 'medium')).priority).toBe('P2')
    expect(decide(finding('high'), asset('external', 'low')).ruleId).toBe('R3')
    expect(decide(finding('high'), asset('external', 'low')).priority).toBe('P2')
  })

  it('R4: high on a non-elevated asset, or medium anywhere, is P3', () => {
    expect(decide(finding('high'), asset('internal', 'medium')).ruleId).toBe('R4')
    expect(decide(finding('high'), asset('internal', 'medium')).priority).toBe('P3')
    expect(decide(finding('medium'), asset('external', 'high')).ruleId).toBe('R4')
    expect(decide(finding('medium'), asset('external', 'high')).priority).toBe('P3')
  })

  it('R5: low is P4', () => {
    const d = decide(finding('low'), asset('external', 'high'))
    expect([d.priority, d.ruleId, d.provisional]).toEqual(['P4', 'R5', false])
  })

  it('R6: unknown severity is P2 and provisional', () => {
    const d = decide(finding('unknown'), asset('internal', 'low'))
    expect([d.priority, d.ruleId, d.provisional]).toEqual(['P2', 'R6', true])
    expect(d.missingContext).toEqual(['severity'])
  })

  it('first matching rule wins: confirmed exploitation beats unknown severity', () => {
    const d = decide(finding('unknown', 'confirmed'), asset('external', 'high'))
    expect([d.priority, d.ruleId, d.provisional]).toEqual(['P1', 'R1', true])
    expect(d.missingContext).toEqual(['severity'])
  })

  it('flags unknown exploitation without treating it as confirmed', () => {
    const d = decide(finding('medium', 'unknown'), asset('external', 'high'))
    expect([d.priority, d.ruleId, d.provisional]).toEqual(['P3', 'R4', true])
    expect(d.missingContext).toEqual(['exploitation'])
  })

  it('§13.1 example: high / unknown exposure / medium criticality is P2 provisional', () => {
    const d = decide(finding('high'), asset('unknown', 'medium'))
    expect([d.priority, d.ruleId, d.provisional]).toEqual(['P2', 'R3', true])
    expect(d.missingContext).toEqual(['exposure'])
  })

  it('§13.1 example: low / unknown exposure / medium criticality is floored to P3 provisional', () => {
    const d = decide(finding('low'), asset('unknown', 'medium'))
    expect([d.priority, d.ruleId, d.provisional]).toEqual(['P3', 'R5', true])
    expect(d.missingContext).toEqual(['exposure'])
    expect(d.reasons.some((r) => /P3/.test(r))).toBe(true)
  })

  it('lists every unknown field in missingContext, in a fixed order', () => {
    const d = decide(finding('unknown', 'unknown'), asset('unknown', 'unknown'))
    expect(d.missingContext).toEqual(['severity', 'exploitation', 'exposure', 'criticality'])
    expect(d.provisional).toBe(true)
    expect(d.priority).toBe('P2')
  })

  it('never lowers a provisional decision below P3, and never raises a non-provisional one', () => {
    expect(decide(finding('low'), asset('internal', 'unknown')).priority).toBe('P3')
    expect(decide(finding('low'), asset('internal', 'low')).priority).toBe('P4')
  })

  it('explains itself in plain language, with a sentence on what would change it', () => {
    const f = finding('critical')
    const a = asset('external', 'high')
    const d = decide(f, a)
    expect(d.reasons.length).toBeGreaterThan(0)
    for (const r of d.reasons) expect(r.length).toBeGreaterThan(10)
    const change = whatWouldChange(f, a, d)
    expect(change.length).toBeGreaterThan(20)
    expect(change.endsWith('.')).toBe(true)
  })

  it('carries the fictional response targets', () => {
    expect(RESPONSE_TARGET_DAYS).toEqual({ P1: 1, P2: 7, P3: 30, P4: 90 })
  })
})
