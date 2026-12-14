import { describe, expect, it } from 'vitest'
import { createSeed } from '../src/domain/seed'
import { RESTORE_NOTICE, SESSION_KEY, SESSION_SCHEMA, restoreSession, serializeSession, type Session } from '../src/domain/session'
import { PRESETS } from '../src/domain/value'
import { scriptedCommands, stateAfterStep } from '../src/domain/tour'
import { applyAll } from '../src/domain/workflow'
import { PLAN_A, closed, cmd, confirmed, run } from './helpers'

const seed = createSeed()
const fresh = (): Session => ({ state: seed, mode: 'explore', tourStep: null, actingPersonaId: 'avery', valueInputs: PRESETS.base })

describe('D07 session restore (spec §5, D-22)', () => {
  it('uses the namespaced key and schema 2', () => {
    expect(SESSION_KEY).toBe('acda.v2')
    expect(SESSION_SCHEMA).toBe(2)
    expect(RESTORE_NOTICE).toBe('Saved demo state could not be restored. Starting from the beginning.')
  })

  it('a missing payload starts at the seed with no notice', () => {
    const r = restoreSession(null, seed)
    expect(r.notice).toBeNull()
    expect(r.session).toEqual(fresh())
  })

  it.each([
    ['corrupt JSON', '{not json'],
    ['a string', '"hello"'],
    ['wrong schema', JSON.stringify({ schema: 1, events: [], mode: 'explore', tourStep: null, actingPersonaId: 'avery', valueInputs: PRESETS.base })],
    ['events not an array', JSON.stringify({ schema: 2, events: {}, mode: 'explore', tourStep: null, actingPersonaId: 'avery', valueInputs: PRESETS.base })],
    ['unknown mode', JSON.stringify({ schema: 2, events: [], mode: 'admin', tourStep: null, actingPersonaId: 'avery', valueInputs: PRESETS.base })],
    ['unknown persona', JSON.stringify({ schema: 2, events: [], mode: 'explore', tourStep: null, actingPersonaId: 'root', valueInputs: PRESETS.base })],
    ['invalid value inputs', JSON.stringify({ schema: 2, events: [], mode: 'explore', tourStep: null, actingPersonaId: 'avery', valueInputs: { loadedRate: -5 } })],
    ['guided without a step', JSON.stringify({ schema: 2, events: [], mode: 'guided', tourStep: null, actingPersonaId: 'avery', valueInputs: PRESETS.base })],
    ['guided step out of range', JSON.stringify({ schema: 2, events: [], mode: 'guided', tourStep: 12, actingPersonaId: 'avery', valueInputs: PRESETS.base })],
  ])('%s restores to the seed with the notice and without throwing', (_label, raw) => {
    const r = restoreSession(raw, seed)
    expect(r.notice).toBe(RESTORE_NOTICE)
    expect(r.session).toEqual(fresh())
  })

  it('a rejected event restores to the seed with the notice', () => {
    const end = closed()
    const tampered = end.events.map((e) => (e.type === 'APPROVE_PLAN' ? { ...e, actorId: 'jordan' } : e))
    const raw = JSON.stringify({ schema: 2, events: tampered, mode: 'explore', tourStep: null, actingPersonaId: 'morgan', valueInputs: PRESETS.base })
    const r = restoreSession(raw, seed)
    expect(r.notice).toBe(RESTORE_NOTICE)
    expect(r.session).toEqual(fresh())
  })

  it('events with a non-canonical, far-future or tampered time restore to the seed with the notice', () => {
    const one = closed().events.slice(0, 1)
    for (const at of ['+275760-09-13T00:00:00.000Z', 'Jan 12 2027', '2027-02-01', '2027-01-11T09:30:00.000Z', 'garbage']) {
      const raw = JSON.stringify({ schema: 2, events: [{ ...one[0], at }], mode: 'explore', tourStep: null, actingPersonaId: 'avery', valueInputs: PRESETS.base })
      const r = restoreSession(raw, seed)
      expect(r.notice, at).toBe(RESTORE_NOTICE)
      expect(r.session, at).toEqual(fresh())
    }
  })

  it('stored seq values must run 1..n in either mode', () => {
    const events = closed().events.slice(0, 2)
    const renumbered = events.map((e) => ({ ...e, seq: e.seq + 10 }))
    for (const mode of ['explore', 'guided'] as const) {
      const raw = JSON.stringify({ schema: 2, events: renumbered, mode, tourStep: 3, actingPersonaId: 'avery', valueInputs: PRESETS.base })
      expect(restoreSession(raw, seed).notice, mode).toBe(RESTORE_NOTICE)
    }
    const missingPayload = JSON.stringify({ schema: 2, events: [{ ...events[0], payload: null }], mode: 'explore', tourStep: null, actingPersonaId: 'avery', valueInputs: PRESETS.base })
    expect(restoreSession(missingPayload, seed).notice).toBe(RESTORE_NOTICE)
  })

  it('an Explore session is restored whole, including persona and value inputs', () => {
    const state = run(confirmed(), [
      cmd('OPEN_CASE', 'avery', null, { findingId: 'F01' }),
      cmd('ASSIGN', 'avery', 'C-001', { ownerId: 'jordan' }),
      cmd('SUBMIT_PLAN', 'jordan', 'C-001', PLAN_A),
      cmd('ADVANCE_CLOCK', 'jordan'),
    ])
    const session: Session = { state, mode: 'explore', tourStep: null, actingPersonaId: 'jordan', valueInputs: PRESETS.optimistic }
    const raw = serializeSession(session)
    expect(JSON.parse(raw)).toMatchObject({ schema: 2, mode: 'explore', tourStep: null, actingPersonaId: 'jordan' })
    expect(JSON.parse(raw).events).toHaveLength(5)
    expect(JSON.parse(raw).state).toBeUndefined()
    const r = restoreSession(raw, seed)
    expect(r.notice).toBeNull()
    expect(r.session).toEqual(session)
  })

  it('a Guided session at a step boundary is restored as saved', () => {
    const session: Session = { state: stateAfterStep(5), mode: 'guided', tourStep: 6, actingPersonaId: 'morgan', valueInputs: PRESETS.base }
    const r = restoreSession(serializeSession(session), seed)
    expect(r.notice).toBeNull()
    expect(r.session).toEqual(session)
  })

  it('a Guided session saved after a step completed keeps that step as current', () => {
    const session: Session = { state: stateAfterStep(6), mode: 'guided', tourStep: 6, actingPersonaId: 'morgan', valueInputs: PRESETS.base }
    const r = restoreSession(serializeSession(session), seed)
    expect(r.notice).toBeNull()
    expect(r.session).toEqual(session)
  })

  it('a Guided session saved mid-step is truncated to the last complete step', () => {
    // Step 6 has two commands; keep only the first.
    const partial = applyAll(seed, scriptedCommands(5).concat(scriptedCommands(6).slice(5, 6)))
    expect(partial.events).toHaveLength(6)
    const session: Session = { state: partial, mode: 'guided', tourStep: 6, actingPersonaId: 'jordan', valueInputs: PRESETS.base }
    const r = restoreSession(serializeSession(session), seed)
    expect(r.notice).toBeNull()
    expect(r.session.tourStep).toBe(6)
    expect(r.session.state).toEqual(stateAfterStep(5))
    expect(r.session.state.events).toHaveLength(5)
  })

  it('a Guided session whose events do not follow the script restores to the seed with the notice', () => {
    const offScript = applyAll(seed, [cmd('OPEN_CASE', 'avery', null, { findingId: 'F03' })])
    const session: Session = { state: offScript, mode: 'guided', tourStep: 2, actingPersonaId: 'avery', valueInputs: PRESETS.base }
    const r = restoreSession(serializeSession(session), seed)
    expect(r.notice).toBe(RESTORE_NOTICE)
    expect(r.session).toEqual(fresh())
  })

  it('a Guided session whose step is ahead of its events is pulled back to the first incomplete step', () => {
    const session: Session = { state: stateAfterStep(3), mode: 'guided', tourStep: 9, actingPersonaId: 'avery', valueInputs: PRESETS.base }
    const r = restoreSession(serializeSession(session), seed)
    expect(r.notice).toBeNull()
    expect(r.session.tourStep).toBe(4)
    expect(r.session.state).toEqual(stateAfterStep(3))
  })

  it('an Explore session ignores a stray tourStep', () => {
    const raw = JSON.stringify({ schema: 2, events: [], mode: 'explore', tourStep: 4, actingPersonaId: 'avery', valueInputs: PRESETS.base })
    const r = restoreSession(raw, seed)
    expect(r.notice).toBeNull()
    expect(r.session.tourStep).toBeNull()
  })
})
