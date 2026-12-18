import { describe, expect, it } from 'vitest'
import { createSeed } from '../src/domain/seed'
import {
  caseEvents, closureOutcomes, kpis, openWork, overdueCases, pipelineCounts, priorityQueue, recentActivity, sourceCount, timeToClosure, closedAfterDue,
} from '../src/domain/metrics'
import { stateAfterStep } from '../src/domain/tour'
import { addDays } from '../src/domain/clock'
import { cmd, confirmed, failed, ok, opened, run, theCase } from './helpers'

describe('metrics and selectors (spec §7.6, §4.2, D-09, D-18)', () => {
  it('KPI cards: actionable, awaiting approval, verified fixes, overdue', () => {
    expect(kpis(createSeed())).toEqual({ actionable: 6, awaitingApproval: 0, verifiedFixes: 0, overdue: 0 })
    expect(kpis(stateAfterStep(4))).toEqual({ actionable: 5, awaitingApproval: 1, verifiedFixes: 0, overdue: 0 })
    expect(kpis(stateAfterStep(6))).toEqual({ actionable: 5, awaitingApproval: 0, verifiedFixes: 0, overdue: 1 })
    expect(kpis(stateAfterStep(8))).toEqual({ actionable: 5, awaitingApproval: 0, verifiedFixes: 1, overdue: 0 })
  })

  it('pipeline strip: observed → actionable → owned → approved → verified', () => {
    expect(pipelineCounts(createSeed())).toEqual({ observed: 6, actionable: 6, owned: 0, approved: 0, verified: 0 })
    expect(pipelineCounts(stateAfterStep(3))).toEqual({ observed: 6, actionable: 5, owned: 1, approved: 0, verified: 0 })
  })

  it('counts the distinct simulated source tools, merged findings included (D-54)', () => {
    expect(sourceCount(createSeed())).toBe(2)
    expect(sourceCount(stateAfterStep(3))).toBe(2)
    expect(sourceCount({ findings: createSeed().findings.filter((f) => f.source === 'sim-scanner') })).toBe(1)
    expect(sourceCount({ findings: [] })).toBe(0)
    expect(pipelineCounts(stateAfterStep(5))).toEqual({ observed: 6, actionable: 5, owned: 1, approved: 1, verified: 0 })
    expect(pipelineCounts(stateAfterStep(7))).toEqual({ observed: 6, actionable: 5, owned: 1, approved: 1, verified: 0 })
    expect(pipelineCounts(stateAfterStep(8))).toEqual({ observed: 6, actionable: 5, owned: 1, approved: 1, verified: 1 })
  })

  it('priority queue lists actionable findings by priority then ID, with their case when one exists', () => {
    const seed = createSeed()
    expect(priorityQueue(seed).map((q) => [q.finding.id, q.decision.priority])).toEqual([
      ['F01', 'P1'], ['F02', 'P1'], ['F03', 'P2'], ['F06', 'P2'], ['F04', 'P3'], ['F05', 'P4'],
    ])
    const s = stateAfterStep(3)
    const q = priorityQueue(s)
    expect(q.map((x) => x.finding.id)).toEqual(['F01', 'F03', 'F06', 'F04', 'F05'])
    expect(q[0]!.case?.id).toBe('C-001')
    expect(q[1]!.case).toBeNull()
    expect(q[0]!.asset.id).toBe('A1')
  })

  it('overdue uses the clock, not wall time, and excludes closed cases', () => {
    const s = failed()
    expect(overdueCases(s)).toEqual([])
    const later = ok(s, cmd('ADVANCE_CLOCK', 'avery'))
    expect(overdueCases(later).map((c) => c.id)).toEqual(['C-001'])
    expect(kpis(later).overdue).toBe(1)
    const two = run(confirmed(), [
      cmd('OPEN_CASE', 'avery', null, { findingId: 'F05' }),
      cmd('ASSIGN', 'avery', 'C-001', { ownerId: 'jordan' }),
    ])
    const soon = { ...two, clock: addDays(two.clock, 89) }
    const late = { ...two, clock: addDays(two.clock, 91) }
    expect(overdueCases(soon)).toEqual([])
    expect(overdueCases(late)).toHaveLength(1)
  })

  it('open work counts actionable findings without a verified-closed case', () => {
    expect(openWork(createSeed())).toBe(6)
    expect(openWork(stateAfterStep(2))).toBe(5)
    expect(openWork(stateAfterStep(7))).toBe(5)
    expect(openWork(stateAfterStep(8))).toBe(4)
  })

  it('time to closure and lateness are null until the case is closed', () => {
    const c = theCase(opened())
    expect(timeToClosure(c, opened().events)).toBeNull()
    expect(closedAfterDue(c)).toBeNull()
    const s = stateAfterStep(8)
    const done = theCase(s)
    expect(timeToClosure(done, s.events)).toBe(1755)
    expect(closedAfterDue(done)).toBe(305)
    // A case closed before its due date reports a negative lateness, never clipped.
    const early = { ...done, closedAt: '2027-01-12T09:00:00Z' }
    expect(closedAfterDue(early)).toBe(-30)
  })

  it('closure outcomes (D-48): late of eligible, on-time and early count on time, closures without a target are excluded', () => {
    expect(closureOutcomes(createSeed())).toEqual({ eligible: 0, late: 0, onTime: 0, excluded: 0 })
    expect(closureOutcomes(opened())).toEqual({ eligible: 0, late: 0, onTime: 0, excluded: 0 })
    expect(closureOutcomes(stateAfterStep(7))).toEqual({ eligible: 0, late: 0, onTime: 0, excluded: 0 })
    const s = stateAfterStep(8)
    const done = theCase(s)
    expect(closureOutcomes(s)).toEqual({ eligible: 1, late: 1, onTime: 0, excluded: 0 })
    const onTime = { ...s, cases: [{ ...done, closedAt: done.dueAt }] }
    expect(closureOutcomes(onTime)).toEqual({ eligible: 1, late: 0, onTime: 1, excluded: 0 })
    const early = { ...s, cases: [{ ...done, closedAt: '2027-01-12T09:00:00Z' }] }
    expect(closureOutcomes(early)).toEqual({ eligible: 1, late: 0, onTime: 1, excluded: 0 })
    const noTarget = { ...s, cases: [{ ...done, dueAt: null }] }
    expect(closureOutcomes(noTarget)).toEqual({ eligible: 0, late: 0, onTime: 0, excluded: 1 })
    // Two closures, one late and one on time; an open case with a target in the past counts nowhere here.
    const two = { ...s, cases: [done, { ...done, id: 'C-002', closedAt: done.dueAt }, { ...done, id: 'C-003', status: 'assigned' as const, closedAt: null }] }
    expect(closureOutcomes(two)).toEqual({ eligible: 2, late: 1, onTime: 1, excluded: 0 })
  })

  it('recent activity is newest first and case events are filtered by case', () => {
    const s = stateAfterStep(8)
    const recent = recentActivity(s, 3)
    expect(recent.map((e) => e.seq)).toEqual([12, 11, 10])
    expect(caseEvents(s, 'C-001').map((e) => e.seq)).toEqual([2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12])
    expect(caseEvents(s, 'C-002')).toEqual([])
  })
})
