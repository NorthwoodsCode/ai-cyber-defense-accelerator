import { describe, expect, it } from 'vitest'
import { SEED_CLOCK } from '../src/domain/clock'
import { kpis, pipelineCounts, verificationFailures } from '../src/domain/metrics'
import { changedCounts, replayFrames } from '../src/domain/replayFrames'
import { createSeed } from '../src/domain/seed'
import { stateAfterStep, TOUR_STEP_COUNT } from '../src/domain/tour'
import { closed } from './helpers'

const finished = () => stateAfterStep(TOUR_STEP_COUNT)

describe('replay frames (D-54): the state rebuilt after each prefix of the event log', () => {
  it('gives one frame for the seed alone: nothing applied, the four KPIs and the pipeline of the seed', () => {
    const frames = replayFrames(createSeed(), [])
    expect(frames).toHaveLength(1)
    const f = frames[0]!
    expect(f.n).toBe(0)
    expect(f.event).toBeNull()
    expect(f.clock).toBe(SEED_CLOCK)
    expect(f.kpis).toEqual({ actionable: 6, awaitingApproval: 0, verifiedFixes: 0, overdue: 0 })
    expect(f.pipeline).toEqual({ observed: 6, actionable: 6, owned: 0, approved: 0, verified: 0 })
    expect(f.verificationFailures).toBe(0)
    expect(f.caseStatuses).toEqual([])
  })

  it('pins the finished guided demo: thirteen frames whose last equals the live selectors', () => {
    const end = finished()
    const frames = replayFrames(createSeed(), end.events)
    expect(frames).toHaveLength(end.events.length + 1)
    expect(frames).toHaveLength(13)
    const last = frames[12]!
    expect(last.kpis).toEqual(kpis(end))
    expect(last.pipeline).toEqual(pipelineCounts(end))
    expect(last.verificationFailures).toBe(verificationFailures(end))
    expect(last.caseStatuses).toEqual([{ id: 'C-001', status: 'verified-closed' }])
    expect(last.clock).toBe(end.clock)
    frames.slice(1).forEach((f, i) => {
      expect(f.n).toBe(i + 1)
      expect(f.event).toEqual(end.events[i])
      expect(f.clock).toBe(end.events[i]!.at)
    })
  })

  it('shows the story frame by frame: the merge, the plan, the approval, the failure, the overdue target, the closure', () => {
    const frames = replayFrames(createSeed(), finished().events)
    const at = (n: number) => frames[n]!
    expect(at(1).kpis.actionable).toBe(5)
    expect(at(1).caseStatuses).toEqual([])
    expect(at(2).caseStatuses).toEqual([{ id: 'C-001', status: 'needs-review' }])
    expect(at(3).pipeline.owned).toBe(1)
    expect(at(4).kpis.awaitingApproval).toBe(1)
    expect(at(5).kpis.awaitingApproval).toBe(0)
    expect(at(5).pipeline.approved).toBe(1)
    expect(at(6).kpis.overdue).toBe(0)
    expect(at(7).verificationFailures).toBe(1)
    expect(at(7).caseStatuses).toEqual([{ id: 'C-001', status: 'verification-failed' }])
    expect(at(7).kpis.overdue).toBe(1)
    expect(at(11).kpis.overdue).toBe(1)
    expect(at(11).kpis.verifiedFixes).toBe(0)
    expect(at(12).kpis).toEqual({ actionable: 5, awaitingApproval: 0, verifiedFixes: 1, overdue: 0 })
    expect(at(12).pipeline.verified).toBe(1)
  })

  it('lists only the counts that changed between two frames, in the selector order', () => {
    const frames = replayFrames(createSeed(), finished().events)
    expect(changedCounts(frames[0]!.kpis, frames[1]!.kpis)).toEqual([{ key: 'actionable', from: 6, to: 5 }])
    expect(changedCounts(frames[6]!.kpis, frames[7]!.kpis)).toEqual([{ key: 'overdue', from: 0, to: 1 }])
    expect(changedCounts(frames[11]!.kpis, frames[12]!.kpis)).toEqual([
      { key: 'verifiedFixes', from: 0, to: 1 },
      { key: 'overdue', from: 1, to: 0 },
    ])
    expect(changedCounts(frames[2]!.pipeline, frames[3]!.pipeline)).toEqual([{ key: 'owned', from: 0, to: 1 }])
    expect(changedCounts(frames[9]!.kpis, frames[10]!.kpis)).toEqual([])
  })

  it('works over an Explore log with the plus-30-minutes clock and leaves its inputs untouched', () => {
    const s = closed()
    const seed = createSeed()
    const seedBefore = JSON.stringify(seed)
    const eventsBefore = JSON.stringify(s.events)
    const frames = replayFrames(seed, s.events)
    expect(frames).toHaveLength(13)
    expect(frames[12]!.caseStatuses).toEqual([{ id: 'C-001', status: 'verified-closed' }])
    expect(frames[12]!.kpis.overdue).toBe(0)
    expect(frames[1]!.clock).toBe('2027-01-11T09:30:00Z')
    expect(frames[2]!.clock).toBe('2027-01-11T10:00:00Z')
    expect(JSON.stringify(seed)).toBe(seedBefore)
    expect(JSON.stringify(s.events)).toBe(eventsBefore)
  })

  it('treats a log the guards reject as corrupt, like replay', () => {
    const end = finished()
    const bad = end.events.map((e) => (e.seq === 5 ? { ...e, actorId: 'jordan' as const } : e))
    expect(() => replayFrames(createSeed(), bad)).toThrow(/rejected/)
  })
})
