import { cumulativeCommandCount, TOUR_STEP_COUNT, type PulseTarget, type TourStep } from '../domain/tour'
import { FINISH, NEXT } from './text'

export type StepPhase = 'before' | 'partial' | 'done'

/**
 * Where step N stands, read off the event count alone: before its commands, part-way (a rejected scripted command
 * stopped the run), or done. Steps without commands are done on entry, so their button reads Next straight away.
 */
export function stepPhase(eventCount: number, step: number): StepPhase {
  const before = cumulativeCommandCount(step - 1)
  const after = cumulativeCommandCount(step)
  if (eventCount >= after) return 'done'
  return eventCount <= before ? 'before' : 'partial'
}

/** The step's action label until its commands ran, then Next; Finish on the last step (spec §9). */
export function primaryLabel(step: TourStep, done: boolean): string {
  if (!done) return step.buttonLabel
  return step.step >= TOUR_STEP_COUNT ? FINISH : NEXT
}

/** D-32: the control to pulse while the step's commands wait. */
export function pulseFor(step: TourStep, done: boolean): PulseTarget | null {
  return done ? null : step.pulseTarget
}

/** Where `Return to step` leads: the after-route once the commands ran, otherwise the step's route. */
export function returnTarget(step: TourStep, done: boolean): string {
  return done && step.afterRoute ? step.afterRoute : step.route
}

export function isOffRoute(pathname: string, step: TourStep): boolean {
  return pathname !== step.route && pathname !== step.afterRoute
}
