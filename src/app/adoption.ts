/** The one sentence under the capacity result (D-51): both thresholds with the exact share in brackets. Pure. */
import type { AdoptionThreshold, AdoptionToCover } from '../domain/value'
import { formatPercent } from './format'

const at = (t: AdoptionThreshold): string => `${formatPercent(t.step ?? 0, 0)} (exact ${formatPercent(t.exact ?? 0, 1)})`

export function adoptionSentence(a: AdoptionToCover): string {
  if (a.net.exact === null) return 'No adoption level adds capacity with these volumes and timings, so none covers the costs.'
  if (a.net.step === null) return 'No adoption level under 100% covers the recurring cost with these volumes and timings.'
  const net = a.net.step === 0 ? 'the recurring cost is covered at any adoption' : `the recurring cost is covered from ${at(a.net)}`
  const firstYear =
    a.firstYear.step === null
      ? 'no adoption level under 100% pays back the setup in the first year'
      : a.firstYear.step === 0
        ? 'the first year, setup included, at any adoption'
        : `the first year, setup included, from ${at(a.firstYear)}`
  return `If every enabled work type ran at the same adoption: ${net}; ${firstYear}.`
}
