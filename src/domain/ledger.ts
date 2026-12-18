/**
 * Decision and controls ledger (D-52). Who decided what, read from a case's events joined with the case snapshot, and
 * the safeguards that left a durable trace in the log. A guard that rejects a command appends no event, so nothing
 * here can show a blocked action. Nothing is counted or averaged.
 */
import { caseEvents, closedAfterDue } from './metrics'
import { caseById, personaById } from './seed'
import type { AppState, CommandType, DomainEvent, PersonaId, Priority, RemediationCase, Role, RuleId } from './types'

export type DecisionDetail =
  | { kind: 'opened'; findingId: string; priority: Priority; ruleId: RuleId; provisional: boolean }
  | { kind: 'assigned'; ownerId: PersonaId; dueAt: string | null }
  | { kind: 'plan-submitted'; version: number }
  | { kind: 'plan-approved'; version: number }
  | { kind: 'plan-rejected'; version: number; reason: string }
  | { kind: 'remediation-recorded'; version: number }
  | { kind: 'verification-recorded'; attempt: number; version: number; result: 'passed' | 'failed' }
  | { kind: 'closed'; version: number; lateMinutes: number | null }

export interface DecisionRow {
  seq: number
  at: string
  actorId: PersonaId
  role: Role
  type: CommandType
  detail: DecisionDetail
}

const num = (v: unknown): number => (typeof v === 'number' ? v : Number(v) || 0)
const str = (v: unknown): string => (typeof v === 'string' ? v : '')

function detailFor(e: DomainEvent, c: RemediationCase): DecisionDetail | null {
  const p = e.payload
  switch (e.type) {
    case 'OPEN_CASE':
      return { kind: 'opened', findingId: c.findingId, priority: c.decision.priority, ruleId: c.decision.ruleId, provisional: c.decision.provisional }
    case 'ASSIGN':
      // The due time is set once, at assignment, so the snapshot's value is the one this event produced.
      return { kind: 'assigned', ownerId: str(p.ownerId) as PersonaId, dueAt: c.dueAt }
    case 'SUBMIT_PLAN':
      return { kind: 'plan-submitted', version: num(p.version) }
    case 'APPROVE_PLAN':
      return { kind: 'plan-approved', version: num(p.planVersion) }
    case 'REJECT_PLAN':
      return { kind: 'plan-rejected', version: num(p.planVersion), reason: str(p.reason) }
    case 'RECORD_REMEDIATION':
      return { kind: 'remediation-recorded', version: num(p.planVersion) }
    case 'RECORD_VERIFICATION':
      return { kind: 'verification-recorded', attempt: num(p.attempt), version: num(p.planVersion), result: p.result === 'failed' ? 'failed' : 'passed' }
    case 'CLOSE_CASE':
      return { kind: 'closed', version: num(p.planVersion), lateMinutes: closedAfterDue(c) }
    default:
      return null
  }
}

/**
 * Events whose actor the scenario knows. `apply` rejects any other actor, so only a log built outside it can carry one;
 * the three selectors leave such events out alike, so the rows, the duties and the controls never disagree.
 */
const known = (events: readonly DomainEvent[]): DomainEvent[] => events.filter((e) => personaById(e.actorId) !== undefined)

/** One row per event of the case, in log order. */
export function decisionRows(state: AppState, caseId: string): DecisionRow[] {
  const c = caseById(state, caseId)
  if (!c) return []
  const rows: DecisionRow[] = []
  for (const e of known(caseEvents(state, caseId))) {
    const detail = detailFor(e, c)
    const role = personaById(e.actorId)?.role
    if (!detail || !role) continue
    rows.push({ seq: e.seq, at: e.at, actorId: e.actorId, role, type: e.type, detail })
  }
  return rows
}

export interface Duties {
  /** Distinct, in order of first appearance. */
  authors: PersonaId[]
  approvers: PersonaId[]
  verifiers: PersonaId[]
  closer: PersonaId | null
  /**
   * True when every approval, verification and closure was by someone other than the author of the plan version it
   * covers; null before any such decision. Read from the log as it stands, which the guards keep true.
   */
  separated: boolean | null
}

export function dutiesFor(state: AppState, caseId: string): Duties {
  const authorOf = new Map<number, PersonaId>()
  const d: Duties = { authors: [], approvers: [], verifiers: [], closer: null, separated: null }
  const add = (list: PersonaId[], id: PersonaId) => {
    if (!list.includes(id)) list.push(id)
  }
  let checks = 0
  let clean = 0
  const check = (version: number, actorId: PersonaId) => {
    checks += 1
    if (authorOf.get(version) !== actorId) clean += 1
  }
  for (const e of known(caseEvents(state, caseId))) {
    const p = e.payload
    switch (e.type) {
      case 'SUBMIT_PLAN':
        authorOf.set(num(p.version), e.actorId)
        add(d.authors, e.actorId)
        break
      case 'APPROVE_PLAN':
        add(d.approvers, e.actorId)
        check(num(p.planVersion), e.actorId)
        break
      case 'RECORD_VERIFICATION':
        add(d.verifiers, e.actorId)
        check(num(p.planVersion), e.actorId)
        break
      case 'CLOSE_CASE':
        d.closer = e.actorId
        check(num(p.planVersion), e.actorId)
        break
      default:
        break
    }
  }
  d.separated = checks === 0 ? null : clean === checks
  return d
}

export type ControlEvidence =
  | { control: 'duplicate-correlation'; seq: number; actorId: PersonaId; keepId: string; mergedId: string; decision: 'confirmed' | 'rejected' }
  | { control: 'provisional-floor'; seq: number; actorId: PersonaId; caseId: string; priority: Priority; missingContext: string[] }
  | { control: 'failed-verification'; seq: number; actorId: PersonaId; caseId: string; attempt: number; version: number }
  | { control: 'version-bound-approval'; seq: number; actorId: PersonaId; caseId: string; lapsedVersion: number; approverId: PersonaId; newVersion: number }
  | { control: 'closed-late'; seq: number; actorId: PersonaId; caseId: string; minutes: number }

/**
 * The safeguards that left a durable trace, one entry per trace, in event order: a duplicate decision either way, a
 * case opened on a provisional decision, an approval that lapsed when a later plan version was submitted, a failed
 * verification attempt, and a closure after the target.
 */
export function controlsThatActed(state: AppState): ControlEvidence[] {
  const out: ControlEvidence[] = []
  /** Per case, the approval in force while the log is walked. */
  const approved = new Map<string, { version: number; approverId: PersonaId }>()
  for (const e of known(state.events)) {
    const p = e.payload
    const c = e.caseId === null ? undefined : caseById(state, e.caseId)
    switch (e.type) {
      case 'CONFIRM_DUPLICATE':
      case 'REJECT_DUPLICATE':
        out.push({
          control: 'duplicate-correlation',
          seq: e.seq,
          actorId: e.actorId,
          keepId: str(p.keepId),
          mergedId: str(p.mergedId),
          decision: e.type === 'CONFIRM_DUPLICATE' ? 'confirmed' : 'rejected',
        })
        break
      case 'OPEN_CASE':
        if (c?.decision.provisional) {
          out.push({ control: 'provisional-floor', seq: e.seq, actorId: e.actorId, caseId: c.id, priority: c.decision.priority, missingContext: [...c.decision.missingContext] })
        }
        break
      case 'APPROVE_PLAN':
        if (c) approved.set(c.id, { version: num(p.planVersion), approverId: e.actorId })
        break
      case 'SUBMIT_PLAN': {
        const a = c ? approved.get(c.id) : undefined
        if (c && a) {
          out.push({ control: 'version-bound-approval', seq: e.seq, actorId: e.actorId, caseId: c.id, lapsedVersion: a.version, approverId: a.approverId, newVersion: num(p.version) })
          approved.delete(c.id)
        }
        break
      }
      case 'RECORD_VERIFICATION':
        if (c && p.result === 'failed') {
          out.push({ control: 'failed-verification', seq: e.seq, actorId: e.actorId, caseId: c.id, attempt: num(p.attempt), version: num(p.planVersion) })
        }
        break
      case 'CLOSE_CASE': {
        const late = c ? closedAfterDue(c) : null
        if (c && late !== null && late > 0) out.push({ control: 'closed-late', seq: e.seq, actorId: e.actorId, caseId: c.id, minutes: late })
        break
      }
      default:
        break
    }
  }
  return out
}
