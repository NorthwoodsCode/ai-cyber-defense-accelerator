import { useEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router'
import { stepByNumber } from '../../domain/tour'
import { parseTourParam } from '../deepLink'
import { useStore } from '../useStore'

/**
 * D-36: the store reads `?tour=N` once at start-up, but a hash change in an open tab never reloads the document. This
 * watches the router location, enters the step, and then consumes the parameter by moving to the step's route, so
 * that leaving the tour later cannot re-enter it. Every link after start-up resets like a fresh load (D-14).
 */
export function TourDeepLink() {
  const { guided, tourStep, openDeepLink } = useStore()
  const location = useLocation()
  const navigate = useNavigate()
  const startup = useRef(true)
  useEffect(() => {
    const atStartup = startup.current
    startup.current = false
    const step = parseTourParam(`#${location.pathname}${location.search}`)
    if (step === null) return
    // At start-up the store initializer has already entered this very step (D-07).
    if (!(atStartup && guided && tourStep === step)) openDeepLink(step)
    navigate(stepByNumber(step).route, { replace: true })
  }, [location.pathname, location.search, guided, tourStep, openDeepLink, navigate])
  return null
}
