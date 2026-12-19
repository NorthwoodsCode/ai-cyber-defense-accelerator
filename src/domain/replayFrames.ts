/**
 * Replay frames (D-54). The state rebuilt after each prefix of the event log, through the same `apply` as the live
 * screens, so the About page can show how the figures came to be. Pure; a log the guards reject throws, as `replay` does.
 */
import { kpis, pipelineCounts, verificationFailures, type Kpis, type PipelineCounts } from './metrics'
import type { AppState, CaseStatus, DomainEvent } from './types'
import { apply } from './workflow'

export interface Frame {
  /** How many events are applied; 0 is the seed. */
  n: number
  /** The event that produced this frame; null for the seed. */
  event: DomainEvent | null
  clock: string
  kpis: Kpis
  pipeline: PipelineCounts
  verificationFailures: number
  caseStatuses: Array<{ id: string; status: CaseStatus }>
}

function frameOf(n: number, event: DomainEvent | null, state: AppState): Frame {
  return {
    n,
    event,
    clock: state.clock,
    kpis: kpis(state),
    pipeline: pipelineCounts(state),
    verificationFailures: verificationFailures(state),
    caseStatuses: state.cases.map((c) => ({ id: c.id, status: c.status })),
  }
}

/** One frame per prefix of `events`, the seed first. Event times are forced, as in `replay`. */
export function replayFrames(seed: AppState, events: readonly DomainEvent[]): Frame[] {
  const frames: Frame[] = [frameOf(0, null, seed)]
  let state = seed
  events.forEach((e, i) => {
    const r = apply(state, { type: e.type, actorId: e.actorId, caseId: e.caseId, payload: e.payload, at: e.at })
    if (!r.ok) throw new Error(`Event ${i + 1} (${e.type}) rejected: ${r.reason}`)
    state = r.state
    frames.push(frameOf(i + 1, e, state))
  })
  return frames
}

export interface CountChange<K extends string> {
  key: K
  from: number
  to: number
}

/** The counts that differ between two frames' figures, in the figures' own key order. */
export function changedCounts<T extends { [K in keyof T]: number }>(prev: T, next: T): Array<CountChange<Extract<keyof T, string>>> {
  const out: Array<CountChange<Extract<keyof T, string>>> = []
  for (const key of Object.keys(next) as Array<Extract<keyof T, string>>) {
    if (prev[key] !== next[key]) out.push({ key, from: prev[key], to: next[key] })
  }
  return out
}
