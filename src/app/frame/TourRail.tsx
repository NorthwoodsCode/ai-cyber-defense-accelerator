import { ChevronLeft, ChevronRight, Compass, ExternalLink, Lightbulb, Play, RotateCcw, Sparkles } from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { useCountBetween, useReducedMotion } from '../../components/motion'
import { formatScenarioTime } from '../../domain/clock'
import { TOUR_STEP_COUNT, TOUR_STEPS, stepByNumber } from '../../domain/tour'
import { describeEvent } from '../describe'
import { formatNumber } from '../format'
import { describeKeyFlags, describeKeyTarget, tourKeyAction } from '../keys'
import { REPO_URL } from '../site'
import { BACK, EXIT_TOUR, EXPLORE_FREELY, FINALE_TEXT, FINALE_TITLE, RESTART, RETURN_TO_STEP, ROLE_LABELS, VIEW_SOURCE } from '../text'
import {
  FINALE_TARGET, finaleFigures, isOffRoute, primaryLabel, progressRatio, returnTarget, stepDeltas, stepPhase, targetFor, targetSelector, TOUR_MOTION,
  type TourDelta,
} from '../tourUi'
import { useStore } from '../useStore'
import { TourSpotlight } from './TourSpotlight'

const WIDE = '(min-width: 1024px)'
const REDUCE = '(prefers-reduced-motion: reduce)'
const LOG_LINES = 5

/** One line of the what-changed strip: old figure, arrow, new figure (counting up when it is a count and motion is on). */
function DeltaLine({ delta, motion }: { delta: TourDelta; motion: boolean }) {
  const numeric = typeof delta.to === 'number'
  const shown = useCountBetween(typeof delta.from === 'number' ? delta.from : numeric ? (delta.to as number) : 0, numeric ? (delta.to as number) : 0, TOUR_MOTION.countUpMs, motion && delta.countUp)
  return (
    <li>
      <span>{delta.label}</span>
      <span className="rail__delta">
        {delta.from !== null && (
          <>
            <span className="rail__delta-from">{typeof delta.from === 'number' ? formatNumber(delta.from) : delta.from}</span>
            <span className="rail__delta-arrow" aria-hidden="true">
              →
            </span>
            <span className="visually-hidden"> to </span>
          </>
        )}
        <span>{numeric ? formatNumber(shown) : delta.to}</span>
      </span>
    </li>
  )
}

function describeDelta(d: TourDelta): string {
  const to = typeof d.to === 'number' ? formatNumber(d.to) : d.to
  if (d.from === null) return `${d.label} ${to}`
  return `${d.label} ${typeof d.from === 'number' ? formatNumber(d.from) : d.from} to ${to}`
}

/**
 * Tour rail (spec §4.3): side panel at 1024 px and wider, bottom sheet below. `N / 11`, title, narration, acting
 * persona, Back, one primary button, step dots, Exit tour, Return to step. The finale card follows step 11.
 * Keyboard per D-08: →/Space press the primary button, ← goes back, Esc exits; ignored while typing, in a dialog,
 * or while the rail is locked; Space stands down when a button has focus so nothing fires twice.
 * D-47 adds the spotlight over the step's target, a what-changed strip read off the selectors, the event log, a
 * progress track, the Dim page and Motion switches, and the finale's figures. None of it dispatches a command.
 */
export function TourRail() {
  const { guided, tourStep, state, running, stepError, finale, persona, pressPrimary, back, goToStep, exitTour, restartTour } = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  const reduced = useReducedMotion()

  // Presentation choices for this tab (D-47): dim on where there is room and motion is allowed, motion on unless the
  // system asks otherwise. Neither is persisted; neither touches the session.
  const [dim, setDim] = useState(() => window.matchMedia(WIDE).matches && !window.matchMedia(REDUCE).matches)
  const [motion, setMotion] = useState(() => !window.matchMedia(REDUCE).matches)
  const motionOn = motion && !reduced
  useEffect(() => {
    if (!guided) return
    document.documentElement.dataset.tourMotion = motionOn ? 'on' : 'off'
    return () => {
      delete document.documentElement.dataset.tourMotion
    }
  }, [guided, motionOn])

  const handlers = useRef({ pressPrimary, back, exitTour, running, finale })
  useEffect(() => {
    handlers.current = { pressPrimary, back, exitTour, running, finale }
  })
  useEffect(() => {
    if (!guided) return
    const onKey = (e: KeyboardEvent) => {
      const action = tourKeyAction(e.key, describeKeyTarget(e.target), handlers.current.running, describeKeyFlags(e, handlers.current.finale))
      if (action === null) return
      e.preventDefault()
      if (action === 'primary') handlers.current.pressPrimary()
      else if (action === 'back') handlers.current.back()
      else handlers.current.exitTour()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [guided])

  // The rail's buttons are disabled while a step runs, which drops keyboard focus to the body; hand it back to the
  // primary button when the run ends so the next → or Space lands where the viewer left it.
  const primaryRef = useRef<HTMLButtonElement>(null)
  const wasRunning = useRef(false)
  useEffect(() => {
    if (wasRunning.current && !running && document.activeElement === document.body) primaryRef.current?.focus()
    wasRunning.current = running
  }, [running])

  const step = guided && tourStep !== null ? stepByNumber(tourStep) : null
  const done = step ? stepPhase(state.events.length, step.step) === 'done' : false
  const deltas = useMemo(() => (step && done ? stepDeltas(step.step) : []), [step, done])

  if (!guided || step === null) return null

  const switches = (
    <div className="rail__switches">
      <button
        type="button"
        role="switch"
        aria-checked={dim}
        className={`button button--ghost button--sm switch${dim ? ' switch--on' : ''}`}
        onClick={() => setDim((v) => !v)}
        data-testid="tour-dim"
      >
        <Lightbulb className="button__icon" aria-hidden="true" />
        Dim page
      </button>
      <button
        type="button"
        role="switch"
        aria-checked={motionOn}
        className={`button button--ghost button--sm switch${motionOn ? ' switch--on' : ''}`}
        onClick={() => setMotion((v) => !v)}
        disabled={reduced}
        aria-describedby={reduced ? 'tour-motion-reason' : undefined}
        data-testid="tour-motion"
      >
        <Sparkles className="button__icon" aria-hidden="true" />
        Motion
      </button>
      {reduced && (
        <p className="rail__switch-note muted small" id="tour-motion-reason">
          Motion is off because your system asks for reduced motion.
        </p>
      )}
    </div>
  )

  if (finale) {
    const figures = finaleFigures(state)
    return (
      <>
        <TourSpotlight selector={targetSelector(FINALE_TARGET)} targetKey={FINALE_TARGET.key} lookupKey="finale" dim={dim} motion={motionOn} critical={false} finale />
        <aside className="rail rail--finale" role="region" aria-label="Guided demo" data-tour-finale="true" data-tour-settled="true">
          <div className="rail__head">
            <span className="rail__count">
              <Play className="rail__icon" aria-hidden="true" />
              <span aria-hidden="true">
                {TOUR_STEP_COUNT} / {TOUR_STEP_COUNT}
              </span>
              <span className="visually-hidden" role="status">
                Tour complete: {FINALE_TITLE}
              </span>
            </span>
          </div>
          <h2 className="rail__title">{FINALE_TITLE}</h2>
          <p className="rail__narration">{FINALE_TEXT}</p>
          <ul className="rail__stats" aria-label="Outcome of this run" data-testid="tour-stats">
            {figures.map((f) => (
              <li key={f.label} className="rail__stat">
                <span className="rail__stat-value">{f.value}</span>
                <span className="rail__stat-label">{f.label}</span>
              </li>
            ))}
          </ul>
          <p className="rail__labels muted small">Simulated actions · Fictional data · No live AI</p>
          <div className="rail__actions rail__actions--stack">
            <button
              type="button"
              className="button"
              onClick={() => {
                exitTour()
                navigate('/')
              }}
              data-testid="tour-explore"
            >
              <Compass className="button__icon" aria-hidden="true" />
              {EXPLORE_FREELY}
            </button>
            <button type="button" className="button button--secondary" onClick={restartTour} data-testid="tour-restart">
              <RotateCcw className="button__icon" aria-hidden="true" />
              {RESTART}
            </button>
            <a className="button button--ghost" href={REPO_URL} rel="noopener noreferrer" data-testid="tour-source">
              <ExternalLink className="button__icon" aria-hidden="true" />
              {VIEW_SOURCE}
            </a>
          </div>
          {switches}
        </aside>
      </>
    )
  }

  const label = primaryLabel(step, done)
  const offRoute = isOffRoute(location.pathname, step)
  const target = targetFor(step, done)
  const lookupKey = `${step.step}:${done ? 'done' : 'before'}`
  const recent = state.events.slice(-LOG_LINES)
  const status = `Step ${step.step} of ${TOUR_STEP_COUNT}: ${step.title}${deltas.length ? `. ${deltas.map(describeDelta).join('. ')}.` : ''}`

  return (
    <>
      <TourSpotlight
        selector={targetSelector(target)}
        targetKey={target.key}
        lookupKey={lookupKey}
        dim={dim}
        motion={motionOn}
        critical={step.step === 6 && done}
        finale={false}
      />
      <aside className="rail" role="region" aria-label="Guided demo" data-tour-step={step.step} data-tour-settled={running ? 'false' : 'true'} aria-busy={running}>
        <div className="rail__head">
          <span className="rail__count">
            <Play className="rail__icon" aria-hidden="true" />
            <span aria-hidden="true">
              {step.step} / {TOUR_STEP_COUNT}
            </span>
            <span className="visually-hidden" role="status">
              {status}
            </span>
          </span>
          <button type="button" className="button button--ghost button--sm" onClick={exitTour} disabled={running} data-testid="exit-tour">
            {EXIT_TOUR}
          </button>
        </div>
        <h2 className="rail__title">{step.title}</h2>
        <p className="rail__narration">{step.narration}</p>
        <p className="rail__persona">
          Acting as <strong>{persona.name}</strong>, {ROLE_LABELS[persona.role] ?? persona.role}
        </p>
        {stepError && (
          <p className="action__reason action__reason--banner" role="alert" data-testid="tour-error">
            {stepError}
          </p>
        )}
        {offRoute && (
          <Link to={returnTarget(step, done)} className="button button--secondary button--sm" data-testid="tour-return">
            {RETURN_TO_STEP}
          </Link>
        )}
        {deltas.length > 0 && (
          <ul className="rail__strip" aria-label="What changed" data-testid="tour-strip">
            {deltas.map((d) => (
              <DeltaLine key={`${lookupKey}-${d.label}`} delta={d} motion={motionOn} />
            ))}
          </ul>
        )}
        <div className="rail__actions">
          <button type="button" className="button button--secondary" onClick={back} disabled={running || step.step === 1} data-testid="tour-back">
            <ChevronLeft className="button__icon" aria-hidden="true" />
            {BACK}
          </button>
          <button type="button" className="button rail__primary" onClick={pressPrimary} disabled={running} ref={primaryRef} data-testid="tour-primary">
            {label}
            <ChevronRight className="button__icon" aria-hidden="true" />
          </button>
        </div>
        <div className="rail__track" aria-hidden="true">
          <span className="rail__track-fill" style={{ transform: `scaleX(${progressRatio(step.step)})` }} />
        </div>
        <ol className="rail__dots" aria-label="Steps">
          {TOUR_STEPS.map((s) => (
            <li key={s.step}>
              <button
                type="button"
                className={`rail__dot${s.step < step.step ? ' rail__dot--done' : ''}`}
                aria-label={`Step ${s.step}: ${s.title}`}
                aria-current={s.step === step.step ? 'step' : undefined}
                onClick={() => goToStep(s.step)}
                disabled={running}
                data-testid={`tour-dot-${s.step}`}
              />
            </li>
          ))}
        </ol>
        {recent.length > 0 && (
          <div className="rail__log" role="log" aria-live="off" aria-label="Latest events" data-testid="tour-log">
            <ol>
              {recent.map((e) => (
                <li key={e.seq}>
                  <time dateTime={e.at}>{formatScenarioTime(e.at)}</time> · {describeEvent(e).text}
                </li>
              ))}
            </ol>
          </div>
        )}
        {switches}
      </aside>
    </>
  )
}
