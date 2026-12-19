/** Priority policy v2. Spec §7.1. Deterministic, inspectable, not CVSS, not SSVC, not a model. */
import type { Asset, Finding, Priority, PriorityDecision, RuleId } from './types'

/** Fictional response targets in days. `dueAt` is set once, at assignment. */
export const RESPONSE_TARGET_DAYS: Record<Priority, number> = { P1: 1, P2: 7, P3: 30, P4: 90 }

export const PRIORITY_ORDER: readonly Priority[] = ['P1', 'P2', 'P3', 'P4']

export interface Rule {
  id: RuleId
  /** The §7.1 condition in plain words. */
  condition: string
  priority: Priority
}

/** The §7.1 table, in order, for the policy audit (D-55). `decide` is the implementation; this is its description. */
export const RULES: readonly Rule[] = [
  { id: 'R1', condition: 'exploitation confirmed on an elevated asset', priority: 'P1' },
  { id: 'R2', condition: 'critical severity on an elevated asset', priority: 'P1' },
  { id: 'R3', condition: 'exploitation confirmed, or critical severity, or high severity on an elevated asset', priority: 'P2' },
  { id: 'R4', condition: 'high or medium severity', priority: 'P3' },
  { id: 'R5', condition: 'low severity', priority: 'P4' },
  { id: 'R6', condition: 'severity unknown', priority: 'P2' },
]

/** Unknown context is evaluated as the worse case. */
export function isElevated(asset: Pick<Asset, 'exposure' | 'criticality'>): boolean {
  const exposed = asset.exposure === 'external' || asset.exposure === 'unknown'
  const critical = asset.criticality === 'high' || asset.criticality === 'unknown'
  return exposed || critical
}

function missingContext(finding: Finding, asset: Asset): string[] {
  const missing: string[] = []
  if (finding.severity === 'unknown') missing.push('severity')
  if (finding.exploitation === 'unknown') missing.push('exploitation')
  if (asset.exposure === 'unknown') missing.push('exposure')
  if (asset.criticality === 'unknown') missing.push('criticality')
  return missing
}

function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

/** First matching rule wins, then the provisional flag, then the P3 floor. */
export function decide(finding: Finding, asset: Asset): PriorityDecision {
  const elevated = isElevated(asset)
  const confirmed = finding.exploitation === 'confirmed'
  const sev = finding.severity

  let ruleId: RuleId
  let priority: Priority
  let why: string
  if (confirmed && elevated) {
    ruleId = 'R1'
    priority = 'P1'
    why = 'Exploitation is confirmed on an elevated asset.'
  } else if (sev === 'critical' && elevated) {
    ruleId = 'R2'
    priority = 'P1'
    why = 'Critical severity on an elevated asset.'
  } else if (confirmed || sev === 'critical' || (sev === 'high' && elevated)) {
    ruleId = 'R3'
    priority = 'P2'
    why = confirmed
      ? 'Exploitation is confirmed.'
      : sev === 'critical'
        ? 'Critical severity on an asset that is not elevated.'
        : 'High severity on an elevated asset.'
  } else if (sev === 'high' || sev === 'medium') {
    ruleId = 'R4'
    priority = 'P3'
    why = sev === 'high' ? 'High severity on an asset that is not elevated.' : 'Medium severity.'
  } else if (sev === 'low') {
    ruleId = 'R5'
    priority = 'P4'
    why = 'Low severity.'
  } else {
    ruleId = 'R6'
    priority = 'P2'
    why = 'Severity is unknown, so the policy holds P2 until it is known.'
  }

  const reasons = [
    `${ruleId}: ${why}`,
    `The asset is ${elevated ? 'elevated' : 'not elevated'}: exposure ${asset.exposure}, criticality ${asset.criticality}.`,
  ]

  const missing = missingContext(finding, asset)
  const provisional = missing.length > 0
  if (provisional) {
    reasons.push(`${capitalize(missing.join(', '))} ${missing.length === 1 ? 'is' : 'are'} unknown, so this decision is provisional.`)
    if (priority === 'P4') {
      priority = 'P3'
      reasons.push('Provisional decisions are never below P3.')
    }
  }

  return { priority, ruleId, provisional, reasons, missingContext: missing, policyVersion: 'v2' }
}

/** One sentence on what would change the decision. Spec §7.1, shown on the case screen. */
export function whatWouldChange(finding: Finding, asset: Asset, decision: PriorityDecision): string {
  if (decision.provisional) {
    return `Supplying the missing ${decision.missingContext.join(', ')} would make this decision final and could move it either way.`
  }
  switch (decision.ruleId) {
    case 'R1':
      return 'Only disproving the confirmed exploitation would lower this below P1.'
    case 'R2':
      return 'A lower source severity, or an asset that is internal and not high-criticality, would make this P2.'
    case 'R3':
      return isElevated(asset)
        ? 'Confirmed exploitation on this elevated asset would raise this to P1; a lower severity would make it P3.'
        : 'Marking the asset external or high-criticality would raise this to P1; a lower severity would make it P3.'
    case 'R4':
      return finding.severity === 'high'
        ? 'Marking the asset external or high-criticality would raise this to P2; low severity would make it P4.'
        : 'Confirmed exploitation or critical severity would raise this to P2; low severity would make it P4.'
    case 'R5':
      return 'Any higher severity or confirmed exploitation would raise this above P4.'
    case 'R6':
      return 'A known severity would replace this placeholder with the matching rule.'
  }
}
