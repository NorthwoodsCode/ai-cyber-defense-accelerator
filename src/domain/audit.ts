/**
 * Policy audit and duplicate correlation (D-55). Which rule decided each actionable finding, which rules nothing
 * triggered, and how the duplicate suggestions were decided. Read from the same selectors as the screens; nothing is
 * counted as a measure of the policy.
 */
import { duplicateKey, undecidedSuggestions } from './dedupe'
import { caseForFinding, decisionFor } from './metrics'
import { actionableFindings } from './dedupe'
import { RULES, whatWouldChange } from './priority'
import { assetById, findingById } from './seed'
import type { AppState, Asset, Finding, PersonaId, PriorityDecision, RuleId } from './types'

export { RULES }

export interface PolicyAuditRow {
  finding: Finding
  asset: Asset
  /** The case snapshot when a case exists, otherwise the live policy result (as `decisionFor`). */
  decision: PriorityDecision
  caseId: string | null
  whatWouldChange: string
}

/** One row per actionable finding, in id order. */
export function policyAudit(state: AppState): PolicyAuditRow[] {
  return actionableFindings(state.findings)
    .slice()
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((finding) => {
      const asset = assetById(state, finding.assetId)
      if (!asset) throw new Error(`Finding ${finding.id} references unknown asset ${finding.assetId}`)
      const decision = decisionFor(state, finding)
      return { finding, asset, decision, caseId: caseForFinding(state, finding.id)?.id ?? null, whatWouldChange: whatWouldChange(finding, asset, decision) }
    })
}

/** The rules, in spec order, that no actionable finding's decision uses. */
export function rulesNotTriggered(state: AppState): RuleId[] {
  const used = new Set(policyAudit(state).map((r) => r.decision.ruleId))
  return RULES.map((r) => r.id).filter((id) => !used.has(id))
}

export interface DuplicateRow {
  keepId: string
  mergedId: string
  /** asset | rule key | component key, the only fields compared. */
  key: string
  decision: 'confirmed' | 'rejected' | 'undecided'
  decidedBy: PersonaId | null
  decidedAt: string | null
  /** The deciding event's number in the log. */
  seq: number | null
}

/** Every suggested pair, decided or not, with the decision's actor, time and event when there is one. */
export function duplicateRows(state: AppState): DuplicateRow[] {
  const rows: DuplicateRow[] = []
  for (const d of state.duplicateDecisions) {
    const keep = findingById(state, d.keepId)
    const event = state.events.find(
      (e) => (e.type === 'CONFIRM_DUPLICATE' || e.type === 'REJECT_DUPLICATE') && e.payload.keepId === d.keepId && e.payload.mergedId === d.mergedId,
    )
    rows.push({
      keepId: d.keepId,
      mergedId: d.mergedId,
      key: keep ? duplicateKey(keep) : '',
      decision: d.decision,
      decidedBy: event?.actorId ?? null,
      decidedAt: event?.at ?? null,
      seq: event?.seq ?? null,
    })
  }
  for (const s of undecidedSuggestions(state)) {
    const keep = findingById(state, s.keepId)
    rows.push({ keepId: s.keepId, mergedId: s.mergedId, key: keep ? duplicateKey(keep) : '', decision: 'undecided', decidedBy: null, decidedAt: null, seq: null })
  }
  return rows.sort((a, b) => a.keepId.localeCompare(b.keepId) || a.mergedId.localeCompare(b.mergedId))
}
