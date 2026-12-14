/** Duplicate correlation. Spec §7.2: match on assetId + ruleKey + componentKey across sources, never on title or severity. */
import { compareTimes } from './clock'
import type { AppState, DuplicateSuggestion, Finding } from './types'

export function duplicateKey(f: Pick<Finding, 'assetId' | 'ruleKey' | 'componentKey'>): string {
  return `${f.assetId}|${f.ruleKey}|${f.componentKey}`
}

export function samePair(a: DuplicateSuggestion, b: DuplicateSuggestion): boolean {
  return (a.keepId === b.keepId && a.mergedId === b.mergedId) || (a.keepId === b.mergedId && a.mergedId === b.keepId)
}

/** Findings with `mergedInto = null`. */
export function actionableFindings(findings: readonly Finding[]): Finding[] {
  return findings.filter((f) => f.mergedInto === null)
}

/** Every matching pair among canonical findings. The earlier observation is the one to keep; ties go to the lower ID. */
export function suggestDuplicates(findings: readonly Finding[]): DuplicateSuggestion[] {
  const canonical = actionableFindings(findings)
  const out: DuplicateSuggestion[] = []
  for (let i = 0; i < canonical.length; i++) {
    for (let j = i + 1; j < canonical.length; j++) {
      const a = canonical[i]!
      const b = canonical[j]!
      if (a.source === b.source || duplicateKey(a) !== duplicateKey(b)) continue
      const order = compareTimes(a.observedAt, b.observedAt)
      const aFirst = order < 0 || (order === 0 && a.id < b.id)
      out.push(aFirst ? { keepId: a.id, mergedId: b.id } : { keepId: b.id, mergedId: a.id })
    }
  }
  return out.sort((x, y) => x.keepId.localeCompare(y.keepId) || x.mergedId.localeCompare(y.mergedId))
}

/** Suggestions no person has decided yet. */
export function undecidedSuggestions(state: Pick<AppState, 'findings' | 'duplicateDecisions'>): DuplicateSuggestion[] {
  return suggestDuplicates(state.findings).filter((s) => !state.duplicateDecisions.some((d) => samePair(d, s)))
}

export function suggestionFor(state: Pick<AppState, 'findings' | 'duplicateDecisions'>, findingId: string): DuplicateSuggestion | null {
  return undecidedSuggestions(state).find((s) => s.keepId === findingId || s.mergedId === findingId) ?? null
}
