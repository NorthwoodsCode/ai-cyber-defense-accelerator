import { useId, useState } from 'react'

interface SliderFieldProps {
  label: string
  value: number
  min: number
  max: number
  step: number
  unit?: string
  /** Display transform for the shown value, e.g. percent. */
  format?: (v: number) => string
  /** The number box shows `value × boxScale` (100 turns 0.7 into 70) and commits the inverse. */
  boxScale?: number
  onChange: (v: number) => void
  disabled?: boolean
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v))
}

/**
 * Slider with a numeric stepper, both labelled, both clamped to the range (spec §11: out-of-range cannot be entered).
 * The box keeps a draft of what is being typed. A draft that is already a valid in-range number commits at once, so the
 * spinner arrows and Up/Down move the model live; anything else (empty, partial, out of range) waits for blur or Enter,
 * when it is clamped and snapped to the step. Clearing the box never snaps to the minimum.
 */
export function SliderField({ label, value, min, max, step, unit, format, boxScale = 1, onChange, disabled = false }: SliderFieldProps) {
  const id = useId()
  const [draft, setDraft] = useState<string | null>(null)
  const shown = format ? format(value) : `${value}${unit ? ` ${unit}` : ''}`
  const scaled = (v: number) => Number((v * boxScale).toFixed(6))
  const parse = (raw: string): number | null => {
    if (raw.trim() === '') return null
    const n = Number(raw)
    return Number.isFinite(n) ? n / boxScale : null
  }
  const commit = (v: number) => {
    const inRange = clamp(v, min, max)
    onChange(Number((Math.round(inRange / step) * step).toFixed(6)))
  }
  const settle = (raw: string) => {
    const v = parse(raw)
    if (v !== null) commit(v)
    setDraft(null)
  }
  return (
    <div className="field">
      <div className="field__row">
        <label htmlFor={`${id}-range`} className="field__label">
          {label}
        </label>
        <output htmlFor={`${id}-range ${id}-number`} className="field__value">
          {shown}
        </output>
      </div>
      <div className="field__controls">
        <input
          id={`${id}-range`}
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={(e) => commit(Number(e.target.value))}
          disabled={disabled}
          className="field__range"
        />
        <input
          id={`${id}-number`}
          type="number"
          min={scaled(min)}
          max={scaled(max)}
          step={scaled(step)}
          value={draft ?? String(scaled(value))}
          onChange={(e) => {
            const raw = e.target.value
            setDraft(raw)
            const v = parse(raw)
            if (v !== null && v >= min && v <= max) commit(v)
          }}
          onBlur={(e) => settle(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') settle(e.currentTarget.value)
          }}
          aria-label={`${label}, number${unit ? ` in ${unit}` : ''}`}
          disabled={disabled}
          className="field__number"
          inputMode="decimal"
        />
      </div>
    </div>
  )
}
