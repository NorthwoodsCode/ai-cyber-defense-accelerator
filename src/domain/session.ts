/**
 * Session persistence rules. Spec §5, plan D-08 and D-22. Pure: the store reads and writes sessionStorage, this module
 * only parses, validates and replays. Any parse error, schema mismatch or rejected event restores the seed with a notice.
 */
import { personaById } from './seed'
import { TOUR_STEP_COUNT, cumulativeCommandCount, scriptedCommands } from './tour'
import type { AppState, DomainEvent, PersonaId } from './types'
import { normalizeInputs, PRESETS, type ValueInputs } from './value'
import { applyAll, replay } from './workflow'

/** Namespaced because every project site on one github.io host shares an origin. */
export const SESSION_KEY = 'acda.v2'
export const SESSION_SCHEMA = 2
export const RESTORE_NOTICE = 'Saved demo state could not be restored. Starting from the beginning.'

export type Mode = 'guided' | 'explore'

export interface Session {
  state: AppState
  mode: Mode
  /** 1–11 in Guided mode, null in Explore mode. */
  tourStep: number | null
  actingPersonaId: PersonaId
  valueInputs: ValueInputs
}

export interface RestoreResult {
  session: Session
  notice: string | null
}

export function freshSession(seed: AppState): Session {
  return { state: seed, mode: 'explore', tourStep: null, actingPersonaId: 'avery', valueInputs: PRESETS.base }
}

/** The `acda.v2` payload: `{ schema: 2, events, mode, tourStep, actingPersonaId, valueInputs }`. */
export function serializeSession(session: Session): string {
  return JSON.stringify({
    schema: SESSION_SCHEMA,
    events: session.state.events,
    mode: session.mode,
    tourStep: session.tourStep,
    actingPersonaId: session.actingPersonaId,
    valueInputs: session.valueInputs,
  })
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)

function isEventLike(v: unknown): v is DomainEvent {
  return (
    isRecord(v) &&
    typeof v.seq === 'number' &&
    typeof v.type === 'string' &&
    typeof v.at === 'string' &&
    typeof v.actorId === 'string' &&
    (typeof v.caseId === 'string' || v.caseId === null) &&
    isRecord(v.payload)
  )
}

function stable(value: unknown): string {
  if (!isRecord(value)) return JSON.stringify(value)
  return JSON.stringify(Object.fromEntries(Object.keys(value).sort().map((k) => [k, value[k]])))
}

function sameEvent(a: DomainEvent, b: DomainEvent): boolean {
  return (
    a.seq === b.seq &&
    a.type === b.type &&
    a.at === b.at &&
    a.actorId === b.actorId &&
    a.caseId === b.caseId &&
    stable(a.payload) === stable(b.payload)
  )
}

function tryRestore(raw: string, seed: AppState): Session | null {
  let parsed: unknown
  try {
    parsed = JSON.parse(raw)
  } catch {
    return null
  }
  if (!isRecord(parsed) || parsed.schema !== SESSION_SCHEMA) return null
  const { events, mode, actingPersonaId, tourStep } = parsed
  if (!Array.isArray(events) || !events.every(isEventLike)) return null
  if (!events.every((e, i) => e.seq === i + 1)) return null
  if (mode !== 'guided' && mode !== 'explore') return null
  if (typeof actingPersonaId !== 'string' || !personaById(actingPersonaId)) return null
  const valueInputs = normalizeInputs(parsed.valueInputs)
  if (!valueInputs) return null
  const persona = actingPersonaId as PersonaId

  if (mode === 'explore') {
    try {
      return { state: replay(seed, events), mode, tourStep: null, actingPersonaId: persona, valueInputs }
    } catch {
      return null
    }
  }

  // Guided: the events must be a prefix of the scripted log; a partial step is dropped (D-08).
  if (typeof tourStep !== 'number' || !Number.isInteger(tourStep) || tourStep < 1 || tourStep > TOUR_STEP_COUNT) return null
  const script = applyAll(seed, scriptedCommands(TOUR_STEP_COUNT)).events
  if (events.length > script.length) return null
  if (!events.every((e, i) => sameEvent(e, script[i]!))) return null

  let complete = 0
  for (let n = 1; n <= TOUR_STEP_COUNT; n++) {
    if (cumulativeCommandCount(n) <= events.length) complete = n
  }
  const step = cumulativeCommandCount(tourStep - 1) <= events.length ? tourStep : complete + 1
  const keep = cumulativeCommandCount(step) <= events.length ? cumulativeCommandCount(step) : cumulativeCommandCount(step - 1)
  return { state: replay(seed, events.slice(0, keep)), mode, tourStep: step, actingPersonaId: persona, valueInputs }
}

/** Restores a saved session or falls back to the seed. Never throws. */
export function restoreSession(raw: string | null, seed: AppState): RestoreResult {
  if (raw === null) return { session: freshSession(seed), notice: null }
  const session = tryRestore(raw, seed)
  return session ? { session, notice: null } : { session: freshSession(seed), notice: RESTORE_NOTICE }
}
