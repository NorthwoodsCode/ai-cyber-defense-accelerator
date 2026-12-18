import { describe, expect, it } from 'vitest'
import { controlText, decisionText, dutiesShort, dutiesText, shortDecision } from '../src/app/ledger'
import { controlsThatActed, decisionRows, dutiesFor } from '../src/domain/ledger'
import { createSeed } from '../src/domain/seed'
import { stateAfterStep } from '../src/domain/tour'
import { closed, cmd, ok, opened, passed, run, submitted } from './helpers'

describe('decision ledger (D-52): who decided what, read from the event log alone', () => {
  it('pins the scripted case after step 8: eleven rows with actor, role and the facts of each decision', () => {
    const rows = decisionRows(stateAfterStep(8), 'C-001')
    expect(rows.map((r) => [r.seq, r.actorId, r.role, r.detail.kind])).toEqual([
      [2, 'avery', 'coordinator', 'opened'],
      [3, 'avery', 'coordinator', 'assigned'],
      [4, 'jordan', 'engineer', 'plan-submitted'],
      [5, 'morgan', 'reviewer', 'plan-approved'],
      [6, 'jordan', 'engineer', 'remediation-recorded'],
      [7, 'morgan', 'reviewer', 'verification-recorded'],
      [8, 'jordan', 'engineer', 'plan-submitted'],
      [9, 'morgan', 'reviewer', 'plan-approved'],
      [10, 'jordan', 'engineer', 'remediation-recorded'],
      [11, 'morgan', 'reviewer', 'verification-recorded'],
      [12, 'morgan', 'reviewer', 'closed'],
    ])
    expect(rows[0]!.detail).toEqual({ kind: 'opened', findingId: 'F01', priority: 'P1', ruleId: 'R2', provisional: false })
    expect(rows[1]!.detail).toEqual({ kind: 'assigned', ownerId: 'jordan', dueAt: '2027-01-12T09:30:00Z' })
    expect(rows[3]!.detail).toEqual({ kind: 'plan-approved', version: 1 })
    expect(rows[5]!.detail).toEqual({ kind: 'verification-recorded', attempt: 1, version: 1, result: 'failed' })
    expect(rows[10]!.detail).toEqual({ kind: 'closed', version: 2, lateMinutes: 305 })
    expect(rows.map((r) => r.at)).toEqual(stateAfterStep(8).events.slice(1).map((e) => e.at))
  })

  it('words every scripted row in full and in short', () => {
    const rows = decisionRows(stateAfterStep(8), 'C-001')
    expect(rows.map(decisionText)).toEqual([
      'Opened for F01 at P1 under rule R2',
      'Assigned to Jordan, due Day 2 · 09:30',
      'Submitted plan v1',
      'Approved plan v1',
      'Recorded the fix for plan v1 (simulated)',
      'Recorded verification attempt 1 on plan v1: failed (result from fixture)',
      'Submitted plan v2',
      'Approved plan v2',
      'Recorded the fix for plan v2 (simulated)',
      'Recorded verification attempt 2 on plan v2: passed (result from fixture)',
      'Closed as verified on plan v2, 5 h 05 min after the target',
    ])
    expect(rows.map(shortDecision).join(' · ')).toBe(
      'opened P1 (R2) · assigned to Jordan · plan v1 · approved v1 · fix v1 · attempt 1 failed · plan v2 · approved v2 · fix v2 · attempt 2 passed · closed 5 h 05 min late',
    )
  })

  it('has no rows for the seed, for an unknown case, or for events that belong to no case', () => {
    expect(decisionRows(createSeed(), 'C-001')).toEqual([])
    expect(decisionRows(stateAfterStep(8), 'C-999')).toEqual([])
    const s = stateAfterStep(8)
    expect(s.events[0]!.type).toBe('CONFIRM_DUPLICATE')
    expect(decisionRows(s, 'C-001').some((r) => r.seq === 1)).toBe(false)
  })

  it('words a rejection, a provisional opening and a closure on time', () => {
    const rejected = ok(submitted(), cmd('REJECT_PLAN', 'morgan', 'C-001', { reason: 'Name the route.' }))
    const last = decisionRows(rejected, 'C-001').at(-1)!
    expect(last.detail).toEqual({ kind: 'plan-rejected', version: 1, reason: 'Name the route.' })
    expect(decisionText(last)).toBe('Rejected plan v1: Name the route.')
    expect(shortDecision(last)).toBe('rejected v1')

    const provisional = ok(createSeed(), cmd('OPEN_CASE', 'avery', null, { findingId: 'F06' }))
    const first = decisionRows(provisional, 'C-001')[0]!
    expect(first.detail).toEqual({ kind: 'opened', findingId: 'F06', priority: 'P2', ruleId: 'R6', provisional: true })
    expect(decisionText(first)).toBe('Opened for F06 at P2 provisional under rule R6')
    expect(shortDecision(first)).toBe('opened P2 provisional (R6)')

    // The Explore clock adds 30 minutes per command, so the hand-run chain closes well inside its one-day target.
    const onTime = decisionRows(closed(), 'C-001').at(-1)!
    expect(onTime.detail).toEqual({ kind: 'closed', version: 2, lateMinutes: -1170 })
    expect(decisionText(onTime)).toBe('Closed as verified on plan v2, on time')
    expect(shortDecision(onTime)).toBe('closed on time')

    // Closing at the very minute of the target counts as on time, in the row and in the controls.
    const due = closed().cases[0]!.dueAt!
    const onTheDot = ok(passed(), cmd('CLOSE_CASE', 'morgan', 'C-001', {}, due))
    const dot = decisionRows(onTheDot, 'C-001').at(-1)!
    expect(dot.detail).toEqual({ kind: 'closed', version: 2, lateMinutes: 0 })
    expect(decisionText(dot)).toBe('Closed as verified on plan v2, on time')
    expect(controlsThatActed(onTheDot).some((c) => c.control === 'closed-late')).toBe(false)
  })

  it('keeps two interleaved cases apart: rows, duties and lapses belong to their own case', () => {
    const two = run(opened(), [
      cmd('OPEN_CASE', 'avery', null, { findingId: 'F03' }),
      cmd('ASSIGN', 'avery', 'C-001', { ownerId: 'jordan' }),
      cmd('ASSIGN', 'avery', 'C-002', { ownerId: 'jordan' }),
      cmd('SUBMIT_PLAN', 'jordan', 'C-001', { action: 'First.', expectedEvidence: 'Evidence.' }),
      cmd('APPROVE_PLAN', 'morgan', 'C-001'),
      cmd('SUBMIT_PLAN', 'jordan', 'C-002', { action: 'Other case.', expectedEvidence: 'Evidence.' }),
    ])
    expect(decisionRows(two, 'C-001').map((r) => r.detail.kind)).toEqual(['opened', 'assigned', 'plan-submitted', 'plan-approved'])
    expect(decisionRows(two, 'C-002').map((r) => [r.seq, r.detail.kind])).toEqual([
      [3, 'opened'],
      [5, 'assigned'],
      [8, 'plan-submitted'],
    ])
    expect(dutiesFor(two, 'C-002')).toEqual({ authors: ['jordan'], approvers: [], verifiers: [], closer: null, separated: null })
    // The plan on C-002 does not lapse C-001's approval; a revision on C-001 does, and names C-001.
    expect(controlsThatActed(two).map((c) => c.control)).toEqual(['duplicate-correlation'])
    const revised = ok(two, cmd('SUBMIT_PLAN', 'jordan', 'C-001', { action: 'Second.', expectedEvidence: 'Evidence.' }))
    expect(controlsThatActed(revised).at(-1)).toMatchObject({ control: 'version-bound-approval', caseId: 'C-001', lapsedVersion: 1, newVersion: 2 })
  })

  it('leaves out an event whose actor the scenario does not know, in the rows, the duties and the controls alike', () => {
    const s = stateAfterStep(8)
    const unknown = { ...s, events: s.events.map((e) => (e.seq === 9 ? { ...e, actorId: 'nobody' as 'morgan' } : e)) }
    expect(decisionRows(unknown, 'C-001').map((r) => r.seq)).not.toContain(9)
    expect(dutiesFor(unknown, 'C-001').approvers).toEqual(['morgan'])
    // Without the (unknown) approval of v2 on record, nothing is in force to lapse afterwards; the other three traces stay.
    expect(controlsThatActed(unknown).map((c) => c.control)).toEqual(['duplicate-correlation', 'failed-verification', 'version-bound-approval', 'closed-late'])
    expect(controlsThatActed(unknown).every((c) => c.actorId !== ('nobody' as string))).toBe(true)
  })
})

describe('duties (D-52): authors, approvers, verifiers and closer from the log, and whether they were separated', () => {
  it('is empty before a plan and null until something was approved, verified or closed', () => {
    expect(dutiesFor(createSeed(), 'C-001')).toEqual({ authors: [], approvers: [], verifiers: [], closer: null, separated: null })
    const d = dutiesFor(opened(), 'C-001')
    expect(d.separated).toBeNull()
    expect(dutiesText(d)).toBe('No approval, verification or closure yet.')
    expect(dutiesShort(d)).toBe('')
    expect(dutiesFor(submitted(), 'C-001')).toEqual({ authors: ['jordan'], approvers: [], verifiers: [], closer: null, separated: null })
  })

  it('pins the scripted case: Jordan wrote both plans, Morgan approved, verified and closed, every duty separated', () => {
    const d = dutiesFor(stateAfterStep(8), 'C-001')
    expect(d).toEqual({ authors: ['jordan'], approvers: ['morgan'], verifiers: ['morgan'], closer: 'morgan', separated: true })
    expect(dutiesText(d)).toBe(
      'Plans by Jordan; approvals by Morgan; verification by Morgan; closed by Morgan. Every approval, verification and closure was by someone other than the author of the plan it covers.',
    )
    expect(dutiesShort(d)).toBe('Duties separated.')
    const partial = dutiesFor(stateAfterStep(5), 'C-001')
    expect(partial).toEqual({ authors: ['jordan'], approvers: ['morgan'], verifiers: [], closer: null, separated: true })
    expect(dutiesText(partial)).toBe('Plans by Jordan; approvals by Morgan. Every approval, verification and closure was by someone other than the author of the plan it covers.')
  })

  it('reports what the log says, not what the guards allow: an approval by the author reads as not separated', () => {
    const s = stateAfterStep(8)
    const tampered = { ...s, events: s.events.map((e) => (e.seq === 5 ? { ...e, actorId: 'jordan' as const } : e)) }
    const d = dutiesFor(tampered, 'C-001')
    expect(d.approvers).toEqual(['jordan', 'morgan'])
    expect(d.separated).toBe(false)
    expect(dutiesText(d)).toBe(
      'Plans by Jordan; approvals by Jordan and Morgan; verification by Morgan; closed by Morgan. At least one approval, verification or closure was by the author of the plan it covers.',
    )
    expect(dutiesShort(d)).toBe('Duties not separated.')
  })
})

describe('controls that acted (D-52): safeguards with a durable trace in the log, in event order', () => {
  it('pins the scripted run: the merge, the failed attempt, the lapsed approval and the late closure', () => {
    const controls = controlsThatActed(stateAfterStep(8))
    expect(controls).toEqual([
      { control: 'duplicate-correlation', seq: 1, actorId: 'avery', keepId: 'F01', mergedId: 'F02', decision: 'confirmed' },
      { control: 'failed-verification', seq: 7, actorId: 'morgan', caseId: 'C-001', attempt: 1, version: 1 },
      { control: 'version-bound-approval', seq: 8, actorId: 'jordan', caseId: 'C-001', lapsedVersion: 1, approverId: 'morgan', newVersion: 2 },
      { control: 'closed-late', seq: 12, actorId: 'morgan', caseId: 'C-001', minutes: 305 },
    ])
    expect(controls.map(controlText)).toEqual([
      { title: 'Duplicate correlation', text: 'Avery confirmed F02 as a duplicate of F01; both records kept.' },
      { title: 'Failed verification', text: 'Attempt 1 on plan v1 of C-001 failed; the case stayed open.' },
      { title: 'Version-bound approval', text: "Morgan's approval of plan v1 on C-001 lapsed when Jordan submitted plan v2." },
      { title: 'Closed late', text: 'C-001 closed 5 h 05 min after its target.' },
    ])
  })

  it('grows as the tour runs: nothing on the seed, the merge after step 2, the failure after step 6, the lapse after step 7', () => {
    expect(controlsThatActed(createSeed())).toEqual([])
    expect(controlsThatActed(stateAfterStep(2)).map((c) => c.control)).toEqual(['duplicate-correlation'])
    expect(controlsThatActed(stateAfterStep(5)).map((c) => c.control)).toEqual(['duplicate-correlation'])
    expect(controlsThatActed(stateAfterStep(6)).map((c) => c.control)).toEqual(['duplicate-correlation', 'failed-verification'])
    expect(controlsThatActed(stateAfterStep(7)).map((c) => c.control)).toEqual(['duplicate-correlation', 'failed-verification', 'version-bound-approval'])
  })

  it('records a rejected duplicate and a provisional opening, and leaves out a closure on time', () => {
    const rejected = ok(createSeed(), cmd('REJECT_DUPLICATE', 'avery', null, { keepId: 'F01', mergedId: 'F02' }))
    expect(controlsThatActed(rejected)).toEqual([
      { control: 'duplicate-correlation', seq: 1, actorId: 'avery', keepId: 'F01', mergedId: 'F02', decision: 'rejected' },
    ])
    expect(controlText(controlsThatActed(rejected)[0]!)).toEqual({
      title: 'Duplicate correlation',
      text: 'Avery rejected the duplicate suggestion for F01 and F02; both stay actionable.',
    })

    const provisional = ok(createSeed(), cmd('OPEN_CASE', 'avery', null, { findingId: 'F06' }))
    expect(controlsThatActed(provisional)).toEqual([
      { control: 'provisional-floor', seq: 1, actorId: 'avery', caseId: 'C-001', priority: 'P2', missingContext: ['severity', 'exploitation', 'exposure'] },
    ])
    expect(controlText(controlsThatActed(provisional)[0]!)).toEqual({
      title: 'Provisional floor',
      text: 'C-001 opened at P2 provisional with severity, exploitation, exposure missing.',
    })

    expect(controlsThatActed(closed()).map((c) => c.control)).toEqual(['duplicate-correlation', 'failed-verification', 'version-bound-approval'])
  })

  it('counts a lapse only when an approval was in force: a revision after a rejection is not one, a revision of an approved plan is', () => {
    const afterRejection = run(submitted(), [
      cmd('REJECT_PLAN', 'morgan', 'C-001', { reason: 'Name the route.' }),
      cmd('SUBMIT_PLAN', 'jordan', 'C-001', { action: 'Second try.', expectedEvidence: 'Evidence.' }),
    ])
    expect(controlsThatActed(afterRejection).map((c) => c.control)).toEqual(['duplicate-correlation'])

    const revisedWhileApproved = ok(stateAfterStep(5), cmd('SUBMIT_PLAN', 'jordan', 'C-001', { action: 'Another plan.', expectedEvidence: 'Evidence.' }))
    const lapse = controlsThatActed(revisedWhileApproved).at(-1)!
    expect(lapse).toMatchObject({ control: 'version-bound-approval', lapsedVersion: 1, approverId: 'morgan', newVersion: 2 })
  })
})
