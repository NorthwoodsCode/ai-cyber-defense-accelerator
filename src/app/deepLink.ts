import { TOUR_STEP_COUNT } from '../domain/tour'

/**
 * Reads `?tour=N` from the hash, e.g. `#/?tour=6` or `#/cases/C-001?tour=3`. A valid integer 1–11 wins over a
 * saved session and discards it (D-07); anything else is ignored.
 */
export function parseTourParam(hash: string): number | null {
  const q = hash.indexOf('?')
  if (q < 0) return null
  const raw = new URLSearchParams(hash.slice(q + 1)).get('tour')
  if (raw === null || !/^\d{1,2}$/.test(raw)) return null
  const n = Number(raw)
  return n >= 1 && n <= TOUR_STEP_COUNT ? n : null
}
