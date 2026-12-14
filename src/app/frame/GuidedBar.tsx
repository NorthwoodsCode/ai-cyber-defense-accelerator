import { Play } from 'lucide-react'
import { useEffect, useRef } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { stepByNumber, TOUR_STEP_COUNT } from '../../domain/tour'
import { useStore } from '../useStore'
import { EXIT_TOUR, RETURN_TO_STEP } from '../text'

/**
 * Guided-mode shell (D-23): mode indicator, step title, Exit tour, Return to step. Entering a step navigates to its
 * route. The full rail with narration, Back, dots and the step runner arrives in M3.
 */
export function GuidedBar() {
  const { guided, tourStep, exitTour } = useStore()
  const navigate = useNavigate()
  const location = useLocation()
  const lastEntered = useRef<number | null>(null)

  const step = guided && tourStep !== null ? stepByNumber(tourStep) : null

  useEffect(() => {
    if (!step) {
      lastEntered.current = null
      return
    }
    if (lastEntered.current === step.step) return
    lastEntered.current = step.step
    if (location.pathname !== step.route) navigate(step.route, { replace: true })
  }, [step, location.pathname, navigate])

  if (!step) return null
  const offRoute = location.pathname !== step.route && location.pathname !== step.afterRoute

  return (
    <div className="guided" role="region" aria-label="Guided demo" data-tour-step={step.step}>
      <Play className="guided__icon" aria-hidden="true" />
      <p className="guided__text">
        <strong>Guided demo</strong> · Step {step.step} of {TOUR_STEP_COUNT}: {step.title}
      </p>
      <div className="guided__actions">
        {offRoute && (
          <Link to={step.route} className="button button--secondary button--sm">
            {RETURN_TO_STEP}
          </Link>
        )}
        <button type="button" className="button button--sm" onClick={exitTour} data-testid="exit-tour">
          {EXIT_TOUR}
        </button>
      </div>
    </div>
  )
}
