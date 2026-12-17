/**
 * The two lines under a case's business question (D-49): what the recorded verification attempts answer so far, and
 * what the case status waits for next. Pure functions over the replayed case, so a deep link to an earlier step never
 * names a later plan or result. Nothing here dispatches a command.
 */
import { formatScenarioTime } from '../domain/clock'
import type { RemediationCase } from '../domain/types'

export interface CaseAnswer {
  answer: string
  next: string
}

function answerSoFar(c: RemediationCase): string {
  const last = c.attempts[c.attempts.length - 1]
  if (!last) return 'Not tested yet. No verification has run.'
  if (last.result === 'failed') return `Not yet. Attempt ${last.attempt} failed: ${last.observed}`
  if (c.closedAt !== null) return `Yes. Attempt ${last.attempt} passed at ${formatScenarioTime(last.at)} and the case closed at ${formatScenarioTime(c.closedAt)}.`
  return `Yes, pending closure. Attempt ${last.attempt} passed at ${formatScenarioTime(last.at)}.`
}

function whatNext(c: RemediationCase): string {
  const v = c.plan?.version ?? 0
  switch (c.status) {
    case 'needs-review':
      return 'A coordinator assigns an owner; the response target starts then.'
    case 'assigned':
      // A plan on an assigned case exists only after REJECT_PLAN sends the case back (workflow.ts).
      return c.plan ? `The owner revises plan v${v} after the reviewer's rejection.` : 'The owner proposes a plan with the evidence that will show it worked.'
    case 'approval-pending':
      return c.plan ? `A reviewer who did not write it approves plan v${v}: ${c.plan.action}` : 'A reviewer who did not write it approves the plan.'
    case 'approved':
      return `The owner records the fix for plan v${v}.`
    case 'verification-pending':
      return `Verification runs against plan v${v}'s expected evidence.`
    case 'verification-failed':
      return `The owner revises plan v${v} to cover what the failed check found.`
    case 'verified-closed':
      return 'Nothing. The case is closed on a passed check.'
  }
}

export function caseAnswer(c: RemediationCase): CaseAnswer {
  return { answer: answerSoFar(c), next: whatNext(c) }
}
