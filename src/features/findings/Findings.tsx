import { Merge } from 'lucide-react'
import { useId, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { formatNumber } from '../../app/format'
import { useStore } from '../../app/useStore'
import { ActionButton } from '../../components/ActionButton'
import { Chip, PriorityChip, SeverityChip, SourceChip, StatusChip } from '../../components/Chip'
import { Page, Section } from '../../components/Page'
import { formatScenarioTime } from '../../domain/clock'
import { duplicateKey, undecidedSuggestions } from '../../domain/dedupe'
import { actionableCount, caseForFinding, decisionFor, sourceObservations } from '../../domain/metrics'
import { PRIORITY_ORDER } from '../../domain/priority'
import { assetById, findingById, PERSONAS, SOURCE_LABELS } from '../../domain/seed'
import type { Command, Priority, SourceId } from '../../domain/types'
import { Audit } from './Audit'

type SourceFilter = 'all' | SourceId
type PriorityFilter = 'all' | Priority

/** Findings inbox (spec §4.2): six observations, filters, the duplicate suggestion, Open case with guard reasons. */
export function Findings() {
  const { state, actingPersonaId, send, reasons, guided, epoch } = useStore()
  const navigate = useNavigate()
  const [source, setSource] = useState<SourceFilter>('all')
  const [priority, setPriority] = useState<PriorityFilter>('all')
  const [error, setError] = useState<{ text: string; epoch: number } | null>(null)
  const shownError = error && error.epoch === epoch ? error.text : null
  const dupTitleId = useId()

  const suggestions = undecidedSuggestions(state)
  const rows = state.findings
    .map((f) => ({ finding: f, asset: assetById(state, f.assetId)!, decision: decisionFor(state, f), case: caseForFinding(state, f.id) }))
    .filter((r) => source === 'all' || r.finding.source === source)
    .filter((r) => priority === 'all' || r.decision.priority === priority)

  const run = (cmd: Command) => {
    const r = send(cmd)
    setError(r.ok ? null : { text: r.reason, epoch })
    return r
  }

  const openCase = (findingId: string) => {
    const r = run({ type: 'OPEN_CASE', actorId: actingPersonaId, caseId: null, payload: { findingId } })
    if (r.ok && r.event.caseId) navigate(`/cases/${r.event.caseId}`)
  }

  const firstReason = (cmd: Command): string | null => reasons(cmd)[0] ?? null
  const coordinatorName = PERSONAS.find((p) => p.role === 'coordinator')?.name ?? 'the coordinator'

  return (
    <Page
      title="Findings inbox"
      lead={`${formatNumber(sourceObservations(state))} source observations from two simulated tools, ${formatNumber(actionableCount(state))} actionable.`}
      wide
    >
      {suggestions.map((s) => {
        const keep = findingById(state, s.keepId)!
        const merged = findingById(state, s.mergedId)!
        const confirm: Command = { type: 'CONFIRM_DUPLICATE', actorId: actingPersonaId, caseId: null, payload: { keepId: s.keepId, mergedId: s.mergedId } }
        const reject: Command = { ...confirm, type: 'REJECT_DUPLICATE' }
        return (
          <section className="card card--highlight" key={`${s.keepId}-${s.mergedId}`} aria-labelledby={dupTitleId} data-testid="duplicate-suggestion" data-tour-target="duplicate">
            <div className="card__head">
              <h2 className="card__title" id={dupTitleId}>
                <Merge className="card__icon" aria-hidden="true" /> Possible duplicate: {s.keepId} and {s.mergedId}
              </h2>
              <Chip tone="warning" icon={Merge} label="Needs a decision" size="sm" />
            </div>
            <p>
              Both findings share <code>{duplicateKey(keep)}</code> (asset, rule and component) and come from different sources. Titles and severity are never
              compared. {keep.id} was observed first ({formatScenarioTime(keep.observedAt)}) and stays canonical; {merged.id} ({formatScenarioTime(merged.observedAt)}) would be
              merged into it. Both source records stay visible either way.
            </p>
            <div className="actions">
              <ActionButton onClick={() => run(confirm)} reason={firstReason(confirm)} pulse="confirm-duplicate" testId="confirm-duplicate">
                Confirm match
              </ActionButton>
              <ActionButton onClick={() => run(reject)} reason={firstReason(reject)} variant="secondary" testId="reject-duplicate">
                Reject
              </ActionButton>
            </div>
            {!guided && firstReason(confirm) && <p className="muted">Only {coordinatorName} (coordinator) decides duplicates. Switch persona in the status strip.</p>}
          </section>
        )
      })}

      <Section
        title="Observations"
        id="observations"
        tourTarget="observations"
        aside={
          <div className="filters" role="group" aria-label="Filters">
            <span className="filters__label">Source</span>
            {(['all', 'sim-ai-review', 'sim-scanner'] as SourceFilter[]).map((s) => (
              <button key={s} type="button" className={`filter${source === s ? ' filter--on' : ''}`} aria-pressed={source === s} onClick={() => setSource(s)}>
                {s === 'all' ? 'All' : SOURCE_LABELS[s]}
              </button>
            ))}
            <span className="filters__label">Priority</span>
            {(['all', ...PRIORITY_ORDER] as PriorityFilter[]).map((p) => (
              <button key={p} type="button" className={`filter${priority === p ? ' filter--on' : ''}`} aria-pressed={priority === p} onClick={() => setPriority(p)}>
                {p === 'all' ? 'All' : p}
              </button>
            ))}
          </div>
        }
      >
        {shownError && (
          <p className="action__reason" role="alert">
            {shownError}
          </p>
        )}
        {rows.length === 0 ? (
          <p className="muted">No observations match these filters. Clear a filter to see the rest.</p>
        ) : (
          <table className="table table--cards table--wide" data-testid="findings">
            <thead>
              <tr>
                <th scope="col">Finding</th>
                <th scope="col">Source</th>
                <th scope="col">Asset</th>
                <th scope="col">Severity</th>
                <th scope="col">Priority</th>
                <th scope="col">Observed</th>
                <th scope="col">Action</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(({ finding: f, asset, decision, case: c }) => {
                const open: Command = { type: 'OPEN_CASE', actorId: actingPersonaId, caseId: null, payload: { findingId: f.id } }
                return (
                  <tr key={f.id} data-finding={f.id} data-tour-target={`finding-${f.id}`} className={f.mergedInto ? 'row--merged' : undefined}>
                    <td data-label="Finding">
                      <span className="id">{f.id}</span> <strong>{f.title}</strong>
                      <p className="muted small">{f.summary}</p>
                      {f.mergedInto && <Chip tone="neutral" icon={Merge} label={`Merged into ${f.mergedInto}`} size="sm" />}
                    </td>
                    <td data-label="Source">
                      <SourceChip source={f.source} size="sm" />
                    </td>
                    <td data-label="Asset">
                      {asset.name}
                      <span className="muted"> · {asset.lane}</span>
                    </td>
                    <td data-label="Severity">
                      <SeverityChip severity={f.severity} />
                    </td>
                    <td data-label="Priority">
                      <PriorityChip priority={decision.priority} provisional={decision.provisional} />
                      <span className="muted small"> {decision.ruleId}</span>
                    </td>
                    <td data-label="Observed">
                      <time dateTime={f.observedAt}>{formatScenarioTime(f.observedAt)}</time>
                    </td>
                    <td data-label="Action">
                      {c ? (
                        <Link to={`/cases/${c.id}`} className="caselink">
                          {c.id} <StatusChip status={c.status} size="sm" />
                        </Link>
                      ) : f.mergedInto ? (
                        <span className="muted">Handled under {f.mergedInto}</span>
                      ) : (
                        <ActionButton onClick={() => openCase(f.id)} reason={firstReason(open)} pulse="open-case" variant="secondary" testId={`open-case-${f.id}`}>
                          Open case
                        </ActionButton>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </Section>

      <Audit />
    </Page>
  )
}
