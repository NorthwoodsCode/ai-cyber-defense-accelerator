import { formatNumber } from '../app/format'
import { PRIORITY_ORDER, RESPONSE_TARGET_DAYS } from '../domain/priority'
import type { Priority } from '../domain/types'

const target = (p: Priority): string => `${formatNumber(RESPONSE_TARGET_DAYS[p])} ${RESPONSE_TARGET_DAYS[p] === 1 ? 'day' : 'days'}`

/** Ranked horizontal bars, one ordinal hue (dataviz: ordered categories take the ordinal ramp). */
export function PriorityChart({ counts }: { counts: Record<Priority, number> }) {
  const max = Math.max(1, ...PRIORITY_ORDER.map((p) => counts[p]))
  const rowH = 34
  const labelW = 48
  const valueW = 36
  const width = 360
  const plotW = width - labelW - valueW
  const height = PRIORITY_ORDER.length * rowH
  const text = PRIORITY_ORDER.map((p) => `${p} ${formatNumber(counts[p])}`).join(', ')
  const ticks = [0, max]

  return (
    <figure className="pchart">
      <svg viewBox={`0 0 ${width} ${height + 18}`} width="100%" role="img" aria-label={`Actionable findings by priority: ${text}`} className="pchart__svg">
        {ticks.map((t) => {
          const x = labelW + (t / max) * plotW
          return <line key={t} x1={x} x2={x} y1="0" y2={height} className="pchart__grid" />
        })}
        {PRIORITY_ORDER.map((p, i) => {
          const y = i * rowH
          const w = (counts[p] / max) * plotW
          const r = 4
          const path =
            w <= 0
              ? ''
              : `M${labelW} ${y + 6} h${Math.max(0, w - r)} a${r} ${r} 0 0 1 ${r} ${r} v${22 - 2 * r} a${r} ${r} 0 0 1 -${r} ${r} h-${Math.max(0, w - r)} z`
          return (
            <g key={p} className={`pchart__row pchart__row--${p.toLowerCase()}`}>
              <title>{`${p}: ${formatNumber(counts[p])} actionable, ${target(p)} target`}</title>
              <rect x="0" y={y + 10} width="10" height="14" rx="3" className="pchart__swatch" />
              <text x="16" y={y + 22} className="pchart__label">{p}</text>
              {w > 0 && <path d={path} className="pchart__bar" />}
              <text x={labelW + w + 8} y={y + 22} className="pchart__value">{formatNumber(counts[p])}</text>
            </g>
          )
        })}
        <line x1={labelW} x2={labelW} y1="0" y2={height} className="pchart__axis" />
        <text x={labelW} y={height + 14} className="pchart__tick">0</text>
        <text x={labelW + plotW} y={height + 14} textAnchor="end" className="pchart__tick">{formatNumber(max)}</text>
      </svg>
      <figcaption className="visually-hidden">{text}</figcaption>
    </figure>
  )
}
