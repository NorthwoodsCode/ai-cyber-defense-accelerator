/** Capacity model. Spec §11. A model of staff time, not a savings claim. No staffing or salary inputs. */

export type WorkTypeId = 'triage' | 'verification' | 'access-review'

export interface WorkType {
  id: WorkTypeId
  label: string
  volumePerMonth: number
  manualMinutes: number
  assistedBase: number
  assistedConservative: number
}

export const WORK_TYPES: readonly WorkType[] = [
  { id: 'triage', label: 'Finding triage and routing', volumePerMonth: 120, manualMinutes: 15, assistedBase: 6, assistedConservative: 9 },
  { id: 'verification', label: 'Verification and evidence packaging', volumePerMonth: 60, manualMinutes: 25, assistedBase: 10, assistedConservative: 15 },
  { id: 'access-review', label: 'Access review documentation', volumePerMonth: 40, manualMinutes: 30, assistedBase: 12, assistedConservative: 18 },
]

export interface WorkRow {
  id: WorkTypeId
  label: string
  volumePerMonth: number
  manualMinutes: number
  assistedMinutes: number
  /** 0–1. */
  adoption: number
  enabled: boolean
}

export interface ValueInputs {
  rows: WorkRow[]
  /** Dollars per hour, above zero. */
  loadedRate: number
  /** Dollars per year. */
  toolCost: number
  /** Hours per year. */
  maintenanceHours: number
  /** Dollars, once. */
  setupCost: number
}

export interface Range {
  min: number
  max: number
  step: number
}

/** Slider bounds; `normalizeInputs` rejects anything outside them. */
export const INPUT_RANGES = {
  volumePerMonth: { min: 0, max: 1000, step: 5 },
  manualMinutes: { min: 0, max: 240, step: 1 },
  assistedMinutes: { min: 0, max: 240, step: 1 },
  adoption: { min: 0, max: 1, step: 0.05 },
  loadedRate: { min: 1, max: 500, step: 1 },
  toolCost: { min: 0, max: 100_000, step: 100 },
  maintenanceHours: { min: 0, max: 2000, step: 5 },
  setupCost: { min: 0, max: 100_000, step: 100 },
} as const satisfies Record<string, Range>

export const HOURS_PER_YEAR = 2080
export const WEEKS_PER_YEAR = 52

const DEFAULTS = { loadedRate: 60, toolCost: 5000, maintenanceHours: 40, setupCost: 3000 }

export type PresetId = 'conservative' | 'base' | 'optimistic'

function preset(adoption: number, assisted: 'assistedBase' | 'assistedConservative'): ValueInputs {
  return {
    rows: WORK_TYPES.map((w) => ({
      id: w.id,
      label: w.label,
      volumePerMonth: w.volumePerMonth,
      manualMinutes: w.manualMinutes,
      assistedMinutes: w[assisted],
      adoption,
      enabled: true,
    })),
    ...DEFAULTS,
  }
}

export const PRESETS: Record<PresetId, ValueInputs> = {
  conservative: preset(0.4, 'assistedConservative'),
  base: preset(0.7, 'assistedBase'),
  optimistic: preset(0.85, 'assistedBase'),
}

export const PRESET_LABELS: Record<PresetId, string> = { conservative: 'Conservative', base: 'Base', optimistic: 'Optimistic' }

export const VALUE_CAPTION =
  'Illustrative assumptions. Capacity equivalent, not cash savings. Excludes staffing, licensing terms and opportunity cost. A real pilot would measure these.'

export interface RowResult {
  id: WorkTypeId
  label: string
  hours: number
}

export interface ValueResult {
  rows: RowResult[]
  hours: number
  value: number
  recurring: number
  net: number
  firstYear: number
  breakEvenHours: number
  breakEvenHoursPerWeek: number
  firstYearBreakEvenHours: number
  hoursPerWeek: number
  /** Share of one 2,080-hour year, 0–1 (can exceed 1 or be negative). */
  shareOfYear: number
}

/** The §11 formulas. Negative results are shown as they are, never clipped to zero. */
export function computeValue(inputs: ValueInputs): ValueResult {
  const rows = inputs.rows.map((r) => ({
    id: r.id,
    label: r.label,
    hours: r.enabled ? (r.volumePerMonth * 12 * r.adoption * (r.manualMinutes - r.assistedMinutes)) / 60 : 0,
  }))
  const hours = rows.reduce((n, r) => n + r.hours, 0)
  const value = hours * inputs.loadedRate
  const recurring = inputs.toolCost + inputs.maintenanceHours * inputs.loadedRate
  const net = value - recurring
  const firstYear = net - inputs.setupCost
  const breakEvenHours = recurring / inputs.loadedRate
  return {
    rows,
    hours,
    value,
    recurring,
    net,
    firstYear,
    breakEvenHours,
    breakEvenHoursPerWeek: breakEvenHours / WEEKS_PER_YEAR,
    firstYearBreakEvenHours: (recurring + inputs.setupCost) / inputs.loadedRate,
    hoursPerWeek: hours / WEEKS_PER_YEAR,
    shareOfYear: hours / HOURS_PER_YEAR,
  }
}

export interface AdoptionThreshold {
  /** The share, 0–1 or above, at which the figure reaches zero; null when no adoption does (no capacity to gain). */
  exact: number | null
  /** The lowest slider step at which the figure is zero or better; null when none up to 100% is. */
  step: number | null
}

export interface AdoptionToCover {
  /** Hours a year if every enabled row ran at full adoption with the volumes and timings as set. */
  hoursAtFull: number
  net: AdoptionThreshold
  firstYear: AdoptionThreshold
}

function threshold(target: number, hoursAtFull: number, loadedRate: number): AdoptionThreshold {
  // Assisted time above manual time loses capacity as adoption rises, so no level is "covered from" there.
  if (hoursAtFull < 0) return { exact: null, step: null }
  if (target <= 0) return { exact: 0, step: 0 }
  if (hoursAtFull === 0) return { exact: null, step: null }
  const exact = target / (hoursAtFull * loadedRate)
  const { step, max } = INPUT_RANGES.adoption
  // The grid point at or above the exact share. The tolerance keeps a share that sits on a point from being pushed
  // up by float noise; it can leave the figure at the step a few millionths of a dollar short of zero, which
  // formatMoney shows as $0.
  const onGrid = Number((Math.ceil(exact / step - 1e-9) * step).toFixed(2))
  return { exact, step: onGrid <= max ? onGrid : null }
}

/**
 * The §11 formulas solved for adoption (D-51): the share, applied to every enabled row, from which the net and the
 * first year (setup included) are zero or better. Pure; nothing is clipped.
 */
export function adoptionToCover(inputs: ValueInputs): AdoptionToCover {
  const hoursAtFull = inputs.rows.reduce(
    (n, r) => n + (r.enabled ? (r.volumePerMonth * 12 * (r.manualMinutes - r.assistedMinutes)) / 60 : 0),
    0,
  )
  const recurring = inputs.toolCost + inputs.maintenanceHours * inputs.loadedRate
  return {
    hoursAtFull,
    net: threshold(recurring, hoursAtFull, inputs.loadedRate),
    firstYear: threshold(recurring + inputs.setupCost, hoursAtFull, inputs.loadedRate),
  }
}

function sameInputs(a: ValueInputs, b: ValueInputs): boolean {
  if (a.loadedRate !== b.loadedRate || a.toolCost !== b.toolCost) return false
  if (a.maintenanceHours !== b.maintenanceHours || a.setupCost !== b.setupCost) return false
  if (a.rows.length !== b.rows.length) return false
  return a.rows.every((r, i) => {
    const o = b.rows[i]!
    return (
      r.id === o.id &&
      r.volumePerMonth === o.volumePerMonth &&
      r.manualMinutes === o.manualMinutes &&
      r.assistedMinutes === o.assistedMinutes &&
      r.adoption === o.adoption &&
      r.enabled === o.enabled
    )
  })
}

/** Which preset the inputs equal, if any; the UI highlights it. */
export function presetMatching(inputs: ValueInputs): PresetId | null {
  for (const id of Object.keys(PRESETS) as PresetId[]) {
    if (sameInputs(inputs, PRESETS[id])) return id
  }
  return null
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function inRange(v: unknown, range: Range): v is number {
  return typeof v === 'number' && Number.isFinite(v) && v >= range.min && v <= range.max
}

/** Validates an untrusted payload (sessionStorage) into ValueInputs, or returns null. Never throws. */
export function normalizeInputs(raw: unknown): ValueInputs | null {
  if (!isRecord(raw) || !Array.isArray(raw.rows)) return null
  if (!inRange(raw.loadedRate, INPUT_RANGES.loadedRate)) return null
  if (!inRange(raw.toolCost, INPUT_RANGES.toolCost)) return null
  if (!inRange(raw.maintenanceHours, INPUT_RANGES.maintenanceHours)) return null
  if (!inRange(raw.setupCost, INPUT_RANGES.setupCost)) return null
  if (raw.rows.length !== WORK_TYPES.length) return null

  const rows: WorkRow[] = []
  for (const w of WORK_TYPES) {
    const r: unknown = raw.rows.find((x: unknown) => isRecord(x) && x.id === w.id)
    if (!isRecord(r)) return null
    if (!inRange(r.volumePerMonth, INPUT_RANGES.volumePerMonth)) return null
    if (!inRange(r.manualMinutes, INPUT_RANGES.manualMinutes)) return null
    if (!inRange(r.assistedMinutes, INPUT_RANGES.assistedMinutes)) return null
    if (!inRange(r.adoption, INPUT_RANGES.adoption)) return null
    if (typeof r.enabled !== 'boolean') return null
    rows.push({
      id: w.id,
      label: w.label,
      volumePerMonth: r.volumePerMonth,
      manualMinutes: r.manualMinutes,
      assistedMinutes: r.assistedMinutes,
      adoption: r.adoption,
      enabled: r.enabled,
    })
  }
  return {
    rows,
    loadedRate: raw.loadedRate,
    toolCost: raw.toolCost,
    maintenanceHours: raw.maintenanceHours,
    setupCost: raw.setupCost,
  }
}
