/** Scenario clock. Spec §7.4. Times are UTC ISO strings; the calendar date is an anchor and is never displayed. */
import { RESPONSE_TARGET_DAYS } from './priority'
import type { Priority, RemediationCase } from './types'

/** Day 1 · 09:00. */
export const SEED_CLOCK = '2027-01-11T09:00:00Z'

const DAY_ONE_MS = Date.UTC(2027, 0, 11)
const MINUTE_MS = 60_000
const DAY_MS = 86_400_000

function toMs(iso: string): number {
  const ms = Date.parse(iso)
  if (Number.isNaN(ms)) throw new Error(`Invalid scenario time: ${iso}`)
  return ms
}

/** ISO string without milliseconds, e.g. 2027-01-11T09:30:00Z. */
function toIso(ms: number): string {
  if (!Number.isFinite(ms) || Math.abs(ms) > MAX_TIME_MS) throw new Error(`Scenario time out of range: ${ms}`)
  return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z')
}

const MAX_TIME_MS = 8.64e15
const SCENARIO_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/
const TIME_OF_DAY = /^([01]\d|2[0-3]):[0-5]\d$/

/** Canonical scenario time: `YYYY-MM-DDTHH:MM:SSZ` that parses and round-trips unchanged. Guards untrusted `at` values. */
export function isScenarioTime(value: unknown): value is string {
  if (typeof value !== 'string' || !SCENARIO_TIME.test(value)) return false
  const ms = Date.parse(value)
  return Number.isFinite(ms) && toIso(ms) === value
}

export function addMinutes(iso: string, minutes: number): string {
  return toIso(toMs(iso) + minutes * MINUTE_MS)
}

export function addDays(iso: string, days: number): string {
  return toIso(toMs(iso) + days * DAY_MS)
}

/** Whole minutes from `earlier` to `later`; negative when `later` comes first. */
export function diffMinutes(later: string, earlier: string): number {
  return Math.round((toMs(later) - toMs(earlier)) / MINUTE_MS)
}

export function isBefore(a: string, b: string): boolean {
  return toMs(a) < toMs(b)
}

/** Negative when `a` is the earlier instant, zero when equal. Compares instants, not strings. */
export function compareTimes(a: string, b: string): number {
  return Math.sign(toMs(a) - toMs(b))
}

/** `scenarioTime(2, '09:30')` → `2027-01-12T09:30:00Z`. Used by the tour script. */
export function scenarioTime(day: number, hhmm: string): string {
  if (!Number.isInteger(day)) throw new Error(`Invalid scenario day: ${day}`)
  if (!TIME_OF_DAY.test(hhmm)) throw new Error(`Invalid scenario time of day: ${hhmm}`)
  const [hh, mm] = hhmm.split(':').map(Number) as [number, number]
  return toIso(DAY_ONE_MS + (day - 1) * DAY_MS + hh * 60 * MINUTE_MS + mm * MINUTE_MS)
}

/** `Day N · HH:MM` from UTC. Never the viewer's timezone, never a calendar date. */
export function formatScenarioTime(iso: string): string {
  const ms = toMs(iso)
  const day = Math.floor((ms - DAY_ONE_MS) / DAY_MS) + 1
  const d = new Date(ms)
  const hh = String(d.getUTCHours()).padStart(2, '0')
  const mm = String(d.getUTCMinutes()).padStart(2, '0')
  return `Day ${day} · ${hh}:${mm}`
}

/** `29 h 15 min`, `5 h 05 min`, `45 min`. Negative durations carry a leading minus sign. */
export function formatDuration(minutes: number): string {
  if (!Number.isFinite(minutes)) throw new Error(`Invalid duration: ${minutes}`)
  const total = Math.abs(Math.round(minutes))
  const sign = minutes < 0 && total > 0 ? '−' : ''
  const h = Math.floor(total / 60)
  const m = total % 60
  return h > 0 ? `${sign}${h} h ${String(m).padStart(2, '0')} min` : `${sign}${m} min`
}

export function dueAtFor(priority: Priority, at: string): string {
  return addDays(at, RESPONSE_TARGET_DAYS[priority])
}

/** Overdue: not verified-closed and `dueAt` before the clock. */
export function isOverdue(c: Pick<RemediationCase, 'status' | 'dueAt'>, clock: string): boolean {
  return c.status !== 'verified-closed' && c.dueAt !== null && isBefore(c.dueAt, clock)
}
