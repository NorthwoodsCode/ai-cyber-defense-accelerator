import { describe, expect, it } from 'vitest'
import { caseAnswer } from '../src/app/caseQuestion'
import { PLAN_V1, PLAN_V2, stateAfterStep } from '../src/domain/tour'
import { createSeed, findingById } from '../src/domain/seed'
import { cmd, ok, run, theCase } from './helpers'

describe('the question each case answers (D-49): two lines derived from the replayed state, never from copy', () => {
  it('the case shows its finding question', () => {
    const s = stateAfterStep(3)
    expect(findingById(s, theCase(s).findingId)!.question).toBe("Can one dealer's user read or change another dealer's quotes through the quote API?")
  })

  it('answer so far follows the verification attempts', () => {
    expect(caseAnswer(theCase(stateAfterStep(3))).answer).toBe('Not tested yet. No verification has run.')
    expect(caseAnswer(theCase(stateAfterStep(6))).answer).toBe('Not yet. Attempt 1 failed: 11 of 12 passed. One legacy route is not covered by the change.')
    expect(caseAnswer(theCase(stateAfterStep(8))).answer).toBe('Yes. Attempt 2 passed at Day 2 · 14:30 and the case closed at Day 2 · 14:35.')
    // Passed but not yet closed: explore-mode commands are stamped clock + 30 min (spec §7.4), so after step 7 (Day 2 · 11:15) the check lands at 12:15.
    const pending = run(stateAfterStep(7), [cmd('RECORD_REMEDIATION', 'jordan', 'C-001'), cmd('RECORD_VERIFICATION', 'morgan', 'C-001')])
    expect(theCase(pending).status).toBe('verification-pending')
    expect(caseAnswer(theCase(pending)).answer).toBe('Yes, pending closure. Attempt 2 passed at Day 2 · 12:15.')
  })

  it('next follows the case status and names the plan version it waits on', () => {
    const s3 = stateAfterStep(3)
    expect(caseAnswer(theCase(s3)).next).toBe('The owner proposes a plan with the evidence that will show it worked.')
    expect(caseAnswer(theCase(stateAfterStep(4))).next).toBe(`A reviewer who did not write it approves plan v1: ${PLAN_V1.action}`)
    expect(caseAnswer(theCase(stateAfterStep(5))).next).toBe('The owner records the fix for plan v1.')
    expect(caseAnswer(theCase(stateAfterStep(6))).next).toBe('The owner revises plan v1 to cover what the failed check found.')
    expect(caseAnswer(theCase(stateAfterStep(7))).next).toBe('The owner records the fix for plan v2.')
    expect(caseAnswer(theCase(stateAfterStep(8))).next).toBe('Nothing. The case is closed on a passed check.')
    const unassigned = ok(createSeed(), cmd('OPEN_CASE', 'avery', null, { findingId: 'F03' }))
    expect(caseAnswer(theCase(unassigned)).next).toBe('A coordinator assigns an owner; the response target starts then.')
    const pending = ok(stateAfterStep(5), cmd('RECORD_REMEDIATION', 'jordan', 'C-001'))
    expect(caseAnswer(theCase(pending)).next).toBe("Verification runs against plan v1's expected evidence.")
    const rejected = ok(stateAfterStep(4), cmd('REJECT_PLAN', 'morgan', 'C-001', { reason: 'Name the route.' }))
    expect(caseAnswer(theCase(rejected)).next).toBe("The owner revises plan v1 after the reviewer's rejection.")
  })

  it('a deep link to step 6 never shows the second plan: its text appears only once plan v2 is in the state', () => {
    const six = caseAnswer(theCase(stateAfterStep(6)))
    expect(JSON.stringify(six)).not.toContain('quote-export')
    const submitted = ok(stateAfterStep(6), cmd('SUBMIT_PLAN', 'jordan', 'C-001', { action: PLAN_V2.action, expectedEvidence: PLAN_V2.expectedEvidence }))
    expect(caseAnswer(theCase(submitted)).next).toBe(`A reviewer who did not write it approves plan v2: ${PLAN_V2.action}`)
  })
})
