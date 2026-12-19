/**
 * Work in motion (D-56). For every open item, which role the next move waits on, since when and for how long in
 * scenario time. Read from each item's status and last log entry; nothing is averaged and no target is implied.
 */
import { diffMinutes, isOverdue } from './clock'
import { actionableFindings } from './dedupe'
import { caseEvents, caseForFinding, decisionFor } from './metrics'
import { assetById } from './seed'
import type { AppState, CaseStatus, Lane, PersonaId, Priority, Role } from './types'

export const ROLE_ORDER: readonly Role[] = ['coordinator', 'engineer', 'reviewer']

/** Which role moves next for each open status. A finding without a case waits on the coordinator. */
export const WAITS_ON: Record<Exclude<CaseStatus, 'verified-closed'>, Role> = {
  'needs-review': 'coordinator',
  assigned: 'engineer',
  'approval-pending': 'reviewer',
  approved: 'engineer',
  'verification-pending': 'reviewer',
  'verification-failed': 'engineer',
}

export interface WaitingItem {
  /** The case id when a case exists, else the finding id. */
  id: string
  kind: 'finding' | 'case'
  findingId: string
  role: Role
  /** The owning engineer for an engineer item; null when the role, not a person, is what the move waits on. */
  personaId: PersonaId | null
  lane: Lane
  priority: Priority
  provisional: boolean
  status: CaseStatus | null
  /** The finding's observation, or the case's last log entry. */
  sinceAt: string
  minutes: number
  overdue: boolean
}

/** Every open item, the longest wait first, then by id. */
export function waitingOn(state: AppState): WaitingItem[] {
  const items: WaitingItem[] = []
  for (const finding of actionableFindings(state.findings)) {
    const asset = assetById(state, finding.assetId)
    if (!asset) throw new Error(`Finding ${finding.id} references unknown asset ${finding.assetId}`)
    const decision = decisionFor(state, finding)
    const c = caseForFinding(state, finding.id)
    if (c === null) {
      items.push({
        id: finding.id,
        kind: 'finding',
        findingId: finding.id,
        role: 'coordinator',
        personaId: null,
        lane: asset.lane,
        priority: decision.priority,
        provisional: decision.provisional,
        status: null,
        sinceAt: finding.observedAt,
        minutes: diffMinutes(state.clock, finding.observedAt),
        overdue: false,
      })
      continue
    }
    if (c.status === 'verified-closed') continue
    const role = WAITS_ON[c.status]
    const last = caseEvents(state, c.id).at(-1)
    const sinceAt = last ? last.at : finding.observedAt
    items.push({
      id: c.id,
      kind: 'case',
      findingId: finding.id,
      role,
      personaId: role === 'engineer' ? c.ownerId : null,
      lane: c.lane,
      priority: c.decision.priority,
      provisional: c.decision.provisional,
      status: c.status,
      sinceAt,
      minutes: diffMinutes(state.clock, sinceAt),
      overdue: isOverdue(c, state.clock),
    })
  }
  return items.sort((a, b) => b.minutes - a.minutes || a.id.localeCompare(b.id))
}

export interface RoleGroup {
  items: WaitingItem[]
  oldestMinutes: number | null
}

/** The items per role, in `ROLE_ORDER`, keeping the order of `waitingOn`. */
export function groupByRole(items: readonly WaitingItem[]): Record<Role, RoleGroup> {
  const out = {} as Record<Role, RoleGroup>
  for (const role of ROLE_ORDER) {
    const mine = items.filter((i) => i.role === role)
    out[role] = { items: mine, oldestMinutes: mine.length === 0 ? null : Math.max(...mine.map((i) => i.minutes)) }
  }
  return out
}
