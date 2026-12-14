import { CalendarPlus, Clock, Compass, Play, RotateCcw } from 'lucide-react'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { formatScenarioTime } from '../../domain/clock'
import { useStore } from '../useStore'
import { ADVANCE_DAY, GUIDED_HINT, RESET_DEMO } from '../text'
import { PersonaSwitcher } from './PersonaSwitcher'

/** Spec §4.1: scenario clock, mode, acting persona, Reset demo with confirmation; §4.4: +1 day. */
export function StatusStrip() {
  const { state, guided, send, actingPersonaId, resetDemo, epoch } = useStore()
  const navigate = useNavigate()
  const [confirmReset, setConfirmReset] = useState(false)
  const [advanceError, setAdvanceError] = useState<{ text: string; epoch: number } | null>(null)
  const shownAdvanceError = advanceError && advanceError.epoch === epoch ? advanceError.text : null

  const advance = () => {
    const r = send({ type: 'ADVANCE_CLOCK', actorId: actingPersonaId, caseId: null, payload: {} })
    setAdvanceError(r.ok ? null : { text: r.reason, epoch })
  }

  return (
    <div className="strip" role="region" aria-label="Session status">
      <div className="strip__group strip__group--clock">
        <Clock className="strip__icon" aria-hidden="true" />
        <span className="strip__label">Scenario time</span>
        <time className="strip__clock" dateTime={state.clock} data-testid="clock">
          {formatScenarioTime(state.clock)}
        </time>
        <button
          type="button"
          className="button button--ghost button--sm"
          onClick={advance}
          disabled={guided}
          title={guided ? GUIDED_HINT : 'Advance the scenario clock one day'}
          data-testid="advance-day"
        >
          <CalendarPlus className="button__icon" aria-hidden="true" />
          {ADVANCE_DAY}
        </button>
        {shownAdvanceError && <span className="action__reason">{shownAdvanceError}</span>}
      </div>

      <div className="strip__group strip__group--mode">
        {guided ? <Play className="strip__icon" aria-hidden="true" /> : <Compass className="strip__icon" aria-hidden="true" />}
        <span className="strip__label">Mode</span>
        <span className={`mode mode--${guided ? 'guided' : 'explore'}`} data-testid="mode">
          {guided ? 'Guided' : 'Explore'}
        </span>
      </div>

      <div className="strip__group strip__group--persona">
        <PersonaSwitcher />
      </div>

      <div className="strip__group strip__group--reset">
        <button type="button" className="button button--ghost button--sm" onClick={() => setConfirmReset(true)} data-testid="reset-demo">
          <RotateCcw className="button__icon" aria-hidden="true" />
          {RESET_DEMO}
        </button>
      </div>

      <ConfirmDialog
        open={confirmReset}
        title="Reset the demo?"
        confirmLabel="Reset"
        onCancel={() => setConfirmReset(false)}
        onConfirm={() => {
          setConfirmReset(false)
          resetDemo()
          navigate('/')
        }}
      >
        <p>This discards every event from this session, returns to Explore mode and restores the Base capacity assumptions.</p>
      </ConfirmDialog>
    </div>
  )
}
