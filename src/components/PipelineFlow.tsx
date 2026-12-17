import type { PipelineCounts } from '../domain/metrics'
import { formatNumber } from '../app/format'
import { useMediaQuery } from './motion'

const STAGES: Array<{ key: keyof PipelineCounts; label: string; hint: string }> = [
  { key: 'observed', label: 'Observed', hint: 'Source observations from both tools' },
  { key: 'actionable', label: 'Actionable', hint: 'Not merged as a duplicate' },
  { key: 'owned', label: 'Owned', hint: 'Cases with an assigned engineer' },
  { key: 'approved', label: 'Approved', hint: 'Cases whose plan a reviewer approved' },
  { key: 'verified', label: 'Verified', hint: 'Cases closed after a passed verification' },
]

/**
 * Hand-built SVG flow, observed → actionable → owned → approved → verified, with live counts (D-27). `sweep` marks the
 * figure for the guided tour's one-shot arrow sweep (D-47); the arrows carry `pathLength` so the stylesheet can draw them.
 */
export function PipelineFlow({ counts, sweep = false }: { counts: PipelineCounts; sweep?: boolean }) {
  const stacked = useMediaQuery('(max-width: 639px)')
  const text = STAGES.map((s) => `${s.label} ${formatNumber(counts[s.key])}`).join(', ')
  const max = Math.max(1, ...STAGES.map((s) => counts[s.key]))

  if (stacked) {
    const rowH = 58
    const barX = 0
    const barMaxW = 230
    return (
      <figure className="flow" data-tour-sweep={sweep ? 'true' : undefined}>
        <svg viewBox={`0 0 320 ${STAGES.length * rowH}`} width="100%" role="img" aria-label={`Pipeline: ${text}`} className="flow__svg">
          {STAGES.map((s, i) => {
            const y = i * rowH
            const n = counts[s.key]
            const w = Math.max(6, (n / max) * barMaxW)
            return (
              <g key={s.key} className="flow__stage">
                <title>{`${s.label}: ${formatNumber(n)}. ${s.hint}`}</title>
                <text x={barX} y={y + 14} className="flow__label">{s.label}</text>
                <rect x={barX} y={y + 22} width={barMaxW} height="20" rx="4" className="flow__track" />
                <rect x={barX} y={y + 22} width={w} height="20" rx="4" className="flow__bar" />
                <text x={barX + barMaxW + 12} y={y + 37} className="flow__count">{formatNumber(n)}</text>
                {i < STAGES.length - 1 && <path d={`M${barX + 14} ${y + 46} v8 m-4 -4 l4 4 l4 -4`} className="flow__arrow" pathLength={1} />}
              </g>
            )
          })}
        </svg>
        <figcaption className="visually-hidden">{text}</figcaption>
      </figure>
    )
  }

  const nodeW = 132
  const gap = 28
  const width = STAGES.length * nodeW + (STAGES.length - 1) * gap
  const barW = nodeW - 28
  return (
    <figure className="flow" data-tour-sweep={sweep ? 'true' : undefined}>
      <svg viewBox={`0 0 ${width} 104`} width="100%" role="img" aria-label={`Pipeline: ${text}`} className="flow__svg">
        {STAGES.map((s, i) => {
          const x = i * (nodeW + gap)
          const n = counts[s.key]
          const w = Math.max(4, (n / max) * barW)
          return (
            <g key={s.key} className="flow__stage">
              <title>{`${s.label}: ${formatNumber(n)}. ${s.hint}`}</title>
              <rect x={x} y="6" width={nodeW} height="92" rx="12" className="flow__node" />
              <text x={x + 14} y="40" className="flow__count flow__count--big">{formatNumber(n)}</text>
              <text x={x + 14} y="62" className="flow__label">{s.label}</text>
              <rect x={x + 14} y="76" width={barW} height="6" rx="3" className="flow__track" />
              <rect x={x + 14} y="76" width={w} height="6" rx="3" className="flow__bar" />
              {i < STAGES.length - 1 && <path d={`M${x + nodeW + 4} 52 h${gap - 10} m-6 -5 l6 5 l-6 5`} className="flow__arrow" pathLength={1} />}
            </g>
          )
        })}
      </svg>
      <figcaption className="visually-hidden">{text}</figcaption>
    </figure>
  )
}
