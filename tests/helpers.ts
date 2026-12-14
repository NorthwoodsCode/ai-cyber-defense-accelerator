import { expect } from 'vitest'
import type { AppState, Command, CommandType, Payload, PersonaId } from '../src/domain/types'
import { createSeed } from '../src/domain/seed'
import { apply } from '../src/domain/workflow'

/** Scenario time: day 1 is 2027-01-11 (spec §7.4). `at(2, '09:30')` → `2027-01-12T09:30:00Z`. */
export const at = (day: number, hhmm: string): string =>
  `2027-01-${String(10 + day).padStart(2, '0')}T${hhmm}:00Z`

export function cmd(
  type: CommandType,
  actorId: PersonaId,
  caseId: string | null = null,
  payload: Payload = {},
  when?: string,
): Command {
  return when === undefined ? { type, actorId, caseId, payload } : { type, actorId, caseId, payload, at: when }
}

/** Applies one command and fails the test if it is rejected. */
export function ok(state: AppState, c: Command): AppState {
  const r = apply(state, c)
  if (!r.ok) throw new Error(`expected ${c.type} to succeed, got: ${r.reason}`)
  return r.state
}

export function run(state: AppState, cmds: Command[]): AppState {
  return cmds.reduce(ok, state)
}

/** Asserts a rejection with the exact reason and that the input state is untouched. */
export function expectRejected(state: AppState, c: Command, reason: string): void {
  const before = structuredClone(state)
  const r = apply(state, c)
  expect(r.ok).toBe(false)
  if (!r.ok) expect(r.reason).toBe(reason)
  expect(state).toEqual(before)
  expect(state.events).toHaveLength(before.events.length)
}

export const PLAN_A = {
  action: 'Enforce server-side authorization on quote and order endpoints through the standard change process.',
  expectedEvidence: 'All authorization regression checks pass.',
}

export const PLAN_B = {
  action: 'Extend the change to the legacy quote-export route found in failed verification.',
  expectedEvidence: 'All authorization regression checks pass, including a new check for that route.',
}

// Fixture chain for the F01 case. Every step uses the clock + 30 min stamp (no `at`).
export const confirmed = (): AppState =>
  ok(createSeed(), cmd('CONFIRM_DUPLICATE', 'avery', null, { keepId: 'F01', mergedId: 'F02' }))
export const opened = (): AppState => ok(confirmed(), cmd('OPEN_CASE', 'avery', null, { findingId: 'F01' }))
export const assigned = (): AppState => ok(opened(), cmd('ASSIGN', 'avery', 'C-001', { ownerId: 'jordan' }))
export const submitted = (): AppState => ok(assigned(), cmd('SUBMIT_PLAN', 'jordan', 'C-001', PLAN_A))
export const approved = (): AppState => ok(submitted(), cmd('APPROVE_PLAN', 'morgan', 'C-001'))
export const remediated = (): AppState => ok(approved(), cmd('RECORD_REMEDIATION', 'jordan', 'C-001'))
export const failed = (): AppState => ok(remediated(), cmd('RECORD_VERIFICATION', 'morgan', 'C-001'))
export const passed = (): AppState =>
  run(failed(), [
    cmd('SUBMIT_PLAN', 'jordan', 'C-001', PLAN_B),
    cmd('APPROVE_PLAN', 'morgan', 'C-001'),
    cmd('RECORD_REMEDIATION', 'jordan', 'C-001'),
    cmd('RECORD_VERIFICATION', 'morgan', 'C-001'),
  ])
export const closed = (): AppState => ok(passed(), cmd('CLOSE_CASE', 'morgan', 'C-001'))

export function theCase(state: AppState, id = 'C-001') {
  const c = state.cases.find((x) => x.id === id)
  if (!c) throw new Error(`no case ${id}`)
  return c
}
