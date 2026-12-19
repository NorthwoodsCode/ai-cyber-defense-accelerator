import { useMemo, useState } from 'react'
import { describeEvent } from '../../app/describe'
import { formatCount, formatNumber } from '../../app/format'
import { REPLAY_NOTE, ROLE_LABELS } from '../../app/text'
import { useStore } from '../../app/useStore'
import { StatusChip } from '../../components/Chip'
import { formatScenarioTime } from '../../domain/clock'
import { sourceCount, type Kpis, type PipelineCounts } from '../../domain/metrics'
import { changedCounts, replayFrames } from '../../domain/replayFrames'
import { createSeed, personaById, personaName } from '../../domain/seed'
import { stateAfterStep, TOUR_STEP_COUNT } from '../../domain/tour'

type Source = 'session' | 'tour'

/** A slider position, valid only for the log length it was set on; a log that grows or shrinks returns the slider to the end. */
interface Position {
  n: number
  last: number
}

const seed = createSeed()
const toolCount = sourceCount(seed)

const KPI_LABELS: Record<keyof Kpis, string> = {
  actionable: 'Actionable findings',
  awaitingApproval: 'Awaiting approval',
  verifiedFixes: 'Verified fixes',
  overdue: 'Overdue',
}

const PIPELINE_LABELS: Record<keyof PipelineCounts, string> = {
  observed: 'Observed',
  actionable: 'Actionable',
  owned: 'Owned',
  approved: 'Approved',
  verified: 'Verified',
}

/**
 * Replay the scenario (D-54): a slider over the frames of a log, this session's or the finished guided demo's. Reads
 * and derives only; nothing here dispatches a command.
 */
export function Replay() {
  const { state } = useStore()
  const sessionFrames = useMemo(() => replayFrames(seed, state.events), [state.events])
  const tourFrames = useMemo(() => replayFrames(seed, stateAfterStep(TOUR_STEP_COUNT).events), [])
  const [chosen, setChosen] = useState<Source | null>(null)
  const [position, setPosition] = useState<Position | null>(null)

  /** An empty session log always shows the demo, whatever was chosen before Reset emptied it. */
  const source: Source = state.events.length === 0 ? 'tour' : (chosen ?? 'session')
  const frames = source === 'session' ? sessionFrames : tourFrames
  const last = frames.length - 1
  const n = position && position.last === last ? position.n : last
  const frame = frames[n]!
  const previous = n > 0 ? frames[n - 1]! : null
  const kpiChanges = previous ? changedCounts(previous.kpis, frame.kpis) : []
  const failureChange = previous && previous.verificationFailures !== frame.verificationFailures ? previous.verificationFailures : null
  const readout = n === 0 ? `Seed, before any event · ${formatScenarioTime(frame.clock)}` : `After event ${formatNumber(n)} of ${formatNumber(last)} · ${formatScenarioTime(frame.clock)}`
  const actor = frame.event ? personaById(frame.event.actorId) : undefined
  const described = frame.event ? describeEvent(frame.event) : null

  const choose = (s: Source) => {
    setChosen(s)
    setPosition(null)
  }

  return (
    <div className="replay" data-testid="replay">
      <div className="replay__sources" role="group" aria-label="Event log to replay">
        <button
          type="button"
          className={`button button--secondary button--sm${source === 'session' ? ' button--on' : ''}`}
          aria-pressed={source === 'session'}
          disabled={state.events.length === 0}
          onClick={() => choose('session')}
          data-testid="replay-source-session"
        >
          This session · {formatCount(state.events.length, 'event')}
        </button>
        <button
          type="button"
          className={`button button--secondary button--sm${source === 'tour' ? ' button--on' : ''}`}
          aria-pressed={source === 'tour'}
          onClick={() => choose('tour')}
          data-testid="replay-source-tour"
        >
          The finished guided demo · {formatCount(tourFrames.length - 1, 'event')}
        </button>
      </div>

      <div className="field">
        <div className="field__row">
          <label htmlFor="replay-range" className="field__label">
            Events applied
          </label>
          <output htmlFor="replay-range" className="field__value" data-testid="replay-readout">
            {readout}
          </output>
        </div>
        <input
          id="replay-range"
          type="range"
          min={0}
          max={last}
          step={1}
          value={n}
          aria-valuetext={readout}
          onChange={(e) => setPosition({ n: Number(e.target.value), last })}
          className="field__range"
          data-testid="replay-range"
        />
      </div>

      <p className="replay__event" data-testid="replay-event">
        {frame.event ? (
          <>
            {described!.text}
            {actor && (
              <span className="muted">
                {' '}
                · {personaName(actor.id)}, {ROLE_LABELS[actor.role]}
              </span>
            )}
            {described!.note && <span className="muted"> · {described!.note}</span>}
          </>
        ) : (
          `Seed: ${formatNumber(frame.pipeline.observed)} observations from ${formatCount(toolCount, 'simulated tool')}, no case, nothing decided yet.`
        )}
      </p>

      <dl className="facts facts--tight replay__kpis" data-testid="replay-kpis">
        {(Object.keys(KPI_LABELS) as Array<keyof Kpis>).map((key) => {
          const change = kpiChanges.find((c) => c.key === key)
          return (
            <div key={key}>
              <dt>{KPI_LABELS[key]}</dt>
              <dd data-testid={`replay-kpi-${key}`}>
                {formatNumber(frame.kpis[key])}
                {change && <span className="replay__delta muted"> (was {formatNumber(change.from)})</span>}
              </dd>
            </div>
          )
        })}
        <div>
          <dt>Verification failures</dt>
          <dd data-testid="replay-kpi-failures">
            {formatNumber(frame.verificationFailures)}
            {failureChange !== null && <span className="replay__delta muted"> (was {formatNumber(failureChange)})</span>}
          </dd>
        </div>
      </dl>

      <p className="replay__pipeline muted" data-testid="replay-pipeline">
        {(Object.keys(PIPELINE_LABELS) as Array<keyof PipelineCounts>).map((key) => `${PIPELINE_LABELS[key]} ${formatNumber(frame.pipeline[key])}`).join(' · ')}
      </p>

      <p className="replay__cases" data-testid="replay-cases">
        {frame.caseStatuses.length === 0 ? (
          <span className="muted">No case yet.</span>
        ) : (
          frame.caseStatuses.map((c) => (
            <span key={c.id} className="replay__case">
              <span className="id">{c.id}</span> <StatusChip status={c.status} size="sm" />
            </span>
          ))
        )}
      </p>

      <p className="muted small">{REPLAY_NOTE}</p>
    </div>
  )
}
