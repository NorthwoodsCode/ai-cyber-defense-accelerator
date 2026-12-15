/**
 * The one place React meets the domain. Holds the session (state, mode, tour step, persona, value inputs),
 * routes every change through apply(), restores and persists `acda.v2`, honours the deep link (D-07, D-08, D-14),
 * and runs the guided tour's scripted steps (spec §4.3).
 */
import { useCallback, useEffect, useMemo, useReducer, useRef, type ReactNode } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { StoreContext } from './useStore'
import { createSeed, personaById } from '../domain/seed'
import { SESSION_KEY, freshSession, restoreSession, serializeSession, type Mode, type Session } from '../domain/session'
import { TOUR_STEP_COUNT, cumulativeCommandCount, stateBeforeStep, stepByNumber, type PulseTarget } from '../domain/tour'
import type { AppState, Command, Persona, PersonaId, Result } from '../domain/types'
import { PRESETS, type ValueInputs } from '../domain/value'
import { apply, guardReasons } from '../domain/workflow'
import { parseTourParam } from './deepLink'
import { GUIDED_HINT } from './text'
import { pulseFor, stepPhase } from './tourUi'

interface StoreState {
  session: Session
  notice: string | null
  /** Moves whenever the acting persona or the mode changes; screens drop stale rejection text when it does. */
  epoch: number
  /** The rail is locked while a step's commands run (D-08). */
  running: boolean
  /** Reason of a rejected scripted command. The run stops there; nothing is faked (§4.3). */
  stepError: string | null
  /** After step 11's Finish: the finale card. View state only, never persisted. */
  finale: boolean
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
  | { type: 'run-start' }
  | { type: 'run-end'; error: string | null }
  | { type: 'finale' }

const IDLE = { running: false, stepError: null, finale: false } as const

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
      return { session: freshSession(createSeed()), notice: null, epoch: s.epoch + 1, ...IDLE }
    case 'start-guided':
      return { session: guidedAt(1), notice: null, epoch: s.epoch + 1, ...IDLE }
    case 'enter-step':
      return { ...s, session: guidedAt(a.step, s.session.valueInputs), epoch: s.epoch + 1, ...IDLE }
    case 'deep-link':
      return { session: guidedAt(a.step), notice: null, epoch: s.epoch + 1, ...IDLE }
    case 'exit-tour':
      return { ...s, session: { ...s.session, mode: 'explore', tourStep: null }, epoch: s.epoch + 1, ...IDLE }
    case 'dismiss-notice':
      return { ...s, notice: null }
    case 'run-start':
      return { ...s, running: true, stepError: null }
    case 'run-end':
      return { ...s, running: false, stepError: a.error }
    case 'finale':
      return { ...s, finale: true, epoch: s.epoch + 1 }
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
  if (tour !== null) return { session: guidedAt(tour), notice: null, epoch: 0, ...IDLE }
  return { ...restoreSession(readStorage(), createSeed()), epoch: 0, ...IDLE }
}

function reducedMotion(): boolean {
  return typeof window.matchMedia === 'function' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))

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
  /** Guided demo: the current step's commands have all been applied (steps without commands count as done). */
  stepDone: boolean
  /** A step's commands are running; the rail is locked (D-08). */
  running: boolean
  stepError: string | null
  finale: boolean
  /** The control to pulse: the current step's target while its commands wait to run (D-32). */
  pulseTarget: PulseTarget | null
  /** Applies a command; the result carries the reason when rejected. Never throws. */
  send: (cmd: Command) => Result
  /** Why a control is disabled: the Guided hint, or every failing guard (first one is printed). */
  reasons: (cmd: Command) => string[]
  setPersona: (id: PersonaId) => void
  setValueInputs: (inputs: ValueInputs) => void
  resetDemo: () => void
  /** Seed, Guided mode, step 1. The caller navigates. */
  startGuided: () => void
  /** Step N in its before state and on its route (Back, dots, Next). */
  enterStep: (step: number) => void
  /** A `?tour=N` link reached without a reload: resets events, mode and value inputs like a fresh load (D-07, D-14, D-36). */
  openDeepLink: (step: number) => void
  exitTour: () => void
  dismissNotice: () => void
  /** The rail's primary button: runs the step's commands, or advances; Finish on step 11 opens the finale. */
  pressPrimary: () => void
  back: () => void
  goToStep: (step: number) => void
  /** Finale `Restart`: seed, step 1, overview. */
  restartTour: () => void
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [store, dispatch] = useReducer(reducer, undefined, init)
  const { session, notice, epoch, running, stepError, finale } = store
  const navigate = useNavigate()
  const location = useLocation()

  // The latest session for synchronous reads inside event handlers and the step runner.
  const latest = useRef(session)
  useEffect(() => {
    latest.current = session
  }, [session])
  const runningRef = useRef(false)
  const finaleRef = useRef(finale)
  const pathRef = useRef(location.pathname)
  useEffect(() => {
    finaleRef.current = finale
    pathRef.current = location.pathname
  }, [finale, location.pathname])
  // A run in flight belongs to one token. Reset, Start guided demo and a deep link replace the session underneath a
  // paused run, so they move the token and the run abandons itself at its next pause instead of applying commands
  // to the wrong state (D-33, D-08).
  const runToken = useRef(0)
  const cancelRun = useCallback(() => {
    runToken.current += 1
    runningRef.current = false
  }, [])

  // Persist after every change in Explore mode; in Guided mode at step boundaries, so a run in progress is not written (D-08).
  useEffect(() => {
    if (runningRef.current) return
    writeStorage(session)
  }, [session])

  const applyNow = useCallback((cmd: Command): Result => {
    const current = latest.current
    const result = apply(current.state, cmd)
    if (result.ok) {
      latest.current = { ...current, state: result.state }
      dispatch({ type: 'applied', state: result.state })
    }
    return result
  }, [])

  const send = useCallback(
    (cmd: Command): Result => {
      if (latest.current.mode === 'guided') return { ok: false, reason: GUIDED_HINT }
      return applyNow(cmd)
    },
    [applyNow],
  )

  const enterStep = useCallback(
    (step: number) => {
      if (runningRef.current) return
      dispatch({ type: 'enter-step', step })
      navigate(stepByNumber(step).route, { replace: true })
    },
    [navigate],
  )

  /**
   * Spec §4.3: the step's commands go through apply() in order, about 500 ms apart (instantly under reduced motion),
   * the acting persona switching before each command (D-33); a rejection shows its reason and stops. Then the after-route.
   */
  const runStep = useCallback(async () => {
    const current = latest.current
    if (runningRef.current || current.mode !== 'guided' || current.tourStep === null) return
    const step = stepByNumber(current.tourStep)
    const already = current.state.events.length - cumulativeCommandCount(step.step - 1)
    const token = runToken.current + 1
    runToken.current = token
    runningRef.current = true
    dispatch({ type: 'run-start' })
    const pause = reducedMotion() ? 0 : 500
    const onRoute = pathRef.current === step.route
    let error: string | null = null
    for (let i = Math.max(0, already); i < step.commands.length; i++) {
      const cmd = step.commands[i]!
      if (i > already && pause > 0) {
        await wait(pause)
        if (runToken.current !== token) return
      }
      if (latest.current.actingPersonaId !== cmd.actorId) {
        latest.current = { ...latest.current, actingPersonaId: cmd.actorId }
        dispatch({ type: 'persona', id: cmd.actorId })
      }
      const result = applyNow(cmd)
      if (!result.ok) {
        error = result.reason
        break
      }
    }
    // The after-route only when the viewer is still where the step started; a Nav click mid-run is theirs to keep.
    if (error === null && step.afterRoute && onRoute) navigate(step.afterRoute)
    runningRef.current = false
    dispatch({ type: 'run-end', error })
    writeStorage(latest.current)
  }, [applyNow, navigate])

  const pressPrimary = useCallback(() => {
    const current = latest.current
    if (runningRef.current || finaleRef.current || current.mode !== 'guided' || current.tourStep === null) return
    if (stepPhase(current.state.events.length, current.tourStep) !== 'done') {
      void runStep()
      return
    }
    if (current.tourStep >= TOUR_STEP_COUNT) {
      dispatch({ type: 'finale' })
      return
    }
    enterStep(current.tourStep + 1)
  }, [enterStep, runStep])

  const value = useMemo<Store>(() => {
    const persona = personaById(session.actingPersonaId) ?? { id: 'avery', name: 'Avery', role: 'coordinator' }
    const guided = session.mode === 'guided'
    const step = guided && session.tourStep !== null ? stepByNumber(session.tourStep) : null
    const stepDone = step ? stepPhase(session.state.events.length, step.step) === 'done' : false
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
      stepDone,
      running,
      stepError,
      finale,
      pulseTarget: step && !running && !finale ? pulseFor(step, stepDone) : null,
      send,
      reasons: (cmd) => (guided ? [GUIDED_HINT] : guardReasons(session.state, cmd)),
      setPersona: (id) => dispatch({ type: 'persona', id }),
      setValueInputs: (inputs) => dispatch({ type: 'value', inputs }),
      resetDemo: () => {
        cancelRun()
        dispatch({ type: 'reset' })
      },
      startGuided: () => {
        cancelRun()
        dispatch({ type: 'start-guided' })
      },
      enterStep,
      openDeepLink: (n) => {
        cancelRun()
        dispatch({ type: 'deep-link', step: n })
      },
      exitTour: () => {
        if (!runningRef.current) dispatch({ type: 'exit-tour' })
      },
      dismissNotice: () => dispatch({ type: 'dismiss-notice' }),
      pressPrimary,
      back: () => {
        const n = latest.current.tourStep
        if (n === null) return
        // From the finale, Back returns to step 11 (D-38); otherwise to the previous step.
        if (finale) enterStep(n)
        else if (n > 1) enterStep(n - 1)
      },
      goToStep: (n) => enterStep(n),
      restartTour: () => {
        cancelRun()
        dispatch({ type: 'start-guided' })
        navigate('/')
      },
    }
  }, [session, notice, epoch, running, stepError, finale, send, enterStep, pressPrimary, navigate, cancelRun])

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>
}
