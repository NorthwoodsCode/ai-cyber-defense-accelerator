/** Chips combine icon, text and color; never color alone (spec §4.5). */
import {
  ArrowDown, ArrowUp, CircleAlert, CircleCheck, CircleHelp, CircleX, ClipboardCheck, FlaskConical, Hourglass, Minus,
  OctagonAlert, Search, Siren, TriangleAlert, UserCheck, type LucideIcon,
} from 'lucide-react'
import { formatNumber } from '../app/format'
import { PRIORITY_ORDER, RESPONSE_TARGET_DAYS } from '../domain/priority'
import type { CaseStatus, Priority, Severity, SourceId } from '../domain/types'
import { SOURCE_LABELS } from '../domain/seed'
import { STATUS_LABELS } from '../domain/workflow'

export type Tone = 'critical' | 'serious' | 'warning' | 'info' | 'good' | 'neutral' | 'accent' | 'p1' | 'p2' | 'p3' | 'p4'

interface ChipProps {
  tone: Tone
  icon: LucideIcon
  label: string
  title?: string
  dashed?: boolean
  size?: 'sm' | 'md'
}

export function Chip({ tone, icon: Icon, label, title, dashed = false, size = 'md' }: ChipProps) {
  return (
    <span className={`chip chip--${tone} chip--${size}${dashed ? ' chip--dashed' : ''}`} title={title}>
      <Icon className="chip__icon" aria-hidden="true" />
      <span>{label}</span>
    </span>
  )
}

const SEVERITY: Record<Severity, { tone: Tone; icon: LucideIcon; label: string }> = {
  critical: { tone: 'critical', icon: OctagonAlert, label: 'Critical' },
  high: { tone: 'serious', icon: TriangleAlert, label: 'High' },
  medium: { tone: 'warning', icon: CircleAlert, label: 'Medium' },
  low: { tone: 'info', icon: ArrowDown, label: 'Low' },
  unknown: { tone: 'neutral', icon: CircleHelp, label: 'Unknown' },
}

export function SeverityChip({ severity, size }: { severity: Severity; size?: 'sm' | 'md' }) {
  const s = SEVERITY[severity]
  return <Chip tone={s.tone} icon={s.icon} label={`${s.label} severity`} dashed={severity === 'unknown'} size={size} />
}

const PRIORITY_ICON: Record<Priority, LucideIcon> = { P1: Siren, P2: ArrowUp, P3: Minus, P4: ArrowDown }

const PRIORITY: Record<Priority, { icon: LucideIcon; hint: string }> = Object.fromEntries(
  PRIORITY_ORDER.map((p) => [p, { icon: PRIORITY_ICON[p], hint: `${formatNumber(RESPONSE_TARGET_DAYS[p])}-day target` }]),
) as Record<Priority, { icon: LucideIcon; hint: string }>

export function PriorityChip({ priority, provisional = false, size }: { priority: Priority; provisional?: boolean; size?: 'sm' | 'md' }) {
  const p = PRIORITY[priority]
  return (
    <Chip
      tone={priority.toLowerCase() as Tone}
      icon={p.icon}
      label={provisional ? `${priority} provisional` : priority}
      title={p.hint}
      dashed={provisional}
      size={size}
    />
  )
}

const STATUS: Record<CaseStatus, { tone: Tone; icon: LucideIcon }> = {
  'needs-review': { tone: 'neutral', icon: Search },
  assigned: { tone: 'info', icon: UserCheck },
  'approval-pending': { tone: 'warning', icon: Hourglass },
  approved: { tone: 'accent', icon: ClipboardCheck },
  'verification-pending': { tone: 'info', icon: FlaskConical },
  'verification-failed': { tone: 'critical', icon: CircleX },
  'verified-closed': { tone: 'good', icon: CircleCheck },
}

export function StatusChip({ status, size }: { status: CaseStatus; size?: 'sm' | 'md' }) {
  const s = STATUS[status]
  const label = STATUS_LABELS[status]
  return <Chip tone={s.tone} icon={s.icon} label={label.charAt(0).toUpperCase() + label.slice(1)} size={size} />
}

export function SourceChip({ source, size }: { source: SourceId; size?: 'sm' | 'md' }) {
  return <Chip tone="neutral" icon={source === 'sim-ai-review' ? FlaskConical : Search} label={SOURCE_LABELS[source]} size={size} />
}
