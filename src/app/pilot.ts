/** Words for the pilot measurement panels (D-53). Pure. */
import type { Bound, Swing, SwingField } from '../domain/pilot'
import { formatMoney, formatNumber, formatPercent } from './format'

const rate = (v: number): string => `${formatMoney(v)}/hour`

export function rateText(b: Bound, now: number): string {
  switch (b.kind) {
    case 'none':
      return `No loaded rate in the slider range covers the costs (now ${rate(now)}).`
    case 'any':
      return `Any loaded rate in the slider range (now ${rate(now)}).`
    case 'at-least':
      return `Loaded rate at least ${rate(b.value)} (now ${rate(now)}).`
    case 'at-most':
      return `Loaded rate at most ${rate(b.value)}, since the maintenance hours outweigh the hours gained (now ${rate(now)}).`
  }
}

export function assistedText(b: Bound, now: number): string {
  switch (b.kind) {
    case 'none':
      return `no assisted time in the slider range covers the costs (now ${now} min)`
    case 'any':
      return `any assisted time in the slider range (now ${now} min)`
    case 'at-most':
      return `assisted minutes at or under ${b.value} (now ${now})`
    case 'at-least':
      return `assisted minutes at or above ${b.value} (now ${now})`
  }
}

export function volumeText(b: Bound, now: number): string {
  switch (b.kind) {
    case 'none':
      return `no volume in the slider range covers the costs (now ${formatNumber(now)} a month)`
    case 'any':
      return `covered at any volume (now ${formatNumber(now)} a month)`
    case 'at-least':
      return `at least ${formatNumber(b.value)} events a month (now ${formatNumber(now)})`
    case 'at-most':
      return `at most ${formatNumber(b.value)} events a month, since the assisted process is slower here (now ${formatNumber(now)})`
  }
}

const FIELD_LABELS: Record<SwingField, string> = {
  loadedRate: 'Loaded rate',
  toolCost: 'Tool cost a year',
  maintenanceHours: 'Maintenance hours a year',
  setupCost: 'Setup cost, once',
  volumePerMonth: 'events a month',
  adoption: 'adoption',
  manualMinutes: 'manual minutes per event',
  assistedMinutes: 'assisted minutes per event',
}

/** `Loaded rate`, `Finding triage and routing: manual minutes per event`. */
export function swingLabel(s: Swing): string {
  return s.rowLabel === null ? FIELD_LABELS[s.field] : `${s.rowLabel}: ${FIELD_LABELS[s.field]}`
}

/** The input's value in its own unit, with decimals only when the move produced them. */
export function formatInput(field: SwingField, v: number): string {
  switch (field) {
    case 'loadedRate':
      return rate(v)
    case 'toolCost':
    case 'setupCost':
      return formatMoney(v)
    case 'maintenanceHours':
      return `${formatNumber(v)} h`
    case 'volumePerMonth':
      return formatNumber(v)
    case 'adoption': {
      const pct = Math.round(v * 1000) / 10
      return formatPercent(v, Number.isInteger(pct) ? 0 : 1)
    }
    case 'manualMinutes':
    case 'assistedMinutes':
      return `${formatNumber(v)} min`
  }
}

/** `first year $7,210 at $45/hour to $17,350 at $75/hour`; an input at zero cannot move, and says so. */
export function swingText(s: Swing): string {
  if (s.lowInput === s.highInput) return `first year ${formatMoney(s.atLow)} either way (no move from ${formatInput(s.field, s.current)})`
  return `first year ${formatMoney(s.atLow)} at ${formatInput(s.field, s.lowInput)} to ${formatMoney(s.atHigh)} at ${formatInput(s.field, s.highInput)}`
}

/** True when the slider's range cut the quarter move short on either side. */
export function clamped(s: Swing): boolean {
  return Math.abs(s.lowInput - s.current * 0.75) > 1e-6 || Math.abs(s.highInput - s.current * 1.25) > 1e-6
}

/** The report's one sentence. */
export function largestSwingSentence(swings: readonly Swing[]): string {
  const top = swings[0]
  if (!top || top.span === 0) return 'No assumption moves the first year with these settings.'
  const label = swingLabel(top)
  const name = label.charAt(0).toLowerCase() + label.slice(1)
  const move = clamped(top) ? 'a quarter down or up, cut to the slider range' : 'a quarter down or up'
  return `Most sensitive assumption: ${name}; ${move} (${formatInput(top.field, top.lowInput)} to ${formatInput(top.field, top.highInput)}) gives a first year of ${formatMoney(top.atLow)} to ${formatMoney(top.atHigh)}.`
}
