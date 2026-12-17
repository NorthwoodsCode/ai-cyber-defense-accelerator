import { describe, expect, it } from 'vitest'
import { createSeed, findingById } from '../src/domain/seed'
import { undecidedSuggestions } from '../src/domain/dedupe'
import {
  PLAN_V1, PLAN_V2, TOUR_STEP_COUNT, TOUR_STEPS, scriptedCommands, stateAfterStep, stateBeforeStep, totalPresses,
} from '../src/domain/tour'
import {
  awaitingApproval, closedAfterDue, openWork, overdueCount, priorityDistribution, sourceObservations, timeToClosure,
  verificationFailures, verifiedFixes, actionableCount, closureOutcomes,
} from '../src/domain/metrics'
import { formatDuration, formatScenarioTime } from '../src/domain/clock'
import { formatOf } from '../src/app/format'
import { at, theCase } from './helpers'

describe('D05 tour script (spec §9)', () => {
  it('has 11 steps with the §9 routes, titles and button labels', () => {
    expect(TOUR_STEP_COUNT).toBe(11)
    expect(TOUR_STEPS).toHaveLength(11)
    expect(TOUR_STEPS.map((s) => s.step)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11])
    expect(TOUR_STEPS.map((s) => [s.route, s.afterRoute])).toEqual([
      ['/', null],
      ['/findings', null],
      ['/findings', '/cases/C-001'],
      ['/cases/C-001', null],
      ['/cases/C-001', null],
      ['/cases/C-001', null],
      ['/cases/C-001', null],
      ['/cases/C-001', '/'],
      ['/readiness', null],
      ['/value', null],
      ['/report', null],
    ])
    expect(TOUR_STEPS.map((s) => s.title)).toEqual([
      'Six alerts, two tools, no owner',
      'One problem, reported twice',
      'Why this one goes first',
      'A plan, not a patch',
      'A second person signs off',
      'The fix that did not hold',
      'Change the plan, lose the approval',
      'Verified, then closed',
      'Before any real AI is connected',
      'What the time is worth',
      'The one-page version',
    ])
    expect(TOUR_STEPS.map((s) => s.buttonLabel)).toEqual([
      'Next', 'Confirm the match', 'Open and assign', 'Submit plan v1', 'Approve v1', 'Record fix and verify',
      'Revise and re-approve', 'Verify and close', 'Next', 'Next', 'Finish',
    ])
    expect(TOUR_STEPS.map((s) => s.narration)).toEqual([
      'Two security tools reported six issues. Nobody owns them yet, and two look like the same problem.',
      'Both tools flagged the same component on the dealer portal. A person confirms the match, and both source records are kept.',
      'Critical severity on an externally reachable, high-criticality system matches rule R2: P1, one-day target. It now has one owner and a due date.',
      'The engineer proposes a fix and the evidence that would prove it. The author cannot approve their own plan.',
      'A reviewer approves version 1. The approval is bound to that exact version.',
      'The fix is recorded, but the regression check fails. The case cannot be closed, and the one-day target has passed.',
      'Revising the plan voids the earlier approval. Version 2 needs its own sign-off.',
      'The check passes against version 2 and an independent reviewer closes the case. It closed five hours late; without verification it would have closed on time and still been broken.',
      "These are the provider's published requirements, with sources. Nothing here has been assessed; it is the list a real pilot would work through.",
      'An editable capacity model. Move the assumptions and watch break-even move.',
      'Everything you just saw, on one printable page.',
    ])
    expect(TOUR_STEPS.map((s) => s.pulseTarget)).toEqual([
      null, 'confirm-duplicate', 'open-case', 'submit-plan', 'approve-plan', 'record-remediation', 'submit-plan',
      'record-remediation', null, null, null,
    ])
    for (const s of TOUR_STEPS) {
      expect(s.commands.length > 0).toBe(s.buttonLabel !== 'Next' && s.buttonLabel !== 'Finish')
      if (s.commands.length) expect(s.pulseTarget).not.toBeNull()
      for (const c of s.commands) expect(typeof c.at).toBe('string')
    }
  })

  it('scripts the 12 events with their actors and scenario times', () => {
    const all = scriptedCommands(11)
    expect(all).toHaveLength(12)
    expect(all.map((c) => [c.type, c.actorId, c.at])).toEqual([
      ['CONFIRM_DUPLICATE', 'avery', at(1, '09:10')],
      ['OPEN_CASE', 'avery', at(1, '09:20')],
      ['ASSIGN', 'avery', at(1, '09:30')],
      ['SUBMIT_PLAN', 'jordan', at(1, '10:30')],
      ['APPROVE_PLAN', 'morgan', at(1, '11:30')],
      ['RECORD_REMEDIATION', 'jordan', at(2, '08:30')],
      ['RECORD_VERIFICATION', 'morgan', at(2, '10:00')],
      ['SUBMIT_PLAN', 'jordan', at(2, '10:45')],
      ['APPROVE_PLAN', 'morgan', at(2, '11:15')],
      ['RECORD_REMEDIATION', 'jordan', at(2, '13:00')],
      ['RECORD_VERIFICATION', 'morgan', at(2, '14:30')],
      ['CLOSE_CASE', 'morgan', at(2, '14:35')],
    ])
    expect(all[3]!.payload).toEqual(PLAN_V1)
    expect(all[7]!.payload).toEqual(PLAN_V2)
    expect(PLAN_V1.action).toMatch(/^Enforce server-side authorization/)
    expect(PLAN_V2.action).toMatch(/^Extend the change to the legacy quote-export route/)
    expect(scriptedCommands(0)).toEqual([])
    expect(scriptedCommands(3)).toHaveLength(3)
  })

  it('counts 18 presses in a full run: 7 actions, 10 Next and 1 Finish (D-04)', () => {
    expect(totalPresses()).toBe(18)
    expect(TOUR_STEPS.filter((s) => s.commands.length > 0)).toHaveLength(7)
  })

  it('the acting persona of a step is the actor of its first command, Avery otherwise', () => {
    expect(TOUR_STEPS.map((s) => s.actingPersonaId)).toEqual([
      'avery', 'avery', 'avery', 'jordan', 'morgan', 'jordan', 'jordan', 'jordan', 'avery', 'avery', 'avery',
    ])
  })

  it('after step 1: six observations, six actionable, one suggestion, P1 2 / P2 2 / P3 1 / P4 1, no cases, Day 1 · 09:00', () => {
    const s = stateAfterStep(1)
    expect(s).toEqual(createSeed())
    expect(sourceObservations(s)).toBe(6)
    expect(actionableCount(s)).toBe(6)
    expect(undecidedSuggestions(s)).toHaveLength(1)
    expect(priorityDistribution(s)).toEqual({ P1: 2, P2: 2, P3: 1, P4: 1 })
    expect(s.cases).toHaveLength(0)
    expect(formatScenarioTime(s.clock)).toBe('Day 1 · 09:00')
  })

  it('after step 2: five actionable, P1 1, F02 merged into F01, still six observations', () => {
    const s = stateAfterStep(2)
    expect(actionableCount(s)).toBe(5)
    expect(priorityDistribution(s)).toEqual({ P1: 1, P2: 2, P3: 1, P4: 1 })
    expect(findingById(s, 'F02')!.mergedInto).toBe('F01')
    expect(sourceObservations(s)).toBe(6)
    expect(formatScenarioTime(s.clock)).toBe('Day 1 · 09:10')
  })

  it('after step 3: C-001 assigned to Jordan in Dealer Portal, due Day 2 · 09:30, P1 / R2 / not provisional', () => {
    const c = theCase(stateAfterStep(3))
    expect(c.status).toBe('assigned')
    expect(c.ownerId).toBe('jordan')
    expect(c.lane).toBe('Dealer Portal')
    expect(c.dueAt).toBe(at(2, '09:30'))
    expect(formatScenarioTime(c.dueAt!)).toBe('Day 2 · 09:30')
    expect([c.decision.priority, c.decision.ruleId, c.decision.provisional]).toEqual(['P1', 'R2', false])
  })

  it('after step 4: approval-pending, plan version 1, awaiting approval 1', () => {
    const s = stateAfterStep(4)
    const c = theCase(s)
    expect(c.status).toBe('approval-pending')
    expect(c.plan?.version).toBe(1)
    expect(awaitingApproval(s)).toBe(1)
  })

  it('after step 5: approved, approval bound to version 1', () => {
    const c = theCase(stateAfterStep(5))
    expect(c.status).toBe('approved')
    expect(c.approval?.planVersion).toBe(1)
  })

  it('after step 6: verification-failed, failures 1, overdue 1, Day 2 · 10:00', () => {
    const s = stateAfterStep(6)
    expect(theCase(s).status).toBe('verification-failed')
    expect(verificationFailures(s)).toBe(1)
    expect(overdueCount(s)).toBe(1)
    expect(formatScenarioTime(s.clock)).toBe('Day 2 · 10:00')
  })

  it('after step 7: approved again, plan version 2, approval for version 2, one plan in history', () => {
    const c = theCase(stateAfterStep(7))
    expect(c.status).toBe('approved')
    expect(c.plan?.version).toBe(2)
    expect(c.approval?.planVersion).toBe(2)
    expect(c.planHistory).toHaveLength(1)
  })

  it('after step 8: verified-closed, fixes 1, overdue 0, open work 4, failures 1, 29 h 15 min to close, 5 h 05 min late, 12 events', () => {
    const s = stateAfterStep(8)
    const c = theCase(s)
    expect(c.status).toBe('verified-closed')
    expect(verifiedFixes(s)).toBe(1)
    expect(overdueCount(s)).toBe(0)
    expect(openWork(s)).toBe(4)
    expect(verificationFailures(s)).toBe(1)
    expect(timeToClosure(c, s.events)).toBe(29 * 60 + 15)
    expect(formatDuration(timeToClosure(c, s.events)!)).toBe('29 h 15 min')
    expect(closedAfterDue(c)).toBe(5 * 60 + 5)
    expect(formatDuration(closedAfterDue(c)!)).toBe('5 h 05 min')
    expect(closureOutcomes(stateAfterStep(7))).toEqual({ eligible: 0, late: 0, onTime: 0, excluded: 0 })
    expect(closureOutcomes(s)).toEqual({ eligible: 1, late: 1, onTime: 0, excluded: 0 })
    expect(formatOf(closureOutcomes(s).late, closureOutcomes(s).eligible)).toBe('1 of 1')
    expect(s.events).toHaveLength(12)
    expect(formatScenarioTime(s.clock)).toBe('Day 2 · 14:35')
  })

  it('steps 9 to 11 leave the state unchanged', () => {
    const eight = stateAfterStep(8)
    expect(stateAfterStep(9)).toEqual(eight)
    expect(stateAfterStep(10)).toEqual(eight)
    expect(stateAfterStep(11)).toEqual(eight)
  })

  it('the before state of step N equals the after state of step N−1, and step 1 starts at the seed', () => {
    expect(stateBeforeStep(1)).toEqual(createSeed())
    for (let n = 2; n <= 11; n++) expect(stateBeforeStep(n)).toEqual(stateAfterStep(n - 1))
  })

  it('rejects step numbers outside 1–11', () => {
    expect(() => stateBeforeStep(0)).toThrow()
    expect(() => stateAfterStep(12)).toThrow()
  })
})
