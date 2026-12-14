/**
 * Lifecycle. Spec §7.3, plan D-05, D-06, D-09, D-10.
 * state = replay(seed, events). Every change goes through apply(state, command), which never mutates its input.
 */
import fixtures from '../data/verification-fixtures.json'
import { addDays, addMinutes, dueAtFor, isBefore, isScenarioTime } from './clock'
import { samePair, suggestionFor, undecidedSuggestions } from './dedupe'
import { decide } from './priority'
import { assetById, caseById, findingById, personaById } from './seed'
import type {
  AppState, CaseStatus, Command, CommandType, DomainEvent, DuplicateSuggestion, Payload, Persona, Plan, RemediationCase,
  Result, VerificationAttempt,
} from './types'

export const SIMULATED_LABEL = 'Simulated — no external action performed'

/** Noun phrases for chips. */
export const STATUS_LABELS: Record<CaseStatus, string> = {
  'needs-review': 'needs review',
  assigned: 'assigned',
  'approval-pending': 'awaiting approval',
  approved: 'approved',
  'verification-pending': 'awaiting verification',
  'verification-failed': 'failed verification',
  'verified-closed': 'verified and closed',
}

/** Predicates for sentences: `C-001 is awaiting approval and cannot be assigned`. */
const STATUS_PHRASES: Record<CaseStatus, string> = {
  'needs-review': 'needs review',
  assigned: 'is assigned',
  'approval-pending': 'is awaiting approval',
  approved: 'is approved',
  'verification-pending': 'is awaiting verification',
  'verification-failed': 'failed verification',
  'verified-closed': 'is verified and closed',
}

type CaseCommandType = Exclude<CommandType, 'OPEN_CASE' | 'CONFIRM_DUPLICATE' | 'REJECT_DUPLICATE' | 'ADVANCE_CLOCK'>

const ALLOWED_FROM: Record<CaseCommandType, readonly CaseStatus[]> = {
  ASSIGN: ['needs-review'],
  SUBMIT_PLAN: ['assigned', 'approved', 'verification-failed'],
  APPROVE_PLAN: ['approval-pending'],
  REJECT_PLAN: ['approval-pending'],
  RECORD_REMEDIATION: ['approved'],
  RECORD_VERIFICATION: ['verification-pending'],
  CLOSE_CASE: ['verification-pending'],
}

const CANNOT_BE: Record<CaseCommandType, string> = {
  ASSIGN: 'assigned',
  SUBMIT_PLAN: 'given a new plan',
  APPROVE_PLAN: 'approved',
  REJECT_PLAN: 'rejected',
  RECORD_REMEDIATION: 'marked as remediated',
  RECORD_VERIFICATION: 'verified',
  CLOSE_CASE: 'closed',
}

const COMMAND_TYPES: ReadonlySet<string> = new Set<CommandType>([
  'OPEN_CASE', 'ASSIGN', 'SUBMIT_PLAN', 'APPROVE_PLAN', 'REJECT_PLAN', 'RECORD_REMEDIATION', 'RECORD_VERIFICATION',
  'CLOSE_CASE', 'CONFIRM_DUPLICATE', 'REJECT_DUPLICATE', 'ADVANCE_CLOCK',
])

const isCaseCommand = (type: CommandType): type is CaseCommandType => type in ALLOWED_FROM

/** Trimmed string payload field, or '' when absent or not a string. */
function text(payload: Payload, key: string): string {
  const v = payload[key]
  return typeof v === 'string' ? v.trim() : ''
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

/** Untyped callers (a restored log, a probe) may omit the payload; treat it as empty rather than throwing. */
function normalize(cmd: Command): Command {
  return isRecord(cmd.payload) ? cmd : { ...cmd, payload: {} }
}

function samePlanText(plan: Plan, action: string, evidence: string): boolean {
  return plan.action.trim() === action && plan.expectedEvidence.trim() === evidence
}

interface FixtureRow {
  findingId: string
  attempt: number
  result: 'passed' | 'failed'
  expected: string
  observed: string
}

interface FixtureFile {
  attempts: FixtureRow[]
  default: Omit<FixtureRow, 'findingId' | 'attempt'>
}

const FIXTURES = fixtures as unknown as FixtureFile

/** Spec §7.5. The result comes from the fixture, never from the actor. Unmatched keys pass. */
export function lookupFixture(findingId: string, attempt: number): Omit<FixtureRow, 'findingId' | 'attempt'> {
  const row = FIXTURES.attempts.find((r) => r.findingId === findingId && r.attempt === attempt)
  const { result, expected, observed } = row ?? FIXTURES.default
  return { result, expected, observed }
}

function caseGuards(state: AppState, cmd: Command, actor: Persona, type: CaseCommandType): string[] {
  if (cmd.caseId === null) return ['No case selected']
  const c = caseById(state, cmd.caseId)
  if (!c) return [`Case ${cmd.caseId} does not exist`]
  if (!ALLOWED_FROM[type].includes(c.status)) {
    return [`${c.id} ${STATUS_PHRASES[c.status]} and cannot be ${CANNOT_BE[type]}`]
  }
  const reasons: string[] = []
  const ownerName = c.ownerId ? personaById(c.ownerId)?.name ?? c.ownerId : 'nobody'
  const author = c.plan ? personaById(c.plan.authorId)?.name ?? c.plan.authorId : null
  const wroteIt = c.plan !== null && c.plan.authorId === actor.id

  switch (type) {
    case 'ASSIGN': {
      if (actor.role !== 'coordinator') reasons.push('Only a coordinator can assign a case')
      const owner = personaById(text(cmd.payload, 'ownerId'))
      if (!owner || owner.role !== 'engineer') reasons.push('Only an engineer can own a case')
      break
    }
    case 'SUBMIT_PLAN': {
      if (actor.id !== c.ownerId) reasons.push(`Only the case owner, ${ownerName}, can submit a plan`)
      const action = text(cmd.payload, 'action')
      const evidence = text(cmd.payload, 'expectedEvidence')
      if (!action || !evidence) reasons.push('A plan needs an action and expected evidence')
      else if (c.plan && samePlanText(c.plan, action, evidence)) {
        reasons.push(`The revised plan must differ from version ${c.plan.version}`)
      }
      break
    }
    case 'APPROVE_PLAN': {
      // Separation of duties before role (D-05), so the author sees why they are blocked.
      if (wroteIt) reasons.push(`${author} wrote this plan and cannot approve it`)
      if (actor.role !== 'reviewer') reasons.push('Only a reviewer can approve a plan')
      break
    }
    case 'REJECT_PLAN': {
      if (wroteIt) reasons.push(`${author} wrote this plan and cannot reject it`)
      if (actor.role !== 'reviewer') reasons.push('Only a reviewer can reject a plan')
      if (!text(cmd.payload, 'reason')) reasons.push('A rejection needs a reason')
      break
    }
    case 'RECORD_REMEDIATION': {
      if (actor.id !== c.ownerId) reasons.push(`Only the case owner, ${ownerName}, can record remediation`)
      if (!c.approval) reasons.push('No approval is on record')
      else if (c.plan && c.approval.planVersion !== c.plan.version) {
        reasons.push(`Approval covers plan version ${c.approval.planVersion}, not the current version ${c.plan.version}`)
      }
      break
    }
    case 'RECORD_VERIFICATION': {
      if (wroteIt) reasons.push(`${author} wrote this plan and cannot verify it`)
      if (actor.role !== 'reviewer') reasons.push('Only a reviewer can record verification')
      const version = c.plan?.version ?? 0
      if (c.attempts.some((a) => a.planVersion === version && a.result === 'passed')) {
        reasons.push(`Plan version ${version} already has a passed verification`)
      }
      break
    }
    case 'CLOSE_CASE': {
      if (wroteIt) reasons.push(`${author} wrote this plan and cannot close it`)
      if (actor.role !== 'reviewer') reasons.push('Only a reviewer can close a case')
      const latest = c.attempts[c.attempts.length - 1]
      const version = c.plan?.version ?? 0
      if (!latest || latest.result !== 'passed') reasons.push('The latest verification did not pass')
      else if (latest.planVersion !== version) {
        reasons.push(`The passed verification covers plan version ${latest.planVersion}, not version ${version}`)
      }
      break
    }
  }
  return reasons
}

function duplicateGuards(state: AppState, cmd: Command, actor: Persona): string[] {
  const reasons: string[] = []
  if (actor.role !== 'coordinator') reasons.push('Only a coordinator can decide a duplicate')
  const keepId = text(cmd.payload, 'keepId')
  const mergedId = text(cmd.payload, 'mergedId')
  if (!matchingSuggestion(state, keepId, mergedId)) {
    reasons.push(`No undecided duplicate suggestion for ${keepId} and ${mergedId}`)
  }
  return reasons
}

function matchingSuggestion(state: AppState, keepId: string, mergedId: string): DuplicateSuggestion | undefined {
  return undecidedSuggestions(state).find((s) => samePair(s, { keepId, mergedId }))
}

function openCaseGuards(state: AppState, cmd: Command, actor: Persona): string[] {
  const reasons: string[] = []
  if (actor.role !== 'coordinator') reasons.push('Only a coordinator can open a case')
  const findingId = text(cmd.payload, 'findingId')
  const f = findingById(state, findingId)
  if (!f) {
    reasons.push(`Finding ${findingId} does not exist`)
    return reasons
  }
  if (f.mergedInto !== null) reasons.push(`${f.id} was merged into ${f.mergedInto} and is not actionable`)
  if (suggestionFor(state, f.id)) reasons.push(`${f.id} has an undecided duplicate suggestion`)
  const existing = state.cases.find((c) => c.findingId === f.id)
  if (existing) reasons.push(`${f.id} already has case ${existing.id}`)
  return reasons
}

/** Every failing guard, in evaluation order. The UI prints these beside disabled controls; `apply` returns the first. */
export function guardReasons(state: AppState, input: Command): string[] {
  const cmd = normalize(input)
  if (!COMMAND_TYPES.has(cmd.type)) return [`Unknown command ${String(cmd.type)}`]
  const actor = personaById(cmd.actorId)
  if (!actor) return [`Unknown actor ${String(cmd.actorId)}`]
  const reasons: string[] = []
  if (cmd.at !== undefined) {
    if (!isScenarioTime(cmd.at)) reasons.push('Event time is not a valid scenario time')
    else if (isBefore(cmd.at, state.clock)) reasons.push('Event time precedes scenario clock')
  }
  switch (cmd.type) {
    case 'OPEN_CASE':
      reasons.push(...openCaseGuards(state, cmd, actor))
      break
    case 'CONFIRM_DUPLICATE':
    case 'REJECT_DUPLICATE':
      reasons.push(...duplicateGuards(state, cmd, actor))
      break
    case 'ADVANCE_CLOCK':
      break
    default:
      if (isCaseCommand(cmd.type)) reasons.push(...caseGuards(state, cmd, actor, cmd.type))
  }
  return reasons
}

interface Transition {
  cases?: RemediationCase[]
  findings?: AppState['findings']
  duplicateDecisions?: AppState['duplicateDecisions']
  caseId: string | null
  payload: Payload
}

function updateCase(state: AppState, id: string, patch: Partial<RemediationCase>): RemediationCase[] {
  return state.cases.map((c) => (c.id === id ? { ...c, ...patch } : c))
}

function transition(state: AppState, cmd: Command, at: string): Transition {
  switch (cmd.type) {
    case 'CONFIRM_DUPLICATE':
    case 'REJECT_DUPLICATE': {
      const s = matchingSuggestion(state, text(cmd.payload, 'keepId'), text(cmd.payload, 'mergedId'))!
      const confirmed = cmd.type === 'CONFIRM_DUPLICATE'
      return {
        findings: confirmed
          ? state.findings.map((f) => (f.id === s.mergedId ? { ...f, mergedInto: s.keepId } : f))
          : state.findings,
        duplicateDecisions: [...state.duplicateDecisions, { ...s, decision: confirmed ? 'confirmed' : 'rejected' }],
        caseId: null,
        payload: { keepId: s.keepId, mergedId: s.mergedId },
      }
    }
    case 'OPEN_CASE': {
      const f = findingById(state, text(cmd.payload, 'findingId'))!
      const asset = assetById(state, f.assetId)
      if (!asset) throw new Error(`Finding ${f.id} references unknown asset ${f.assetId}`)
      const id = `C-${String(state.cases.length + 1).padStart(3, '0')}`
      const opened: RemediationCase = {
        id,
        findingId: f.id,
        assetId: asset.id,
        lane: asset.lane,
        status: 'needs-review',
        decision: decide(f, asset),
        ownerId: null,
        dueAt: null,
        plan: null,
        planHistory: [],
        approval: null,
        attempts: [],
        closedAt: null,
      }
      return { cases: [...state.cases, opened], caseId: id, payload: { findingId: f.id } }
    }
    case 'ADVANCE_CLOCK':
      return { caseId: null, payload: {} }
    default:
      return caseTransition(state, cmd, at, caseById(state, cmd.caseId!)!)
  }
}

function caseTransition(state: AppState, cmd: Command, at: string, c: RemediationCase): Transition {
  const version = c.plan?.version ?? 0
  switch (cmd.type) {
    case 'ASSIGN': {
      const ownerId = text(cmd.payload, 'ownerId') as RemediationCase['ownerId']
      return {
        cases: updateCase(state, c.id, { status: 'assigned', ownerId, dueAt: dueAtFor(c.decision.priority, at) }),
        caseId: c.id,
        payload: { ownerId },
      }
    }
    case 'SUBMIT_PLAN': {
      const plan: Plan = {
        version: version + 1,
        authorId: cmd.actorId,
        action: text(cmd.payload, 'action'),
        expectedEvidence: text(cmd.payload, 'expectedEvidence'),
        submittedAt: at,
      }
      return {
        cases: updateCase(state, c.id, {
          status: 'approval-pending',
          plan,
          planHistory: c.plan ? [...c.planHistory, c.plan] : c.planHistory,
          approval: null,
        }),
        caseId: c.id,
        payload: { action: plan.action, expectedEvidence: plan.expectedEvidence, version: plan.version },
      }
    }
    case 'APPROVE_PLAN':
      return {
        cases: updateCase(state, c.id, { status: 'approved', approval: { planVersion: version, approverId: cmd.actorId, at } }),
        caseId: c.id,
        payload: { planVersion: version },
      }
    case 'REJECT_PLAN':
      return {
        cases: updateCase(state, c.id, { status: 'assigned' }),
        caseId: c.id,
        payload: { planVersion: version, reason: text(cmd.payload, 'reason') },
      }
    case 'RECORD_REMEDIATION':
      return {
        cases: updateCase(state, c.id, { status: 'verification-pending' }),
        caseId: c.id,
        payload: { planVersion: version, label: SIMULATED_LABEL },
      }
    case 'RECORD_VERIFICATION': {
      const attempt = c.attempts.length + 1
      const fixture = lookupFixture(c.findingId, attempt)
      const record: VerificationAttempt = {
        attempt,
        planVersion: version,
        result: fixture.result,
        expected: fixture.expected,
        observed: fixture.observed,
        verifierId: cmd.actorId,
        at,
        provenance: 'simulated',
      }
      return {
        cases: updateCase(state, c.id, {
          status: fixture.result === 'failed' ? 'verification-failed' : c.status,
          attempts: [...c.attempts, record],
        }),
        caseId: c.id,
        payload: { attempt, planVersion: version, result: fixture.result },
      }
    }
    case 'CLOSE_CASE':
      return {
        cases: updateCase(state, c.id, { status: 'verified-closed', closedAt: at }),
        caseId: c.id,
        payload: { planVersion: version },
      }
    default:
      throw new Error(`Unhandled command ${cmd.type}`)
  }
}

/** The one way to change state. Rejections return `{ ok: false, reason }`, append nothing and leave the input untouched. */
export function apply(state: AppState, input: Command): Result {
  const cmd = normalize(input)
  const reasons = guardReasons(state, cmd)
  if (reasons.length > 0) return { ok: false, reason: reasons[0]! }

  const at = cmd.at ?? (cmd.type === 'ADVANCE_CLOCK' ? addDays(state.clock, 1) : addMinutes(state.clock, 30))
  const { caseId, payload, ...changes } = transition(state, cmd, at)
  const event: DomainEvent = { seq: state.events.length + 1, type: cmd.type, at, actorId: cmd.actorId, caseId, payload }
  const next: AppState = { ...state, ...changes, clock: at, events: [...state.events, event] }
  return { ok: true, state: next, event }
}

/** Applies commands in order; throws on the first rejection. For trusted sequences such as the tour script. */
export function applyAll(state: AppState, cmds: readonly Command[]): AppState {
  return cmds.reduce((s, c, i) => {
    const r = apply(s, c)
    if (!r.ok) throw new Error(`Command ${i + 1} (${c.type}) rejected: ${r.reason}`)
    return r.state
  }, state)
}

/** state = replay(seed, events). Event times are forced; a rejected event throws (callers treat the log as corrupt). */
export function replay(seed: AppState, events: readonly DomainEvent[]): AppState {
  return applyAll(
    seed,
    events.map((e) => ({ type: e.type, actorId: e.actorId, caseId: e.caseId, payload: e.payload, at: e.at })),
  )
}
