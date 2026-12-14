/**
 * The one place React meets the domain. Holds the session (state, mode, tour step, persona, value inputs),
 * routes every change through apply(), restores and persists `acda.v2`, and honours the deep link (D-07, D-08, D-14).
 */
import { useCallback, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { StoreContext } from './useStore'
import { createSeed, personaById } from '../domain/seed'
import { SESSION_KEY, freshSession, restoreSession, serializeSession, type Mode, type Session } from '../domain/session'
import { stateBeforeStep, stepByNumber } from '../domain/tour'
import type { AppState, Command, Persona, PersonaId, Result } from '../domain/types'
import { PRESETS, type ValueInputs } from '../domain/value'
import { apply, guardReasons } from '../domain/workflow'
import { parseTourParam } from './deepLink'
import { GUIDED_HINT } from './text'

interface StoreState {
  session: Session
  notice: string | null
  /** Moves whenever the acting persona or the mode changes; screens drop stale rejection text when it does. */
  epoch: number
}

type Action =
  | { type: 'applied'; state: AppState }
  | { type: 'persona'; id: PersonaId }
  | { type: 'value'; inputs: ValueInputs }
  | { type: 'reset' }
  | { type: 'start-guided' }
  | { type: 'enter-step'; step: number }
  | { type: 'deep-link'; step: number }
  | { type: 'exit-tour' }
  | { type: 'dismiss-notice' }

/** Step N in its before state: steps 1 to N−1 replayed, the step's first actor acting (D-33). */
function guidedAt(step: number, valueInputs: ValueInputs = PRESETS.base): Session {
  return {
    state: stateBeforeStep(step),
    mode: 'guided',
    tourStep: step,
    actingPersonaId: stepByNumber(step).actingPersonaId,
    valueInputs,
  }
}

function reducer(s: StoreState, a: Action): StoreState {
  switch (a.type) {
    case 'applied':
      return { ...s, session: { ...s.session, state: a.state } }
    case 'persona':
      return { ...s, session: { ...s.session, actingPersonaId: a.id }, epoch: s.epoch + 1 }
    case 'value':
      return { ...s, session: { ...s.session, valueInputs: a.inputs } }
    case 'reset':
      return { session: freshSession(createSeed()), notice: null, epoch: s.epoch + 1 }
    case 'start-guided':
      return { session: guidedAt(1), notice: null, epoch: s.epoch + 1 }
    case 'enter-step':
      return { ...s, session: guidedAt(a.step, s.session.valueInputs), epoch: s.epoch + 1 }
    case 'deep-link':
      return { session: guidedAt(a.step), notice: null, epoch: s.epoch + 1 }
    case 'exit-tour':
      return { ...s, session: { ...s.session, mode: 'explore', tourStep: null }, epoch: s.epoch + 1 }
    case 'dismiss-notice':
      return { ...s, notice: null }
  }
}

function readStorage(): string | null {
  try {
    return window.sessionStorage.getItem(SESSION_KEY)
  } catch {
    return null
  }
}

function writeStorage(session: Session): void {
  try {
    window.sessionStorage.setItem(SESSION_KEY, serializeSession(session))
  } catch {
    // Storage unavailable (private mode, quota). The demo still works for this tab.
  }
}

function init(): StoreState {
  const tour = parseTourParam(window.location.hash)
  if (tour !== null) return { session: guidedAt(tour), notice: null, epoch: 0 }
  return { ...restoreSession(readStorage(), createSeed()), epoch: 0 }
}

export interface Store {
  state: AppState
  mode: Mode
  guided: boolean
  tourStep: number | null
  actingPersonaId: PersonaId
  persona: Persona
  valueInputs: ValueInputs
  notice: string | null
  /** Changes whenever the acting persona or the mode changes. A screen that remembers a rejection keeps it only for the epoch it happened in. */
  epoch: number
  /** True when Explore-mode events exist, so `Start guided demo` must confirm first (§4.3). */
  hasExploreEvents: boolean
  /** Applies a command; the result carries the reason when rejected. Never throws. */
  send: (cmd: Command) => Result
  /** Why a control is disabled: the Guided hint, or every failing guard (first one is printed). */
  reasons: (cmd: Command) => string[]
  setPersona: (id: PersonaId) => void
  setValueInputs: (inputs: ValueInputs) => void
  resetDemo: () => void
  startGuided: () => void
  enterStep: (step: number) => void
  /** A `?tour=N` link reached without a reload: resets events, mode and value inputs like a fresh load (D-07, D-14, D-36). */
  openDeepLink: (step: number) => void
  exitTour: () => void
  dismissNotice: () => void
}


export function StoreProvider({ children }: { children: ReactNode }) {
  const [store, dispatch] = useReducer(reducer, undefined, init)
  const { session, notice, epoch } = store

  // The latest session for synchronous reads inside event handlers.
  const latest = useRef(session)
  useEffect(() => {
    latest.current = session
  }, [session])

  // Persist after every change (D-08). In Guided mode no command runs outside a step, so every write is a boundary.
  useEffect(() => {
    writeStorage(session)
  }, [session])

  const send = useCallback((cmd: Command): Result => {
    const current = latest.current
    if (current.mode === 'guided') return { ok: false, reason: GUIDED_HINT }
    const result = apply(current.state, cmd)
    if (result.ok) {
      latest.current = { ...current, state: result.state }
      dispatch({ type: 'applied', state: result.state })
    }
    return result
  }, [])

  const value = useMemo<Store>(() => {
    const persona = personaById(session.actingPersonaId) ?? { id: 'avery', name: 'Avery', role: 'coordinator' }
    const guided = session.mode === 'guided'
    return {
      state: session.state,
      mode: session.mode,
      guided,
      tourStep: session.tourStep,
      actingPersonaId: session.actingPersonaId,
      persona,
      epoch,
      valueInputs: session.valueInputs,
      notice,
      hasExploreEvents: session.mode === 'explore' && session.state.events.length > 0,
      send,
      reasons: (cmd) => (guided ? [GUIDED_HINT] : guardReasons(session.state, cmd)),
      setPersona: (id) => dispatch({ type: 'persona', id }),
      setValueInputs: (inputs) => dispatch({ type: 'value', inputs }),
      resetDemo: () => dispatch({ type: 'reset' }),
      startGuided: () => dispatch({ type: 'start-guided' }),
      enterStep: (step) => dispatch({ type: 'enter-step', step }),
      openDeepLink: (step) => dispatch({ type: 'deep-link', step }),
      exitTour: () => dispatch({ type: 'exit-tour' }),
      dismissNotice: () => dispatch({ type: 'dismiss-notice' }),
    }
  }, [session, notice, epoch, send])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
