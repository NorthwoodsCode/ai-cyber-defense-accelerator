import { ChevronLeft, ChevronRight, Compass, ExternalLink, Play, RotateCcw } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { TOUR_STEP_COUNT, TOUR_STEPS, stepByNumber } from '../../domain/tour'
import { describeKeyFlags, describeKeyTarget, tourKeyAction } from '../keys'
import { REPO_URL } from '../site'
import { BACK, EXIT_TOUR, EXPLORE_FREELY, FINALE_TEXT, FINALE_TITLE, RESTART, RETURN_TO_STEP, ROLE_LABELS, VIEW_SOURCE } from '../text'
import { isOffRoute, primaryLabel, returnTarget, stepPhase } from '../tourUi'
import { useStore } from '../useStore'

/**
 * Tour rail (spec §4.3): side panel at 1024 px and wider, bottom sheet below. `N / 11`, title, narration, acting
 * persona, Back, one primary button, step dots, Exit tour, Return to step. The finale card follows step 11.
 * Keyboard per D-08: →/Space press the primary button, ← goes back, Esc exits; ignored while typing, in a dialog,
 * or while the rail is locked; Space stands down when a button has focus so nothing fires twice.
 */
export function TourRail() {
  const { guided, tourStep, state, running, stepError, finale, persona, pressPrimary, back, goToStep, exitTour, restartTour } = useStore()
  const location = useLocation()
  const navigate = useNavigate()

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

  if (!guided || tourStep === null) return null

  if (finale) {
    return (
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
      </aside>
    )
  }

  const step = stepByNumber(tourStep)
  const done = stepPhase(state.events.length, tourStep) === 'done'
  const label = primaryLabel(step, done)
  const offRoute = isOffRoute(location.pathname, step)

  return (
    <aside className="rail" role="region" aria-label="Guided demo" data-tour-step={step.step} data-tour-settled={running ? 'false' : 'true'} aria-busy={running}>
      <div className="rail__head">
        <span className="rail__count">
          <Play className="rail__icon" aria-hidden="true" />
          <span aria-hidden="true">
            {step.step} / {TOUR_STEP_COUNT}
          </span>
          <span className="visually-hidden" role="status">
            Step {step.step} of {TOUR_STEP_COUNT}: {step.title}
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
    </aside>
  )
}
