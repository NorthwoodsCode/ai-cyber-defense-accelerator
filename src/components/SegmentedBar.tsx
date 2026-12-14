import type { Tone } from './Chip'

export interface Segment {
  label: string
  value: number
  tone: Tone
}

/** Thin segmented bar: one whole split into parts, no text on the bar; the legend beside it carries the figures. */
export function SegmentedBar({ segments, ariaLabel }: { segments: Segment[]; ariaLabel: string }) {
  const total = segments.reduce((n, s) => n + s.value, 0)
  return (
    <div className="segbar" role="img" aria-label={ariaLabel}>
      {segments
        .filter((s) => s.value > 0)
        .map((s) => (
          <span key={s.label} className={`segbar__part segbar__part--${s.tone}`} style={{ flexGrow: s.value / Math.max(1, total) }} />
        ))}
    </div>
  )
}
