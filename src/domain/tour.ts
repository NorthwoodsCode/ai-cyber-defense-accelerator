/** Tour script. Spec §9. Routes are hash paths without the `#`. Every number in the §9 state table is a test, not a constant. */
import { scenarioTime } from './clock'
import { createSeed } from './seed'
import type { Command, PersonaId } from './types'
import { applyAll } from './workflow'

export const TOUR_STEP_COUNT = 11

export const PLAN_V1 = {
  action: 'Enforce server-side authorization on quote and order endpoints through the standard change process.',
  expectedEvidence: 'All authorization regression checks pass.',
}

export const PLAN_V2 = {
  action: 'Extend the change to the legacy quote-export route found in failed verification.',
  expectedEvidence: 'All authorization regression checks pass, including a new check for that route.',
}

/** Controls the tour pulses before an action. The screens attach `data-pulse` with these keys. */
export type PulseTarget =
  | 'confirm-duplicate'
  | 'open-case'
  | 'submit-plan'
  | 'approve-plan'
  | 'record-remediation'

export interface TourStep {
  step: number
  route: string
  afterRoute: string | null
  title: string
  narration: string
  buttonLabel: string
  pulseTarget: PulseTarget | null
  /** Shown on the rail; the runner switches persona per command when a step has several actors. */
  actingPersonaId: PersonaId
  commands: Command[]
}

const C1 = 'C-001'

const cmd = (type: Command['type'], actorId: PersonaId, caseId: string | null, payload: Command['payload'], at: string): Command => ({
  type,
  actorId,
  caseId,
  payload,
  at,
})

export const TOUR_STEPS: readonly TourStep[] = [
  {
    step: 1,
    route: '/',
    afterRoute: null,
    title: 'Six alerts, two tools, no owner',
    narration: 'Two security tools reported six issues. Nobody owns them yet, and two look like the same problem.',
    buttonLabel: 'Next',
    pulseTarget: null,
    actingPersonaId: 'avery',
    commands: [],
  },
  {
    step: 2,
    route: '/findings',
    afterRoute: null,
    title: 'One problem, reported twice',
    narration:
      'Both tools flagged the same component on the dealer portal. A person confirms the match, and both source records are kept.',
    buttonLabel: 'Confirm the match',
    pulseTarget: 'confirm-duplicate',
    actingPersonaId: 'avery',
    commands: [cmd('CONFIRM_DUPLICATE', 'avery', null, { keepId: 'F01', mergedId: 'F02' }, scenarioTime(1, '09:10'))],
  },
  {
    step: 3,
    route: '/findings',
    afterRoute: `/cases/${C1}`,
    title: 'Why this one goes first',
    narration:
      'Critical severity on an externally reachable, high-criticality system matches rule R2: P1, one-day target. It now has one owner and a due date.',
    buttonLabel: 'Open and assign',
    pulseTarget: 'open-case',
    actingPersonaId: 'avery',
    commands: [
      cmd('OPEN_CASE', 'avery', null, { findingId: 'F01' }, scenarioTime(1, '09:20')),
      cmd('ASSIGN', 'avery', C1, { ownerId: 'jordan' }, scenarioTime(1, '09:30')),
    ],
  },
  {
    step: 4,
    route: `/cases/${C1}`,
    afterRoute: null,
    title: 'A plan, not a patch',
    narration:
      'The engineer proposes a fix and the evidence that would prove it. The author cannot approve their own plan.',
    buttonLabel: 'Submit plan v1',
    pulseTarget: 'submit-plan',
    actingPersonaId: 'jordan',
    commands: [cmd('SUBMIT_PLAN', 'jordan', C1, { ...PLAN_V1 }, scenarioTime(1, '10:30'))],
  },
  {
    step: 5,
    route: `/cases/${C1}`,
    afterRoute: null,
    title: 'A second person signs off',
    narration: 'A reviewer approves version 1. The approval is bound to that exact version.',
    buttonLabel: 'Approve v1',
    pulseTarget: 'approve-plan',
    actingPersonaId: 'morgan',
    commands: [cmd('APPROVE_PLAN', 'morgan', C1, {}, scenarioTime(1, '11:30'))],
  },
  {
    step: 6,
    route: `/cases/${C1}`,
    afterRoute: null,
    title: 'The fix that did not hold',
    narration:
      'The fix is recorded, but the regression check fails. The case cannot be closed, and the one-day target has passed.',
    buttonLabel: 'Record fix and verify',
    pulseTarget: 'record-remediation',
    actingPersonaId: 'jordan',
    commands: [
      cmd('RECORD_REMEDIATION', 'jordan', C1, {}, scenarioTime(2, '08:30')),
      cmd('RECORD_VERIFICATION', 'morgan', C1, {}, scenarioTime(2, '10:00')),
    ],
  },
  {
    step: 7,
    route: `/cases/${C1}`,
    afterRoute: null,
    title: 'Change the plan, lose the approval',
    narration: 'Revising the plan voids the earlier approval. Version 2 needs its own sign-off.',
    buttonLabel: 'Revise and re-approve',
    pulseTarget: 'submit-plan',
    actingPersonaId: 'jordan',
    commands: [
      cmd('SUBMIT_PLAN', 'jordan', C1, { ...PLAN_V2 }, scenarioTime(2, '10:45')),
      cmd('APPROVE_PLAN', 'morgan', C1, {}, scenarioTime(2, '11:15')),
    ],
  },
  {
    step: 8,
    route: `/cases/${C1}`,
    afterRoute: '/',
    title: 'Verified, then closed',
    narration:
      'The check passes against version 2 and an independent reviewer closes the case. It closed five hours late; without verification it would have closed on time and still been broken.',
    buttonLabel: 'Verify and close',
    pulseTarget: 'record-remediation',
    actingPersonaId: 'jordan',
    commands: [
      cmd('RECORD_REMEDIATION', 'jordan', C1, {}, scenarioTime(2, '13:00')),
      cmd('RECORD_VERIFICATION', 'morgan', C1, {}, scenarioTime(2, '14:30')),
      cmd('CLOSE_CASE', 'morgan', C1, {}, scenarioTime(2, '14:35')),
    ],
  },
  {
    step: 9,
    route: '/readiness',
    afterRoute: null,
    title: 'Before any real AI is connected',
    narration:
      "These are the provider's published requirements, with sources. Nothing here has been assessed; it is the list a real pilot would work through.",
    buttonLabel: 'Next',
    pulseTarget: null,
    actingPersonaId: 'avery',
    commands: [],
  },
  {
    step: 10,
    route: '/value',
    afterRoute: null,
    title: 'What the time is worth',
    narration: 'An editable capacity model. Move the assumptions and watch break-even move.',
    buttonLabel: 'Next',
    pulseTarget: null,
    actingPersonaId: 'avery',
    commands: [],
  },
  {
    step: 11,
    route: '/report',
    afterRoute: null,
    title: 'The one-page version',
    narration: 'Everything you just saw, on one printable page.',
    buttonLabel: 'Finish',
    pulseTarget: null,
    actingPersonaId: 'avery',
    commands: [],
  },
]

function assertStep(n: number): void {
  if (!Number.isInteger(n) || n < 1 || n > TOUR_STEP_COUNT) throw new RangeError(`Tour step out of range: ${n}`)
}

export function stepByNumber(n: number): TourStep {
  assertStep(n)
  return TOUR_STEPS[n - 1]!
}

/** Commands of steps 1 to `throughStep` inclusive; `throughStep` 0 gives none. */
export function scriptedCommands(throughStep: number): Command[] {
  return TOUR_STEPS.filter((s) => s.step <= throughStep).flatMap((s) => s.commands)
}

/** Number of scripted events once steps 1 to `throughStep` have run. */
export function cumulativeCommandCount(throughStep: number): number {
  return scriptedCommands(throughStep).length
}

/** State a visitor sees on entering step N: steps 1 to N−1 have run. */
export function stateBeforeStep(n: number) {
  assertStep(n)
  return applyAll(createSeed(), scriptedCommands(n - 1))
}

/** State after step N's own commands have run. */
export function stateAfterStep(n: number) {
  assertStep(n)
  return applyAll(createSeed(), scriptedCommands(n))
}

/** Presses of the primary button in a full run: one action press per step with commands, one advance per step. */
export function totalPresses(): number {
  return TOUR_STEPS.reduce((n, s) => n + (s.commands.length > 0 ? 2 : 1), 0)
}
