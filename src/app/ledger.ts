/** Words for the decision and controls ledger (D-52). Pure. */
import { formatDuration, formatScenarioTime } from '../domain/clock'
import type { ControlEvidence, DecisionRow, Duties } from '../domain/ledger'
import { personaName } from '../domain/seed'
import type { PersonaId } from '../domain/types'

const names = (ids: readonly PersonaId[]): string => ids.map(personaName).join(' and ')

function lateWords(minutes: number | null): string {
  if (minutes === null) return ''
  return minutes > 0 ? `, ${formatDuration(minutes)} after the target` : ', on time'
}

/** `Assigned to Jordan, due Day 2 · 09:30`, `Recorded verification attempt 1 on plan v1: failed (result from fixture)`. */
export function decisionText(row: DecisionRow): string {
  const d = row.detail
  switch (d.kind) {
    case 'opened':
      return `Opened for ${d.findingId} at ${d.priority}${d.provisional ? ' provisional' : ''} under rule ${d.ruleId}`
    case 'assigned':
      return `Assigned to ${personaName(d.ownerId)}${d.dueAt ? `, due ${formatScenarioTime(d.dueAt)}` : ''}`
    case 'plan-submitted':
      return `Submitted plan v${d.version}`
    case 'plan-approved':
      return `Approved plan v${d.version}`
    case 'plan-rejected':
      return `Rejected plan v${d.version}: ${d.reason}`
    case 'remediation-recorded':
      return `Recorded the fix for plan v${d.version} (simulated)`
    case 'verification-recorded':
      return `Recorded verification attempt ${d.attempt} on plan v${d.version}: ${d.result} (result from fixture)`
    case 'closed':
      return `Closed as verified on plan v${d.version}${lateWords(d.lateMinutes)}`
  }
}

/** The same row as a token for the report's chain: `opened P1 (R2)`, `attempt 1 failed`, `closed 5 h 05 min late`. */
export function shortDecision(row: DecisionRow): string {
  const d = row.detail
  switch (d.kind) {
    case 'opened':
      return `opened ${d.priority}${d.provisional ? ' provisional' : ''} (${d.ruleId})`
    case 'assigned':
      return `assigned to ${personaName(d.ownerId)}`
    case 'plan-submitted':
      return `plan v${d.version}`
    case 'plan-approved':
      return `approved v${d.version}`
    case 'plan-rejected':
      return `rejected v${d.version}`
    case 'remediation-recorded':
      return `fix v${d.version}`
    case 'verification-recorded':
      return `attempt ${d.attempt} ${d.result}`
    case 'closed':
      if (d.lateMinutes === null) return 'closed'
      return d.lateMinutes > 0 ? `closed ${formatDuration(d.lateMinutes)} late` : 'closed on time'
  }
}

const SEPARATED = 'Every approval, verification and closure was by someone other than the author of the plan it covers.'
const NOT_SEPARATED = 'At least one approval, verification or closure was by the author of the plan it covers.'

/** The duties line under the case ledger. */
export function dutiesText(d: Duties): string {
  if (d.separated === null) return 'No approval, verification or closure yet.'
  const parts: string[] = []
  if (d.authors.length > 0) parts.push(`Plans by ${names(d.authors)}`)
  if (d.approvers.length > 0) parts.push(`approvals by ${names(d.approvers)}`)
  if (d.verifiers.length > 0) parts.push(`verification by ${names(d.verifiers)}`)
  if (d.closer) parts.push(`closed by ${personaName(d.closer)}`)
  const lead = parts.join('; ')
  return `${lead.charAt(0).toUpperCase()}${lead.slice(1)}. ${d.separated ? SEPARATED : NOT_SEPARATED}`
}

/** The duties as two words for the report's chain; empty before any approval, verification or closure. */
export function dutiesShort(d: Duties): string {
  if (d.separated === null) return ''
  return d.separated ? 'Duties separated.' : 'Duties not separated.'
}

export interface ControlLine {
  title: string
  text: string
}

export function controlText(c: ControlEvidence): ControlLine {
  const who = personaName(c.actorId)
  switch (c.control) {
    case 'duplicate-correlation':
      return {
        title: 'Duplicate correlation',
        text:
          c.decision === 'confirmed'
            ? `${who} confirmed ${c.mergedId} as a duplicate of ${c.keepId}; both records kept.`
            : `${who} rejected the duplicate suggestion for ${c.keepId} and ${c.mergedId}; both stay actionable.`,
      }
    case 'provisional-floor':
      return { title: 'Provisional floor', text: `${c.caseId} opened at ${c.priority} provisional with ${c.missingContext.join(', ')} missing.` }
    case 'failed-verification':
      return { title: 'Failed verification', text: `Attempt ${c.attempt} on plan v${c.version} of ${c.caseId} failed; the case stayed open.` }
    case 'version-bound-approval':
      return {
        title: 'Version-bound approval',
        text: `${personaName(c.approverId)}'s approval of plan v${c.lapsedVersion} on ${c.caseId} lapsed when ${who} submitted plan v${c.newVersion}.`,
      }
    case 'closed-late':
      return { title: 'Closed late', text: `${c.caseId} closed ${formatDuration(c.minutes)} after its target.` }
  }
}
