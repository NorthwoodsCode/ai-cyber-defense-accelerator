import { describe, expect, it } from 'vitest'
import { scenarioTime } from '../src/domain/clock'
import { createSeed } from '../src/domain/seed'
import { stateAfterStep } from '../src/domain/tour'
import { groupByRole, ROLE_ORDER, WAITS_ON, waitingOn } from '../src/domain/waiting'
import { approved, cmd, ok, submitted } from './helpers'

const byId = (state: Parameters<typeof waitingOn>[0], id: string) => waitingOn(state).find((i) => i.id === id)

describe('work in motion (D-56): who the next move waits on', () => {
  it('on the seed every actionable finding waits on the coordinator, longest wait first', () => {
    const items = waitingOn(createSeed())
    expect(items.map((i) => [i.id, i.minutes])).toEqual([
      ['F03', 55],
      ['F04', 45],
      ['F05', 35],
      ['F01', 20],
      ['F02', 15],
      ['F06', 10],
    ])
    for (const i of items) {
      expect(i.kind).toBe('finding')
      expect(i.findingId).toBe(i.id)
      expect(i.role).toBe('coordinator')
      expect(i.personaId).toBeNull()
      expect(i.status).toBeNull()
      expect(i.overdue).toBe(false)
    }
    expect(items.map((i) => i.lane)).toEqual(['Platform Operations', 'Data & Reporting', 'Service Desk', 'Dealer Portal', 'Dealer Portal', 'Dealer Portal'])
    expect(items.map((i) => [i.priority, i.provisional])).toEqual([
      ['P2', false],
      ['P3', false],
      ['P4', false],
      ['P1', false],
      ['P1', false],
      ['P2', true],
    ])
    expect(byId(createSeed(), 'F03')!.sinceAt).toBe(scenarioTime(1, '08:05'))
  })

  it('drops the merged observation after the duplicate is confirmed', () => {
    expect(waitingOn(stateAfterStep(2)).map((i) => i.id)).toEqual(['F03', 'F04', 'F05', 'F01', 'F06'])
  })

  it('follows the scripted case through the status map, from its last log entry, with the overdue mark', () => {
    const expectAt = (step: number, want: Partial<ReturnType<typeof waitingOn>[number]>) => {
      const item = byId(stateAfterStep(step), 'C-001')
      expect(item, `step ${step}`).toBeDefined()
      expect(item).toMatchObject({ kind: 'case', findingId: 'F01', lane: 'Dealer Portal', priority: 'P1', ...want })
      expect(byId(stateAfterStep(step), 'F01')).toBeUndefined()
    }
    expectAt(3, { role: 'engineer', personaId: 'jordan', status: 'assigned', sinceAt: scenarioTime(1, '09:30'), minutes: 0, overdue: false })
    expectAt(4, { role: 'reviewer', personaId: null, status: 'approval-pending', sinceAt: scenarioTime(1, '10:30'), minutes: 0, overdue: false })
    expectAt(5, { role: 'engineer', personaId: 'jordan', status: 'approved', sinceAt: scenarioTime(1, '11:30'), minutes: 0, overdue: false })
    expectAt(6, { role: 'engineer', personaId: 'jordan', status: 'verification-failed', sinceAt: scenarioTime(2, '10:00'), minutes: 0, overdue: true })
    expectAt(7, { role: 'engineer', personaId: 'jordan', status: 'approved', sinceAt: scenarioTime(2, '11:15'), minutes: 0, overdue: true })
    const end = waitingOn(stateAfterStep(8))
    expect(end.map((i) => [i.id, i.role, i.minutes])).toEqual([
      ['F03', 'coordinator', 1830],
      ['F04', 'coordinator', 1820],
      ['F05', 'coordinator', 1810],
      ['F06', 'coordinator', 1785],
    ])
  })

  it('ages items against the scenario clock, so a case waits from its last entry while findings keep waiting from observation', () => {
    const s = stateAfterStep(5)
    expect(byId(s, 'C-001')!.minutes).toBe(0)
    expect(byId(s, 'F03')!.minutes).toBe(205)
    const later = ok(s, cmd('ADVANCE_CLOCK', 'avery', null, {}, scenarioTime(2, '09:00')))
    expect(byId(later, 'C-001')!.minutes).toBe(1290)
    expect(byId(later, 'C-001')!.overdue).toBe(false)
    expect(byId(later, 'F03')!.minutes).toBe(1495)
  })

  it('in Explore a case just opened waits on the coordinator from its opening entry', () => {
    const s = ok(createSeed(), cmd('OPEN_CASE', 'avery', null, { findingId: 'F03' }))
    const item = byId(s, 'C-001')!
    expect(item).toMatchObject({ kind: 'case', findingId: 'F03', role: 'coordinator', personaId: null, status: 'needs-review', sinceAt: scenarioTime(1, '09:30'), minutes: 0 })
    expect(waitingOn(s)).toHaveLength(6)
    expect(byId(s, 'F03')).toBeUndefined()
  })

  it('puts a recorded fix on the reviewer and a rejected plan back on its engineer', () => {
    const pending = ok(approved(), cmd('RECORD_REMEDIATION', 'jordan', 'C-001', {}))
    expect(byId(pending, 'C-001')).toMatchObject({ role: 'reviewer', personaId: null, status: 'verification-pending', sinceAt: pending.clock, minutes: 0 })
    const rejected = ok(submitted(), cmd('REJECT_PLAN', 'morgan', 'C-001', { reason: 'Evidence does not cover the fix.' }))
    expect(byId(rejected, 'C-001')).toMatchObject({ role: 'engineer', personaId: 'jordan', status: 'assigned', sinceAt: rejected.clock, minutes: 0 })
  })

  it('orders equal waits by id', () => {
    const s = createSeed()
    const same = { ...s, findings: s.findings.map((f) => ({ ...f, observedAt: scenarioTime(1, '08:00') })) }
    expect(waitingOn(same).map((i) => i.id)).toEqual(['F01', 'F02', 'F03', 'F04', 'F05', 'F06'])
  })

  it('maps every open status to a role and leaves the closed status out', () => {
    expect(ROLE_ORDER).toEqual(['coordinator', 'engineer', 'reviewer'])
    expect(WAITS_ON).toEqual({
      'needs-review': 'coordinator',
      assigned: 'engineer',
      'approval-pending': 'reviewer',
      approved: 'engineer',
      'verification-pending': 'reviewer',
      'verification-failed': 'engineer',
    })
  })

  it('groups by role with the oldest wait per column and null for an empty column', () => {
    const seedGroups = groupByRole(waitingOn(createSeed()))
    expect(seedGroups.coordinator.items.map((i) => i.id)).toEqual(['F03', 'F04', 'F05', 'F01', 'F02', 'F06'])
    expect(seedGroups.coordinator.oldestMinutes).toBe(55)
    expect(seedGroups.engineer).toEqual({ items: [], oldestMinutes: null })
    expect(seedGroups.reviewer).toEqual({ items: [], oldestMinutes: null })
    const step4 = groupByRole(waitingOn(stateAfterStep(4)))
    expect(step4.reviewer.items.map((i) => i.id)).toEqual(['C-001'])
    expect(step4.reviewer.oldestMinutes).toBe(0)
    expect(step4.coordinator.items.map((i) => i.id)).toEqual(['F03', 'F04', 'F05', 'F06'])
    expect(step4.coordinator.oldestMinutes).toBe(145)
    expect(step4.engineer.items).toEqual([])
  })
})
