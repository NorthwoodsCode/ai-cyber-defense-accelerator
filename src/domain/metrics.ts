/** Metrics and screen selectors. Spec §7.6, §4.2, plan D-09, D-18. Every number on screen comes from here or value.ts. */
import { diffMinutes, isOverdue } from './clock'
import { actionableFindings } from './dedupe'
import { decide, PRIORITY_ORDER } from './priority'
import { assetById, findingById } from './seed'
import type { AppState, Asset, DomainEvent, Finding, Priority, PriorityDecision, RemediationCase } from './types'

export const sourceObservations = (state: AppState): number => state.findings.length

export const actionableCount = (state: AppState): number => actionableFindings(state.findings).length

/** Actionable findings without a verified-closed case. */
export function openWork(state: AppState): number {
  const closed = new Set(state.cases.filter((c) => c.status === 'verified-closed').map((c) => c.findingId))
  return actionableFindings(state.findings).filter((f) => !closed.has(f.id)).length
}

export const awaitingApproval = (state: AppState): number =>
  state.cases.filter((c) => c.status === 'approval-pending').length

export const verifiedFixes = (state: AppState): number =>
  state.cases.filter((c) => c.status === 'verified-closed').length

export const verificationFailures = (state: AppState): number =>
  state.cases.reduce((n, c) => n + c.attempts.filter((a) => a.result === 'failed').length, 0)

export const overdueCases = (state: AppState): RemediationCase[] => state.cases.filter((c) => isOverdue(c, state.clock))

export const overdueCount = (state: AppState): number => overdueCases(state).length

export interface Kpis {
  actionable: number
  awaitingApproval: number
  verifiedFixes: number
  overdue: number
}

/** The four overview cards. */
export function kpis(state: AppState): Kpis {
  return {
    actionable: actionableCount(state),
    awaitingApproval: awaitingApproval(state),
    verifiedFixes: verifiedFixes(state),
    overdue: overdueCount(state),
  }
}

export interface PipelineCounts {
  observed: number
  actionable: number
  owned: number
  approved: number
  verified: number
}

/** observed → actionable → owned → approved → verified. */
/** Distinct simulated source tools among the findings. */
export function sourceCount(state: Pick<AppState, 'findings'>): number {
  return new Set(state.findings.map((f) => f.source)).size
}

export function pipelineCounts(state: AppState): PipelineCounts {
  return {
    observed: sourceObservations(state),
    actionable: actionableCount(state),
    owned: state.cases.filter((c) => c.ownerId !== null).length,
    approved: state.cases.filter((c) => c.approval !== null).length,
    verified: verifiedFixes(state),
  }
}

export function caseForFinding(state: AppState, findingId: string): RemediationCase | null {
  return state.cases.find((c) => c.findingId === findingId) ?? null
}

/** The case snapshot when a case exists, otherwise the live policy result. D01 asserts the two agree. */
export function decisionFor(state: AppState, finding: Finding): PriorityDecision {
  const c = caseForFinding(state, finding.id)
  if (c) return c.decision
  const asset = assetById(state, finding.assetId)
  if (!asset) throw new Error(`Finding ${finding.id} references unknown asset ${finding.assetId}`)
  return decide(finding, asset)
}

export function priorityDistribution(state: AppState): Record<Priority, number> {
  const counts: Record<Priority, number> = { P1: 0, P2: 0, P3: 0, P4: 0 }
  for (const f of actionableFindings(state.findings)) counts[decisionFor(state, f).priority] += 1
  return counts
}

export interface QueueEntry {
  finding: Finding
  asset: Asset
  decision: PriorityDecision
  case: RemediationCase | null
}

/** Actionable findings by priority, then finding ID (D-09). */
export function priorityQueue(state: AppState): QueueEntry[] {
  return actionableFindings(state.findings)
    .map((finding) => {
      const asset = assetById(state, finding.assetId)
      if (!asset) throw new Error(`Finding ${finding.id} references unknown asset ${finding.assetId}`)
      return { finding, asset, decision: decisionFor(state, finding), case: caseForFinding(state, finding.id) }
    })
    .sort(
      (a, b) =>
        PRIORITY_ORDER.indexOf(a.decision.priority) - PRIORITY_ORDER.indexOf(b.decision.priority) ||
        a.finding.id.localeCompare(b.finding.id),
    )
}

/** Minutes from the OPEN_CASE event to `closedAt`; null until the case is closed. */
export function timeToClosure(c: RemediationCase, events: readonly DomainEvent[]): number | null {
  if (c.closedAt === null) return null
  const opened = events.find((e) => e.type === 'OPEN_CASE' && e.caseId === c.id)
  return opened ? diffMinutes(c.closedAt, opened.at) : null
}

/** Minutes between `dueAt` and `closedAt`; negative when closed early, never clipped. Null until closed. */
export function closedAfterDue(c: RemediationCase): number | null {
  if (c.closedAt === null || c.dueAt === null) return null
  return diffMinutes(c.closedAt, c.dueAt)
}

export interface ClosureOutcomes {
  /** Verified-closed cases with both a target and a closing time. */
  eligible: number
  /** Closed after the target. */
  late: number
  /** Closed on or before the target. */
  onTime: number
  /** Verified-closed without a target or a closing time, so lateness has no meaning. */
  excluded: number
}

/** Closed late, shown as `late of eligible` (D-48). On time means on or before the target. */
export function closureOutcomes(state: AppState): ClosureOutcomes {
  const out: ClosureOutcomes = { eligible: 0, late: 0, onTime: 0, excluded: 0 }
  for (const c of state.cases) {
    if (c.status !== 'verified-closed') continue
    const late = closedAfterDue(c)
    if (late === null) {
      out.excluded += 1
      continue
    }
    out.eligible += 1
    if (late > 0) out.late += 1
    else out.onTime += 1
  }
  return out
}

export interface CaseInterval {
  /** The event the label belongs to. */
  seq: number
  /** Minutes since `previous`, or since the finding was observed when `previous` is null. */
  minutes: number
  previous: DomainEvent | null
}

/**
 * How long each of a case's events waited on the one before it (D-50). The first row counts from the finding's
 * observation. A row that would read negative is left out; nothing is averaged.
 */
export function caseIntervals(state: AppState, caseId: string): CaseInterval[] {
  const c = state.cases.find((x) => x.id === caseId)
  const observedAt = c ? findingById(state, c.findingId)?.observedAt : undefined
  const events = caseEvents(state, caseId)
  const out: CaseInterval[] = []
  events.forEach((e, i) => {
    const previous = events[i - 1] ?? null
    const from = previous ? previous.at : observedAt
    if (from === undefined) return
    const minutes = diffMinutes(e.at, from)
    if (minutes < 0) return
    out.push({ seq: e.seq, minutes, previous })
  })
  return out
}

export function recentActivity(state: AppState, limit: number): DomainEvent[] {
  return state.events.slice(-limit).reverse()
}

export function caseEvents(state: AppState, caseId: string): DomainEvent[] {
  return state.events.filter((e) => e.caseId === caseId)
}
