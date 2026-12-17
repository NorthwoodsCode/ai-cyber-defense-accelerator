import { formatDuration } from '../domain/clock'
import { actionableCount, awaitingApproval, closedAfterDue, closureOutcomes, overdueCount, pipelineCounts, timeToClosure, verificationFailures, verifiedFixes } from '../domain/metrics'
import { cumulativeCommandCount, stateAfterStep, stateBeforeStep, stepByNumber, TOUR_STEP_COUNT, type PulseTarget, type TourStep } from '../domain/tour'
import type { AppState } from '../domain/types'
import { formatNumber, formatOf } from './format'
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

/* ---- Spotlight layer (D-47). Pure: the rail and the overlay read these; nothing here touches the DOM or dispatches. ---- */

/** Tour-only motion, in milliseconds, pinned to the stylesheet by tests/tourfx.test.ts. One-shot; none of it loops. */
export const TOUR_MOTION = { glideMs: 450, connectorMs: 350, countUpMs: 600, sweepMs: 900, finaleMs: 900, mountWaitMs: 1500 } as const

/** The pulse ring (D-32) runs this many cycles, then rests as a solid ring (WCAG 2.2.2). */
export const PULSE_CYCLES = 3
/** How far the ring sits outside its target, in CSS pixels, before the viewport clamps it. */
export const SPOTLIGHT_PAD = 8

/** Where the spotlight lands: the element carrying this `data-tour-target` value. */
export interface TargetSpec {
  key: string
}

const target = (key: string): TargetSpec => ({ key })

/** The finding the script opens at step 3, read off its OPEN_CASE command so the row it frames cannot drift from the script. */
function openedFinding(): string {
  const open = stepByNumber(3).commands.find((c) => c.type === 'OPEN_CASE')
  const id = open?.payload.findingId
  if (typeof id !== 'string') throw new Error('Step 3 opens no finding')
  return id
}

/** Per step: the thing to look at before its commands run (the control to press) and the result once they ran. */
const TARGETS: Record<number, { before: TargetSpec; done: TargetSpec }> = {
  1: { before: target('pipeline'), done: target('pipeline') },
  2: { before: target('duplicate'), done: target('observations') },
  3: { before: target(`finding-${openedFinding()}`), done: target('priority') },
  4: { before: target('plan'), done: target('current-plan') },
  5: { before: target('approval'), done: target('approval') },
  6: { before: target('verification'), done: target('attempts') },
  7: { before: target('plan'), done: target('approval') },
  8: { before: target('verification'), done: target('pipeline') },
  9: { before: target('requirements'), done: target('requirements') },
  10: { before: target('shared'), done: target('shared') },
  11: { before: target('report'), done: target('report') },
}

/** After Finish the spotlight widens to the whole page and fades. */
export const FINALE_TARGET: TargetSpec = target('main')

export function targetFor(step: TourStep, done: boolean): TargetSpec {
  const t = TARGETS[step.step]
  if (!t) throw new RangeError(`No spotlight target for step ${step.step}`)
  return done ? t.done : t.before
}

/** The CSS selector for a target. */
export function targetSelector(spec: TargetSpec): string {
  return `[data-tour-target="${spec.key}"]`
}

/** One moved figure: `from` is null when there was nothing before (a first plan, a duration that did not exist). */
export interface TourDelta {
  label: string
  from: number | string | null
  to: number | string
  /** Numbers count up in the strip; versions and durations do not. */
  countUp: boolean
}

/** The strip shows at most this many lines, so the rail still fits a phone. */
export const MAX_DELTAS = 5

interface Snapshot {
  numbers: Array<{ label: string; value: number; countUp: boolean }>
  /** Figures shown as text: durations and the closed-late line. Empty until they exist. */
  durations: Array<{ label: string; value: string }>
}

function snapshot(state: AppState): Snapshot {
  const pipeline = pipelineCounts(state)
  // The story's case: the verified-closed one once it exists, else the first (the tour opens exactly one; D-48).
  const c = state.cases.find((x) => x.status === 'verified-closed') ?? state.cases[0] ?? null
  const closure = c ? timeToClosure(c, state.events) : null
  const late = c ? closedAfterDue(c) : null
  const outcomes = closureOutcomes(state)
  return {
    numbers: [
      { label: 'Actionable findings', value: actionableCount(state), countUp: true },
      { label: 'Owned cases', value: pipeline.owned, countUp: true },
      { label: 'Awaiting approval', value: awaitingApproval(state), countUp: true },
      { label: 'Approved cases', value: pipeline.approved, countUp: true },
      { label: 'Plan version', value: c?.plan?.version ?? 0, countUp: false },
      { label: 'Verification failures', value: verificationFailures(state), countUp: true },
      { label: 'Verified fixes', value: verifiedFixes(state), countUp: true },
      { label: 'Overdue', value: overdueCount(state), countUp: true },
    ],
    durations: [
      { label: 'Time to verified closure', value: closure === null ? '' : formatDuration(closure) },
      { label: 'Closed after target', value: late === null ? '' : formatDuration(late) },
      { label: 'Closed late', value: outcomes.eligible === 0 ? '' : formatOf(outcomes.late, outcomes.eligible) },
    ],
  }
}

/**
 * What step N's commands changed, read off the selectors over the script's before and after states: the figures
 * that moved, in a fixed order, then the durations that came into being, then the event count, capped at MAX_DELTAS.
 */
export function stepDeltas(n: number): TourDelta[] {
  const step = stepByNumber(n)
  if (step.commands.length === 0) return []
  const before = stateBeforeStep(n)
  const after = stateAfterStep(n)
  const a = snapshot(before)
  const b = snapshot(after)
  const out: TourDelta[] = []
  a.numbers.forEach((x, i) => {
    const y = b.numbers[i]!
    if (x.value === y.value) return
    const first = x.label === 'Plan version' && x.value === 0
    out.push({ label: x.label, from: first ? null : x.value, to: y.value, countUp: x.countUp })
  })
  a.durations.forEach((x, i) => {
    const y = b.durations[i]!
    if (x.value === y.value) return
    out.push({ label: x.label, from: x.value === '' ? null : x.value, to: y.value, countUp: false })
  })
  out.push({ label: 'Events recorded', from: before.events.length, to: after.events.length, countUp: true })
  return out.slice(0, MAX_DELTAS)
}

/** The finale card's figures, from the same selectors the report uses. */
export function finaleFigures(state: AppState): Array<{ label: string; value: string }> {
  const s = snapshot(state)
  const pick = (label: string) => s.numbers.find((x) => x.label === label)?.value ?? 0
  return [
    { label: 'Verified fixes', value: formatNumber(pick('Verified fixes')) },
    { label: 'Verification failures', value: formatNumber(pick('Verification failures')) },
    { label: 'Time to verified closure', value: s.durations[0]!.value || 'n/a' },
    { label: 'Closed after target', value: s.durations[1]!.value || 'n/a' },
    { label: 'Closed late', value: s.durations[2]!.value || 'n/a' },
    { label: 'Events recorded', value: formatNumber(state.events.length) },
  ]
}

export interface Box {
  top: number
  left: number
  width: number
  height: number
}

/** The cutout: the target's box plus `pad` on every side, clamped to the viewport. */
export function padBox(b: Box, pad: number, viewportW: number, viewportH: number): Box {
  const left = Math.max(0, b.left - pad)
  const top = Math.max(0, b.top - pad)
  const right = Math.min(viewportW, b.left + b.width + pad)
  const bottom = Math.min(viewportH, b.top + b.height + pad)
  return { top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top) }
}

/** The connector: one cubic from the rail's edge to the target, with both handles at the horizontal midpoint. */
export function connectorPath(from: { x: number; y: number }, to: { x: number; y: number }): string {
  const mx = (from.x + to.x) / 2
  return `M${from.x} ${from.y} C${mx} ${from.y}, ${mx} ${to.y}, ${to.x} ${to.y}`
}

/**
 * How far the window should scroll so the target sits in the middle of the part of the viewport the bottom sheet
 * leaves free (WCAG 2.4.11). Zero when it is already fully visible with the margin; a taller target aligns its top.
 */
export function scrollDeltaFor(targetBox: Box, viewportH: number, insetBottom: number, margin = 16): number {
  const free = viewportH - insetBottom
  const fits = targetBox.top >= margin && targetBox.top + targetBox.height <= free - margin
  if (fits) return 0
  const desiredTop = targetBox.height + 2 * margin > free ? margin : (free - targetBox.height) / 2
  return targetBox.top - desiredTop
}

/** The progress track's fill: 0 on step 1, 1 on the last step. */
export function progressRatio(step: number): number {
  return (step - 1) / (TOUR_STEP_COUNT - 1)
}
