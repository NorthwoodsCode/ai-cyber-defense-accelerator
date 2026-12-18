/** One line of plain language per event, for timelines. Pure. */
import { formatDuration } from '../domain/clock'
import type { CaseInterval } from '../domain/metrics'
import { personaName } from '../domain/seed'
import type { DomainEvent, PersonaId } from '../domain/types'
import { SIMULATED_LABEL } from '../domain/workflow'

export interface EventLine {
  text: string
  /** Extra label shown beside the line, e.g. the simulated-action note. */
  note: string | null
}

const str = (v: unknown): string => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '')

export function describeEvent(e: DomainEvent): EventLine {
  const who = personaName(e.actorId)
  const p = e.payload
  const version = str(p.planVersion ?? p.version)
  switch (e.type) {
    case 'CONFIRM_DUPLICATE':
      return { text: `${who} confirmed ${str(p.mergedId)} as a duplicate of ${str(p.keepId)}`, note: null }
    case 'REJECT_DUPLICATE':
      return { text: `${who} rejected the duplicate suggestion for ${str(p.keepId)} and ${str(p.mergedId)}`, note: null }
    case 'OPEN_CASE':
      return { text: `${who} opened ${e.caseId ?? 'a case'} for ${str(p.findingId)}`, note: null }
    case 'ASSIGN':
      return { text: `${who} assigned ${e.caseId ?? 'the case'} to ${personaName(str(p.ownerId) as PersonaId)}`, note: null }
    case 'SUBMIT_PLAN':
      return { text: `${who} submitted plan v${version}`, note: null }
    case 'APPROVE_PLAN':
      return { text: `${who} approved plan v${version}`, note: null }
    case 'REJECT_PLAN':
      return { text: `${who} rejected plan v${version}: ${str(p.reason)}`, note: null }
    case 'RECORD_REMEDIATION':
      return { text: `${who} recorded remediation for plan v${version}`, note: str(p.label) || SIMULATED_LABEL }
    case 'RECORD_VERIFICATION':
      return { text: `${who} recorded verification attempt ${str(p.attempt)}: ${str(p.result)}`, note: 'Result from fixture' }
    case 'CLOSE_CASE':
      return { text: `${who} closed ${e.caseId ?? 'the case'} as verified`, note: null }
    case 'ADVANCE_CLOCK':
      return { text: `${who} advanced the clock one day`, note: null }
    default:
      return { text: `${who}: ${String(e.type)}`, note: null }
  }
}

/** What the previous event is called in an interval label (D-50). */
function sinceWord(previous: DomainEvent | null): string {
  if (!previous) return 'the finding was observed'
  switch (previous.type) {
    case 'OPEN_CASE':
      return 'opening'
    case 'ASSIGN':
      return 'assignment'
    case 'SUBMIT_PLAN':
      return 'submission'
    case 'APPROVE_PLAN':
      return 'approval'
    case 'REJECT_PLAN':
      return 'the rejection'
    case 'RECORD_REMEDIATION':
      return 'the fix'
    case 'RECORD_VERIFICATION':
      return previous.payload.result === 'failed' ? 'the failure' : 'the pass'
    default:
      // Nothing follows a close, and clock advances carry no case; the wording stays sensible should that change.
      return 'the previous step'
  }
}

/** `1 h 30 min after the fix`, `40 min after the finding was observed`. Pure. */
export function intervalLabel(i: CaseInterval): string {
  return `${formatDuration(i.minutes)} after ${sinceWord(i.previous)}`
}
