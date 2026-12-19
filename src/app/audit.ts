/** Wording for the policy audit and the duplicate explainer (D-55). Reads rows; computes nothing new. */
import type { DuplicateRow, PolicyAuditRow } from '../domain/audit'
import { formatScenarioTime } from '../domain/clock'
import { RULES } from '../domain/priority'
import { personaById, personaName } from '../domain/seed'
import type { RuleId } from '../domain/types'
import { formatCount, formatNumber } from './format'
import { ROLE_LABELS } from './text'

function ruleCondition(id: RuleId): string {
  return RULES.find((r) => r.id === id)!.condition
}

function listOf(ids: readonly string[]): string {
  if (ids.length <= 1) return ids.join('')
  return `${ids.slice(0, -1).join(', ')} and ${ids[ids.length - 1]}`
}

/** "6 actionable findings decided by 5 of 6 rules; R1 not triggered in this scenario." */
export function auditHeadline(rows: readonly PolicyAuditRow[], notTriggered: readonly RuleId[]): string {
  const used = RULES.length - notTriggered.length
  const tail = notTriggered.length === 0 ? 'every rule triggered' : `${listOf(notTriggered)} not triggered in this scenario`
  return `${formatCount(rows.length, 'actionable finding')} decided by ${formatNumber(used)} of ${formatCount(RULES.length, 'rule')}; ${tail}.`
}

/** "Not triggered in this scenario: R1 (exploitation confirmed on an elevated asset, P1)." */
export function notTriggeredText(notTriggered: readonly RuleId[]): string {
  if (notTriggered.length === 0) return 'Every rule decided at least one finding in this scenario.'
  const parts = notTriggered.map((id) => `${id} (${ruleCondition(id)}, ${RULES.find((r) => r.id === id)!.priority})`)
  return `Not triggered in this scenario: ${listOf(parts)}.`
}

/** "6 observations, 5 actionable findings: 1 pair confirmed." */
export function duplicateHeadline(observations: number, actionable: number, rows: readonly DuplicateRow[]): string {
  const lead = `${formatCount(observations, 'observation')}, ${formatCount(actionable, 'actionable finding')}`
  if (rows.length === 0) return `${lead}: no pair suggested.`
  const by = (d: DuplicateRow['decision']) => rows.filter((r) => r.decision === d).length
  const parts: string[] = []
  if (by('confirmed')) parts.push(`${formatCount(by('confirmed'), 'pair')} confirmed`)
  if (by('rejected')) parts.push(`${formatCount(by('rejected'), 'pair')} rejected`)
  if (by('undecided')) parts.push(`${formatCount(by('undecided'), 'pair')} awaiting a decision`)
  return `${lead}: ${parts.join(', ')}.`
}

/** The decision cell: who, when and which log entry, from the event; or the wait. */
export function duplicateDecisionText(row: DuplicateRow): string {
  if (row.decision === 'undecided') return "Awaiting the coordinator's decision."
  const persona = row.decidedBy ? personaById(row.decidedBy) : undefined
  const who = persona ? `${personaName(persona.id)} (${ROLE_LABELS[persona.role]})` : 'an unknown actor'
  const when = row.decidedAt ? ` at ${formatScenarioTime(row.decidedAt)}` : ''
  const entry = row.seq !== null ? `, log entry ${formatNumber(row.seq)}` : ''
  return row.decision === 'confirmed'
    ? `Confirmed by ${who}${when}${entry}. ${row.mergedId} is merged into ${row.keepId}; both records stay visible.`
    : `Rejected by ${who}${when}${entry}. Both stay actionable.`
}
