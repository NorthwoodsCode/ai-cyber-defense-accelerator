/**
 * Pilot measurement (D-53). What a pilot has to show, read off the §11 formulas along each slider with every other
 * input held as set, and which assumption moves the first year most. Pure; nothing is clipped, forecast or averaged.
 */
import { computeValue, INPUT_RANGES, type Range, type ValueInputs, type WorkRow, type WorkTypeId } from './value'

/** Float noise allowance, as in `adoptionToCover`. */
const EPS = 1e-6

/**
 * Where, on one slider, the first year (setup included) is zero or better with every other input held as set. The
 * first year is linear in each single input, so the covered values are one run that touches an end of the slider:
 * from `value` up to the maximum (`at-least`), from the minimum up to `value` (`at-most`), the whole range or none.
 */
export type Bound = { kind: 'at-least'; value: number } | { kind: 'at-most'; value: number } | { kind: 'any' } | { kind: 'none' }

export interface RowThresholds {
  id: WorkTypeId
  label: string
  /** Assisted minutes per event; more assisted time loses capacity, so this is `at-most` whenever it is a value. */
  assisted: Bound
  /** Events a month; `at-least` when the assisted process is faster, `at-most` when it is slower. */
  volume: Bound
}

export interface PilotThresholds {
  /** Enabled rows only, in model order. */
  rows: RowThresholds[]
  /** The loaded rate; `at-least` when the hours gained outweigh the maintenance hours. */
  loadedRate: Bound
}

function grid(range: Range): number[] {
  const n = Math.round((range.max - range.min) / range.step)
  const out: number[] = []
  for (let i = 0; i <= n; i++) out.push(Number((range.min + i * range.step).toFixed(6)))
  return out
}

/** The run of grid values where the figure is zero or better, read off against the slider's ends. */
function boundOf(range: Range, figure: (v: number) => number): Bound {
  const points = grid(range)
  const covered = points.map((v) => figure(v) >= -EPS)
  const first = covered.indexOf(true)
  if (first === -1) return { kind: 'none' }
  const last = covered.lastIndexOf(true)
  if (first === 0 && last === points.length - 1) return { kind: 'any' }
  if (last === points.length - 1) return { kind: 'at-least', value: points[first]! }
  if (first === 0) return { kind: 'at-most', value: points[last]! }
  // Unreachable for a linear figure; if float noise ever split the run, follow the slope.
  return figure(points[points.length - 1]!) >= figure(points[0]!) ? { kind: 'at-least', value: points[first]! } : { kind: 'at-most', value: points[last]! }
}

const withRow = (inputs: ValueInputs, id: WorkTypeId, patch: Partial<WorkRow>): ValueInputs => ({
  ...inputs,
  rows: inputs.rows.map((r) => (r.id === id ? { ...r, ...patch } : r)),
})

const firstYear = (inputs: ValueInputs): number => computeValue(inputs).firstYear

/** Each bound is read off the slider grid against `computeValue`, so it can never disagree with the result shown. */
export function pilotThresholds(inputs: ValueInputs): PilotThresholds {
  return {
    rows: inputs.rows
      .filter((r) => r.enabled)
      .map((r) => ({
        id: r.id,
        label: r.label,
        assisted: boundOf(INPUT_RANGES.assistedMinutes, (v) => firstYear(withRow(inputs, r.id, { assistedMinutes: v }))),
        volume: boundOf(INPUT_RANGES.volumePerMonth, (v) => firstYear(withRow(inputs, r.id, { volumePerMonth: v }))),
      })),
    loadedRate: boundOf(INPUT_RANGES.loadedRate, (v) => firstYear({ ...inputs, loadedRate: v })),
  }
}

export type SharedField = 'loadedRate' | 'toolCost' | 'maintenanceHours' | 'setupCost'
export type RowField = 'volumePerMonth' | 'adoption' | 'manualMinutes' | 'assistedMinutes'
export type SwingField = SharedField | RowField

export interface Swing {
  field: SwingField
  /** The work type the input belongs to; null for a shared input. */
  rowId: WorkTypeId | null
  rowLabel: string | null
  current: number
  /** The values used after the move, clamped to the slider range. */
  lowInput: number
  highInput: number
  /** The first year with the input at `lowInput` and at `highInput`. */
  atLow: number
  atHigh: number
  /** The distance between the two, in dollars to the cent. */
  span: number
}

const SHARED: readonly SharedField[] = ['loadedRate', 'toolCost', 'maintenanceHours', 'setupCost']
const ROW_FIELDS: readonly RowField[] = ['volumePerMonth', 'adoption', 'manualMinutes', 'assistedMinutes']

const clamp = (v: number, range: Range): number => Number(Math.min(range.max, Math.max(range.min, v)).toFixed(6))

function swing(
  field: SwingField,
  rowId: WorkTypeId | null,
  rowLabel: string | null,
  current: number,
  range: Range,
  fraction: number,
  figure: (v: number) => number,
): Swing {
  const lowInput = clamp(current * (1 - fraction), range)
  const highInput = clamp(current * (1 + fraction), range)
  const atLow = figure(lowInput)
  const atHigh = figure(highInput)
  return { field, rowId, rowLabel, current, lowInput, highInput, atLow, atHigh, span: Math.round(Math.abs(atHigh - atLow) * 100) / 100 }
}

/**
 * Each shared input and each enabled row's inputs moved a quarter down and up from its current value, within its
 * slider range, the others held as set. Largest span first; a tie keeps the input order, shared inputs then rows.
 */
export function assumptionSwing(inputs: ValueInputs, fraction = 0.25): Swing[] {
  const out: Swing[] = []
  for (const field of SHARED) {
    out.push(swing(field, null, null, inputs[field], INPUT_RANGES[field], fraction, (v) => firstYear({ ...inputs, [field]: v })))
  }
  for (const r of inputs.rows) {
    if (!r.enabled) continue
    for (const field of ROW_FIELDS) {
      out.push(swing(field, r.id, r.label, r[field], INPUT_RANGES[field], fraction, (v) => firstYear(withRow(inputs, r.id, { [field]: v }))))
    }
  }
  // Array.prototype.sort is stable, so equal spans keep the order above.
  return out.sort((a, b) => b.span - a.span)
}
