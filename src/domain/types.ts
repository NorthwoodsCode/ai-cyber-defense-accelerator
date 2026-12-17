/** Domain contracts. Spec §6, with the Command type from plan D-06. Nothing here touches React or the DOM. */

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'unknown'
export type Priority = 'P1' | 'P2' | 'P3' | 'P4'
export type Exposure = 'external' | 'internal' | 'unknown'
export type Criticality = 'high' | 'medium' | 'low' | 'unknown'
export type Exploitation = 'confirmed' | 'not-confirmed' | 'unknown'
export type Lane = 'Dealer Portal' | 'Platform Operations' | 'Data & Reporting' | 'Service Desk'
export type Role = 'coordinator' | 'engineer' | 'reviewer'
export type PersonaId = 'avery' | 'jordan' | 'morgan'
export type SourceId = 'sim-ai-review' | 'sim-scanner'
export type CaseStatus =
  | 'needs-review'
  | 'assigned'
  | 'approval-pending'
  | 'approved'
  | 'verification-pending'
  | 'verification-failed'
  | 'verified-closed'
export type RuleId = 'R1' | 'R2' | 'R3' | 'R4' | 'R5' | 'R6'

export interface Persona {
  id: PersonaId
  name: string
  role: Role
}

export interface Asset {
  id: string
  name: string
  lane: Lane
  businessProcess: string
  exposure: Exposure
  criticality: Criticality
}

export interface Finding {
  id: string
  source: SourceId
  assetId: string
  ruleKey: string
  componentKey: string
  title: string
  summary: string
  /** The one-sentence business question a case on this finding answers (D-49). */
  question: string
  severity: Severity
  exploitation: Exploitation
  observedAt: string
  mergedInto: string | null
}

export interface PriorityDecision {
  priority: Priority
  ruleId: RuleId
  provisional: boolean
  reasons: string[]
  missingContext: string[]
  policyVersion: 'v2'
}

export interface Plan {
  version: number
  authorId: PersonaId
  action: string
  expectedEvidence: string
  submittedAt: string
}

export interface Approval {
  planVersion: number
  approverId: PersonaId
  at: string
}

export interface VerificationAttempt {
  attempt: number
  planVersion: number
  result: 'passed' | 'failed'
  expected: string
  observed: string
  verifierId: PersonaId
  at: string
  provenance: 'simulated'
}

export interface RemediationCase {
  id: string
  findingId: string
  assetId: string
  lane: Lane
  status: CaseStatus
  decision: PriorityDecision
  ownerId: PersonaId | null
  dueAt: string | null
  plan: Plan | null
  planHistory: Plan[]
  approval: Approval | null
  attempts: VerificationAttempt[]
  closedAt: string | null
}

export interface DuplicateSuggestion {
  /** The earlier observation, kept as canonical. */
  keepId: string
  mergedId: string
}

export interface DuplicateDecision extends DuplicateSuggestion {
  decision: 'confirmed' | 'rejected'
}

export type CommandType =
  | 'OPEN_CASE'
  | 'ASSIGN'
  | 'SUBMIT_PLAN'
  | 'APPROVE_PLAN'
  | 'REJECT_PLAN'
  | 'RECORD_REMEDIATION'
  | 'RECORD_VERIFICATION'
  | 'CLOSE_CASE'
  | 'CONFIRM_DUPLICATE'
  | 'REJECT_DUPLICATE'
  | 'ADVANCE_CLOCK'

export type Payload = Record<string, string | number | boolean | null>

/** What the UI and the tour send to `apply`. `at` is set by the tour script; Explore commands leave it out (D-06). */
export interface Command {
  type: CommandType
  actorId: PersonaId
  caseId: string | null
  payload: Payload
  at?: string
}

export interface DomainEvent {
  seq: number
  type: CommandType
  at: string
  actorId: PersonaId
  caseId: string | null
  payload: Payload
}

export interface AppState {
  /** Timestamp of the latest event; the seed clock before any event. */
  clock: string
  assets: Asset[]
  findings: Finding[]
  cases: RemediationCase[]
  duplicateDecisions: DuplicateDecision[]
  events: DomainEvent[]
}

export type Result = { ok: true; state: AppState; event: DomainEvent } | { ok: false; reason: string }
