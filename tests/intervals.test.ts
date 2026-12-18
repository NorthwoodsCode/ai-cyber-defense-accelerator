import { describe, expect, it } from 'vitest'
import { caseIntervals } from '../src/domain/metrics'
import { intervalLabel } from '../src/app/describe'
import { createSeed } from '../src/domain/seed'
import { stateAfterStep } from '../src/domain/tour'
import { cmd, ok, opened, run, submitted, theCase } from './helpers'

describe('interval labels (D-50): minutes each case event waited on the one before, from the event log alone', () => {
  it('pins the scripted case after step 8: eleven rows, the first counted from the finding was observed', () => {
    const s = stateAfterStep(8)
    const rows = caseIntervals(s, 'C-001')
    expect(rows.map((r) => [r.seq, r.minutes, r.previous?.type ?? null])).toEqual([
      [2, 40, null],
      [3, 10, 'OPEN_CASE'],
      [4, 60, 'ASSIGN'],
      [5, 60, 'SUBMIT_PLAN'],
      [6, 21 * 60, 'APPROVE_PLAN'],
      [7, 90, 'RECORD_REMEDIATION'],
      [8, 45, 'RECORD_VERIFICATION'],
      [9, 30, 'SUBMIT_PLAN'],
      [10, 105, 'APPROVE_PLAN'],
      [11, 90, 'RECORD_REMEDIATION'],
      [12, 5, 'RECORD_VERIFICATION'],
    ])
    expect(rows.map(intervalLabel)).toEqual([
      '40 min after the finding was observed',
      '10 min after opening',
      '1 h 00 min after assignment',
      '1 h 00 min after submission',
      '21 h 00 min after approval',
      '1 h 30 min after the fix',
      '45 min after the failure',
      '30 min after submission',
      '1 h 45 min after approval',
      '1 h 30 min after the fix',
      '5 min after the pass',
    ])
  })

  it('counts only the case\'s own events: the duplicate decision before the case is not a row', () => {
    const s = stateAfterStep(8)
    expect(s.events[0]!.type).toBe('CONFIRM_DUPLICATE')
    expect(caseIntervals(s, 'C-001').some((r) => r.seq === 1)).toBe(false)
    expect(caseIntervals(createSeed(), 'C-001')).toEqual([])
    expect(caseIntervals(s, 'C-999')).toEqual([])
  })

  it('follows the Explore clock rule of plus 30 minutes per command (spec §7.4)', () => {
    const s = ok(opened(), cmd('ASSIGN', 'avery', 'C-001', { ownerId: 'jordan' }))
    const rows = caseIntervals(s, 'C-001')
    expect(rows.map((r) => r.minutes)).toEqual([expect.any(Number), 30])
    expect(intervalLabel(rows[1]!)).toBe('30 min after opening')
  })

  it('names a rejection, a pass without closure and a plan after approval by the event before', () => {
    const rejected = run(submitted(), [
      cmd('REJECT_PLAN', 'morgan', 'C-001', { reason: 'Name the route.' }),
      cmd('SUBMIT_PLAN', 'jordan', 'C-001', { action: 'Second try.', expectedEvidence: 'Evidence.' }),
    ])
    const labels = caseIntervals(rejected, 'C-001').map(intervalLabel)
    expect(labels.slice(-2)).toEqual(['30 min after submission', '30 min after the rejection'])
    const closed = stateAfterStep(8)
    expect(intervalLabel(caseIntervals(closed, 'C-001').at(-1)!)).toBe('5 min after the pass')
    const replanned = ok(stateAfterStep(5), cmd('SUBMIT_PLAN', 'jordan', 'C-001', { action: 'Another plan.', expectedEvidence: 'Evidence.' }))
    expect(intervalLabel(caseIntervals(replanned, 'C-001').at(-1)!)).toBe('30 min after approval')
  })

  it('falls back to a plain word for an event type no case sequence produces', () => {
    const s = stateAfterStep(8)
    const clock = { ...s.events[0]!, type: 'ADVANCE_CLOCK' as const }
    expect(intervalLabel({ seq: 99, minutes: 15, previous: clock })).toBe('15 min after the previous step')
  })

  it('leaves out a row that would read negative and keeps the rest', () => {
    const s = opened()
    const c = theCase(s)
    const later = { ...s, findings: s.findings.map((f) => (f.id === c.findingId ? { ...f, observedAt: '2027-01-11T23:00:00Z' } : f)) }
    expect(caseIntervals(later, 'C-001')).toEqual([])
    const assigned = ok(later, cmd('ASSIGN', 'avery', 'C-001', { ownerId: 'jordan' }))
    expect(caseIntervals(assigned, 'C-001').map((r) => [r.minutes, r.previous?.type])).toEqual([[30, 'OPEN_CASE']])
  })
})
