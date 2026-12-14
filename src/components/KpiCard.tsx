import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { formatNumber } from '../app/format'
import { useCountUp } from './motion'
import type { Tone } from './Chip'

interface KpiCardProps {
  label: string
  value: number
  icon: LucideIcon
  tone: Tone
  /** A chip or short text under the number. */
  footer: ReactNode
  testId?: string
}

/** Stat tile: label, hero-ish value with count-up, status footer. The number is the chart (dataviz: stat tile). */
export function KpiCard({ label, value, icon: Icon, tone, footer, testId }: KpiCardProps) {
  const shown = useCountUp(value)
  return (
    <article className={`kpi kpi--${tone}`} data-testid={testId} data-value={value}>
      <div className="kpi__head">
        <span className="kpi__label">{label}</span>
        <Icon className="kpi__icon" aria-hidden="true" />
      </div>
      <p className="kpi__value">
        <span aria-hidden="true">{formatNumber(shown)}</span>
        <span className="visually-hidden">{formatNumber(value)}</span>
      </p>
      <div className="kpi__footer">{footer}</div>
    </article>
  )
}
