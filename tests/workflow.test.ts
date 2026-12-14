import { describe, expect, it } from 'vitest'
import { createSeed } from '../src/domain/seed'
import { apply, applyAll, guardReasons, replay, SIMULATED_LABEL, STATUS_LABELS } from '../src/domain/workflow'
import { addDays, addMinutes } from '../src/domain/clock'
import type { AppState } from '../src/domain/types'
import {
  PLAN_A, PLAN_B, approved, assigned, at, closed, cmd, confirmed, expectRejected, failed, ok, opened, passed,
  remediated, run, submitted, theCase,
} from './helpers'

describe('D04 lifecycle: success paths (spec §7.3)', () => {
  it('T1 OPEN_CASE by the coordinator creates C-001 in needs-review with a computed decision', () => {
    const state = opened()
    const c = theCase(state)
    expect(c.id).toBe('C-001')
    expect(c.status).toBe('needs-review')
    expect(c.findingId).toBe('F01')
    expect(c.assetId).toBe('A1')
    expect(c.lane).toBe('Dealer Portal')
    expect(c.decision.priority).toBe('P1')
    expect(c.decision.ruleId).toBe('R2')
    expect(c.ownerId).toBeNull()
    expect(c.dueAt).toBeNull()
    expect(c.plan).toBeNull()
    expect(c.planHistory).toEqual([])
    expect(c.approval).toBeNull()
    expect(c.attempts).toEqual([])
    expect(c.closedAt).toBeNull()
    const ev = state.events.at(-1)!
    expect(ev.type).toBe('OPEN_CASE')
    expect(ev.caseId).toBe('C-001')
    expect(ev.payload.findingId).toBe('F01')
  })

  it('assigns case IDs in order of opening', () => {
    const state = run(confirmed(), [
      cmd('OPEN_CASE', 'avery', null, { findingId: 'F03' }),
      cmd('OPEN_CASE', 'avery', null, { findingId: 'F01' }),
    ])
    expect(state.cases.map((c) => [c.id, c.findingId])).toEqual([['C-001', 'F03'], ['C-002', 'F01']])
  })

  it('T2 ASSIGN sets the owner, the lane and a dueAt from the event time and the priority target', () => {
    const state = run(createSeed(), [
      cmd('CONFIRM_DUPLICATE', 'avery', null, { keepId: 'F01', mergedId: 'F02' }, at(1, '09:10')),
      cmd('OPEN_CASE', 'avery', null, { findingId: 'F01' }, at(1, '09:20')),
      cmd('ASSIGN', 'avery', 'C-001', { ownerId: 'jordan' }, at(1, '09:30')),
    ])
    const c = theCase(state)
    expect(c.status).toBe('assigned')
    expect(c.ownerId).toBe('jordan')
    expect(c.lane).toBe('Dealer Portal')
    expect(c.dueAt).toBe(at(2, '09:30'))
  })

  it('T2 uses the priority target: P4 gets 90 days, P3 30, P2 7', () => {
    let state = run(confirmed(), [
      cmd('OPEN_CASE', 'avery', null, { findingId: 'F05' }, at(1, '10:00')),
      cmd('OPEN_CASE', 'avery', null, { findingId: 'F04' }, at(1, '10:00')),
      cmd('OPEN_CASE', 'avery', null, { findingId: 'F03' }, at(1, '10:00')),
    ])
    state = run(state, [
      cmd('ASSIGN', 'avery', 'C-001', { ownerId: 'jordan' }, at(1, '10:00')),
      cmd('ASSIGN', 'avery', 'C-002', { ownerId: 'jordan' }, at(1, '10:00')),
      cmd('ASSIGN', 'avery', 'C-003', { ownerId: 'jordan' }, at(1, '10:00')),
    ])
    expect(theCase(state, 'C-001').dueAt).toBe(addDays(at(1, '10:00'), 90))
    expect(theCase(state, 'C-002').dueAt).toBe(addDays(at(1, '10:00'), 30))
    expect(theCase(state, 'C-003').dueAt).toBe(addDays(at(1, '10:00'), 7))
  })

  it('T3 SUBMIT_PLAN by the owner creates version 1 and moves to approval-pending', () => {
    const state = submitted()
    const c = theCase(state)
    expect(c.status).toBe('approval-pending')
    expect(c.plan).toMatchObject({ version: 1, authorId: 'jordan', ...PLAN_A })
    expect(c.plan!.submittedAt).toBe(state.clock)
    expect(c.planHistory).toEqual([])
    expect(c.approval).toBeNull()
  })

  it('T4 APPROVE_PLAN by a reviewer who is not the author binds the approval to the plan version', () => {
    const state = approved()
    const c = theCase(state)
    expect(c.status).toBe('approved')
    expect(c.approval).toEqual({ planVersion: 1, approverId: 'morgan', at: state.clock })
  })

  it('T5 REJECT_PLAN with a reason returns to assigned and keeps the plan for revision', () => {
    const state = ok(submitted(), cmd('REJECT_PLAN', 'morgan', 'C-001', { reason: 'Evidence is not specific enough.' }))
    const c = theCase(state)
    expect(c.status).toBe('assigned')
    expect(c.plan?.version).toBe(1)
    expect(c.approval).toBeNull()
    expect(state.events.at(-1)!.payload.reason).toBe('Evidence is not specific enough.')
    // The resubmission must differ (D-10) and becomes version 2 with v1 in history.
    expectRejected(state, cmd('SUBMIT_PLAN', 'jordan', 'C-001', PLAN_A), 'The revised plan must differ from version 1')
    const revised = ok(state, cmd('SUBMIT_PLAN', 'jordan', 'C-001', PLAN_B))
    expect(theCase(revised).plan?.version).toBe(2)
    expect(theCase(revised).planHistory.map((p) => p.version)).toEqual([1])
  })

  it('T3 from approved voids the approval: version 2, history length 1, approval cleared', () => {
    const state = ok(approved(), cmd('SUBMIT_PLAN', 'jordan', 'C-001', PLAN_B))
    const c = theCase(state)
    expect(c.status).toBe('approval-pending')
    expect(c.plan?.version).toBe(2)
    expect(c.planHistory).toHaveLength(1)
    expect(c.planHistory[0]?.version).toBe(1)
    expect(c.approval).toBeNull()
  })

  it('T6 RECORD_REMEDIATION by the owner on a current approval moves to verification-pending, labeled simulated', () => {
    const state = remediated()
    expect(theCase(state).status).toBe('verification-pending')
    const ev = state.events.at(-1)!
    expect(ev.type).toBe('RECORD_REMEDIATION')
    expect(ev.payload.label).toBe(SIMULATED_LABEL)
    expect(SIMULATED_LABEL).toBe('Simulated — no external action performed')
  })

  it('T7 RECORD_VERIFICATION takes its result from the fixture: F01 attempt 1 fails', () => {
    const state = failed()
    const c = theCase(state)
    expect(c.status).toBe('verification-failed')
    expect(c.attempts).toHaveLength(1)
    expect(c.attempts[0]).toEqual({
      attempt: 1,
      planVersion: 1,
      result: 'failed',
      expected: 'All 12 authorization regression checks pass.',
      observed: '11 of 12 passed. One legacy route is not covered by the change.',
      verifierId: 'morgan',
      at: state.clock,
      provenance: 'simulated',
    })
    const ev = state.events.at(-1)!
    expect(ev.payload).toMatchObject({ attempt: 1, planVersion: 1, result: 'failed' })
  })

  it('T7 a passed attempt keeps verification-pending; F01 attempt 2 passes against version 2', () => {
    const state = passed()
    const c = theCase(state)
    expect(c.status).toBe('verification-pending')
    expect(c.attempts.map((a) => [a.attempt, a.planVersion, a.result])).toEqual([[1, 1, 'failed'], [2, 2, 'passed']])
    expect(c.attempts[1]?.observed).toBe('12 of 12 passed.')
  })

  it('T7 any other finding passes on the first attempt with generic text', () => {
    const state = run(confirmed(), [
      cmd('OPEN_CASE', 'avery', null, { findingId: 'F03' }),
      cmd('ASSIGN', 'avery', 'C-001', { ownerId: 'jordan' }),
      cmd('SUBMIT_PLAN', 'jordan', 'C-001', { action: 'Collect the access review evidence.', expectedEvidence: 'Signed review on file.' }),
      cmd('APPROVE_PLAN', 'morgan', 'C-001'),
      cmd('RECORD_REMEDIATION', 'jordan', 'C-001'),
      cmd('RECORD_VERIFICATION', 'morgan', 'C-001'),
    ])
    const a = theCase(state).attempts[0]!
    expect([a.result, a.expected, a.observed]).toEqual(['passed', 'Agreed evidence is present.', 'Agreed evidence is present.'])
  })

  it('T8 CLOSE_CASE after a passed attempt on the current version sets verified-closed and closedAt', () => {
    const state = closed()
    const c = theCase(state)
    expect(c.status).toBe('verified-closed')
    expect(c.closedAt).toBe(state.clock)
    expect(state.events.at(-1)!.type).toBe('CLOSE_CASE')
  })

  it('T9 duplicate decisions are covered by D03; T10 ADVANCE_CLOCK moves the clock one day', () => {
    const seed = createSeed()
    const state = ok(seed, cmd('ADVANCE_CLOCK', 'avery'))
    expect(state.clock).toBe(addDays(seed.clock, 1))
    expect(state.events.at(-1)).toMatchObject({ type: 'ADVANCE_CLOCK', caseId: null, at: state.clock })
  })
})

describe('D04 lifecycle: rejections leave state and the event count unchanged', () => {
  it('author approving own plan', () => {
    expectRejected(submitted(), cmd('APPROVE_PLAN', 'jordan', 'C-001'), 'Jordan wrote this plan and cannot approve it')
  })

  it('separation of duties is reported before role (D-05)', () => {
    const s = submitted()
    expect(guardReasons(s, cmd('APPROVE_PLAN', 'jordan', 'C-001'))).toEqual([
      'Jordan wrote this plan and cannot approve it',
      'Only a reviewer can approve a plan',
    ])
    expectRejected(s, cmd('APPROVE_PLAN', 'avery', 'C-001'), 'Only a reviewer can approve a plan')
    expectRejected(s, cmd('REJECT_PLAN', 'jordan', 'C-001', { reason: 'x' }), 'Jordan wrote this plan and cannot reject it')
    expectRejected(s, cmd('REJECT_PLAN', 'morgan', 'C-001', { reason: '  ' }), 'A rejection needs a reason')
  })

  it('remediation on a stale approval', () => {
    const s = approved()
    const stale: AppState = {
      ...s,
      cases: s.cases.map((c) => (c.plan ? { ...c, plan: { ...c.plan, version: 2 } } : c)),
    }
    expectRejected(stale, cmd('RECORD_REMEDIATION', 'jordan', 'C-001'), 'Approval covers plan version 1, not the current version 2')
    expectRejected(s, cmd('RECORD_REMEDIATION', 'morgan', 'C-001'), 'Only the case owner, Jordan, can record remediation')
  })

  it('close after a failed attempt, and close with no passed attempt', () => {
    expectRejected(failed(), cmd('CLOSE_CASE', 'morgan', 'C-001'), 'C-001 failed verification and cannot be closed')
    expectRejected(remediated(), cmd('CLOSE_CASE', 'morgan', 'C-001'), 'The latest verification did not pass')
  })

  it('close when the passed attempt covers an older plan version', () => {
    const s = passed()
    const stale: AppState = {
      ...s,
      cases: s.cases.map((c) => (c.plan ? { ...c, plan: { ...c.plan, version: 3 } } : c)),
    }
    expectRejected(stale, cmd('CLOSE_CASE', 'morgan', 'C-001'), 'The passed verification covers plan version 2, not version 3')
  })

  it('verification by the author, and a second verification after a pass', () => {
    expectRejected(remediated(), cmd('RECORD_VERIFICATION', 'jordan', 'C-001'), 'Jordan wrote this plan and cannot verify it')
    expectRejected(remediated(), cmd('RECORD_VERIFICATION', 'avery', 'C-001'), 'Only a reviewer can record verification')
    expectRejected(passed(), cmd('RECORD_VERIFICATION', 'morgan', 'C-001'), 'Plan version 2 already has a passed verification')
    expectRejected(passed(), cmd('CLOSE_CASE', 'jordan', 'C-001'), 'Jordan wrote this plan and cannot close it')
    expectRejected(passed(), cmd('CLOSE_CASE', 'avery', 'C-001'), 'Only a reviewer can close a case')
  })

  it('double ASSIGN is rejected by status (D-17)', () => {
    expectRejected(assigned(), cmd('ASSIGN', 'avery', 'C-001', { ownerId: 'jordan' }), 'C-001 is assigned and cannot be assigned')
  })

  it('out-of-order time is rejected (D-06)', () => {
    const s = assigned()
    const earlier = addMinutes(s.clock, -1)
    expectRejected(s, cmd('SUBMIT_PLAN', 'jordan', 'C-001', PLAN_A, earlier), 'Event time precedes scenario clock')
    // Equal time is allowed.
    expect(apply(s, cmd('SUBMIT_PLAN', 'jordan', 'C-001', PLAN_A, s.clock)).ok).toBe(true)
  })

  it('role and existence guards on OPEN_CASE and ASSIGN', () => {
    const c = confirmed()
    expectRejected(c, cmd('OPEN_CASE', 'jordan', null, { findingId: 'F01' }), 'Only a coordinator can open a case')
    expectRejected(c, cmd('OPEN_CASE', 'avery', null, { findingId: 'F42' }), 'Finding F42 does not exist')
    const o = opened()
    expectRejected(o, cmd('OPEN_CASE', 'avery', null, { findingId: 'F01' }), 'F01 already has case C-001')
    expectRejected(o, cmd('ASSIGN', 'jordan', 'C-001', { ownerId: 'jordan' }), 'Only a coordinator can assign a case')
    expectRejected(o, cmd('ASSIGN', 'avery', 'C-001', { ownerId: 'morgan' }), 'Only an engineer can own a case')
    expectRejected(o, cmd('ASSIGN', 'avery', 'C-001', { ownerId: 'nobody' }), 'Only an engineer can own a case')
    expectRejected(o, cmd('ASSIGN', 'avery', 'C-009', { ownerId: 'jordan' }), 'Case C-009 does not exist')
    expectRejected(o, cmd('ASSIGN', 'avery', null, { ownerId: 'jordan' }), 'No case selected')
  })

  it('plan guards: owner only, non-empty fields', () => {
    const a = assigned()
    expectRejected(a, cmd('SUBMIT_PLAN', 'morgan', 'C-001', PLAN_A), 'Only the case owner, Jordan, can submit a plan')
    expectRejected(a, cmd('SUBMIT_PLAN', 'jordan', 'C-001', { action: ' ', expectedEvidence: 'x' }), 'A plan needs an action and expected evidence')
    expectRejected(a, cmd('SUBMIT_PLAN', 'jordan', 'C-001', { action: 'x' }), 'A plan needs an action and expected evidence')
  })

  it('every other status and command pair is rejected with the status in the reason', () => {
    const o = opened()
    expectRejected(o, cmd('SUBMIT_PLAN', 'jordan', 'C-001', PLAN_A), 'C-001 needs review and cannot be given a new plan')
    expectRejected(o, cmd('APPROVE_PLAN', 'morgan', 'C-001'), 'C-001 needs review and cannot be approved')
    const s = submitted()
    expectRejected(s, cmd('ASSIGN', 'avery', 'C-001', { ownerId: 'jordan' }), 'C-001 is awaiting approval and cannot be assigned')
    expectRejected(s, cmd('RECORD_REMEDIATION', 'jordan', 'C-001'), 'C-001 is awaiting approval and cannot be marked as remediated')
    expectRejected(approved(), cmd('RECORD_VERIFICATION', 'morgan', 'C-001'), 'C-001 is approved and cannot be verified')
    const done = closed()
    expectRejected(done, cmd('SUBMIT_PLAN', 'jordan', 'C-001', PLAN_B), 'C-001 is verified and closed and cannot be given a new plan')
    expectRejected(done, cmd('CLOSE_CASE', 'morgan', 'C-001'), 'C-001 is verified and closed and cannot be closed')
    expect(STATUS_LABELS['verification-pending']).toBe('awaiting verification')
  })

  it('the whole status × command matrix matches §7.3: every pair outside the table is rejected by status', () => {
    const byStatus: Record<string, () => AppState> = {
      'needs-review': opened,
      assigned,
      'approval-pending': submitted,
      approved,
      'verification-pending': remediated,
      'verification-failed': failed,
      'verified-closed': closed,
    }
    const allowed: Record<string, string[]> = {
      ASSIGN: ['needs-review'],
      SUBMIT_PLAN: ['assigned', 'approved', 'verification-failed'],
      APPROVE_PLAN: ['approval-pending'],
      REJECT_PLAN: ['approval-pending'],
      RECORD_REMEDIATION: ['approved'],
      RECORD_VERIFICATION: ['verification-pending'],
      CLOSE_CASE: ['verification-pending'],
    }
    const actorFor: Record<string, 'avery' | 'jordan' | 'morgan'> = {
      ASSIGN: 'avery', SUBMIT_PLAN: 'jordan', APPROVE_PLAN: 'morgan', REJECT_PLAN: 'morgan',
      RECORD_REMEDIATION: 'jordan', RECORD_VERIFICATION: 'morgan', CLOSE_CASE: 'morgan',
    }
    const payloadFor: Record<string, Record<string, string>> = {
      ASSIGN: { ownerId: 'jordan' }, SUBMIT_PLAN: PLAN_B, REJECT_PLAN: { reason: 'Needs more evidence.' },
    }
    let checked = 0
    for (const [status, build] of Object.entries(byStatus)) {
      const state = build()
      expect(theCase(state).status).toBe(status)
      for (const type of Object.keys(allowed) as Array<keyof typeof allowed>) {
        if (allowed[type]!.includes(status)) continue
        const r = apply(state, cmd(type as never, actorFor[type]!, 'C-001', payloadFor[type] ?? {}))
        expect(r.ok, `${type} from ${status}`).toBe(false)
        if (!r.ok) expect(r.reason, `${type} from ${status}`).toMatch(/^C-001 .* and cannot be /)
        checked++
      }
    }
    expect(checked).toBe(7 * 7 - 9) // 49 pairs, 9 allowed by the table
    // T9 is independent of case status: a coordinator can still decide a duplicate while cases are in flight.
    const live = run(createSeed(), [cmd('OPEN_CASE', 'avery', null, { findingId: 'F03' })])
    expect(apply(live, cmd('REJECT_DUPLICATE', 'avery', null, { keepId: 'F01', mergedId: 'F02' })).ok).toBe(true)
  })

  it('a malformed or non-canonical event time is rejected, never thrown (review fix)', () => {
    const s = assigned()
    for (const bad of ['garbage', '2027-01-12', 'Jan 12 2027', '+275760-09-13T00:00:00Z', `${s.clock.slice(0, -1)}.000Z`]) {
      expectRejected(s, cmd('ADVANCE_CLOCK', 'avery', null, {}, bad), 'Event time is not a valid scenario time')
    }
    expect(guardReasons(s, cmd('ADVANCE_CLOCK', 'avery', null, {}, 'garbage'))).toEqual(['Event time is not a valid scenario time'])
  })

  it('a missing payload is treated as empty, never thrown', () => {
    const s = confirmed()
    const noPayload = { type: 'OPEN_CASE', actorId: 'avery', caseId: null } as unknown as Parameters<typeof apply>[1]
    expectRejected(s, noPayload, 'Finding  does not exist')
    expect(apply(assigned(), { type: 'ADVANCE_CLOCK', actorId: 'avery', caseId: null } as unknown as Parameters<typeof apply>[1]).ok).toBe(true)
  })

  it('unknown actors and commands are rejected', () => {
    const s = createSeed()
    expectRejected(s, { type: 'ADVANCE_CLOCK', actorId: 'nobody' as never, caseId: null, payload: {} }, 'Unknown actor nobody')
    expectRejected(s, { type: 'EXPLODE' as never, actorId: 'avery', caseId: null, payload: {} }, 'Unknown command EXPLODE')
  })
})

describe('event log and replay (spec §5, D-06)', () => {
  it('stamps explore events at clock + 30 minutes and numbers them from 1', () => {
    const seed = createSeed()
    const s1 = ok(seed, cmd('CONFIRM_DUPLICATE', 'avery', null, { keepId: 'F01', mergedId: 'F02' }))
    expect(s1.clock).toBe(addMinutes(seed.clock, 30))
    const s2 = ok(s1, cmd('OPEN_CASE', 'avery', null, { findingId: 'F01' }))
    expect(s2.clock).toBe(addMinutes(seed.clock, 60))
    expect(s2.events.map((e) => e.seq)).toEqual([1, 2])
    expect(s2.events.map((e) => e.at)).toEqual([s1.clock, s2.clock])
  })

  it('uses the scripted time when a command carries one', () => {
    const s = ok(createSeed(), cmd('CONFIRM_DUPLICATE', 'avery', null, { keepId: 'F01', mergedId: 'F02' }, at(1, '09:10')))
    expect(s.clock).toBe(at(1, '09:10'))
    expect(s.events[0]!.at).toBe(at(1, '09:10'))
  })

  it('replay(seed, events) reproduces the state exactly', () => {
    const end = closed()
    expect(replay(createSeed(), end.events)).toEqual(end)
    expect(end.events).toHaveLength(12)
  })

  it('does not mutate the input state', () => {
    const seed = createSeed()
    const frozen = structuredClone(seed)
    ok(seed, cmd('CONFIRM_DUPLICATE', 'avery', null, { keepId: 'F01', mergedId: 'F02' }))
    expect(seed).toEqual(frozen)
  })

  it('applyAll throws on the first rejected command and replay throws on a tampered log', () => {
    expect(() => applyAll(createSeed(), [cmd('OPEN_CASE', 'jordan', null, { findingId: 'F03' })])).toThrow(/coordinator/)
    const end = closed()
    const tampered = end.events.map((e) => (e.type === 'APPROVE_PLAN' ? { ...e, actorId: 'jordan' as const } : e))
    expect(() => replay(createSeed(), tampered)).toThrow(/cannot approve/)
  })
})
