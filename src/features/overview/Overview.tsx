import { CircleCheck, Hourglass, Inbox, Play, Timer } from 'lucide-react'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { formatHours, formatMoney, formatNumber, formatOf } from '../../app/format'
import { useStore } from '../../app/useStore'
import { START_GUIDED } from '../../app/text'
import { Chip, PriorityChip, SeverityChip, SourceChip, StatusChip } from '../../components/Chip'
import { ConfirmDialog } from '../../components/ConfirmDialog'
import { KpiCard } from '../../components/KpiCard'
import { Page, Section } from '../../components/Page'
import { PipelineFlow } from '../../components/PipelineFlow'
import { PriorityChart } from '../../components/PriorityChart'
import { SegmentedBar } from '../../components/SegmentedBar'
import { Timeline } from '../../components/Timeline'
import { formatScenarioTime } from '../../domain/clock'
import { closureOutcomes, kpis, overdueCases, pipelineCounts, priorityDistribution, priorityQueue, sourceObservations } from '../../domain/metrics'
import { assessedCount, READINESS, READINESS_STATUS_LABELS } from '../../domain/readiness'
import { computeValue } from '../../domain/value'
import { WorkInMotion } from './WorkInMotion'

/** The showcase dashboard (D-27). Every figure comes from metrics.ts or value.ts. */
export function Overview() {
  const { state, valueInputs, hasExploreEvents, startGuided, guided, tourStep, stepDone } = useStore()
  const navigate = useNavigate()
  const [confirmStart, setConfirmStart] = useState(false)

  const k = kpis(state)
  const observations = sourceObservations(state)
  const closures = closureOutcomes(state)
  const pipeline = pipelineCounts(state)
  const distribution = priorityDistribution(state)
  const queue = priorityQueue(state)
  const overdue = overdueCases(state)
  const capacity = computeValue(valueInputs)
  const requirementCount = READINESS.requirements.length

  const start = () => {
    if (hasExploreEvents) setConfirmStart(true)
    else begin()
  }
  const begin = () => {
    setConfirmStart(false)
    startGuided()
    navigate('/')
  }

  const maxRowHours = Math.max(1, ...capacity.rows.map((r) => Math.abs(r.hours)))

  return (
    <Page
      title="Overview"
      lead="How findings from two simulated tools become owned, approved and verified remediation work."
      actions={
        <button type="button" className="button button--lg" onClick={start} data-testid="start-guided">
          <Play className="button__icon" aria-hidden="true" />
          {START_GUIDED}
        </button>
      }
      wide
    >
      <section className="kpis" aria-label="Key figures">
        <KpiCard
          label="Actionable findings"
          value={k.actionable}
          icon={Inbox}
          tone="accent"
          testId="kpi-actionable"
          footer={<span className="kpi__hint">of {formatNumber(observations)} source observations</span>}
        />
        <KpiCard
          label="Awaiting approval"
          value={k.awaitingApproval}
          icon={Hourglass}
          tone={k.awaitingApproval > 0 ? 'warning' : 'neutral'}
          testId="kpi-awaiting"
          footer={<Chip tone={k.awaitingApproval > 0 ? 'warning' : 'neutral'} icon={Hourglass} label={k.awaitingApproval > 0 ? 'Reviewer needed' : 'Nothing pending'} size="sm" />}
        />
        <KpiCard
          label="Verified fixes"
          value={k.verifiedFixes}
          icon={CircleCheck}
          tone={k.verifiedFixes > 0 ? 'good' : 'neutral'}
          testId="kpi-verified"
          footer={<Chip tone={k.verifiedFixes > 0 ? 'good' : 'neutral'} icon={CircleCheck} label={k.verifiedFixes > 0 ? 'Closed after a passed check' : 'None closed yet'} size="sm" />}
        />
        <KpiCard
          label="Overdue"
          value={k.overdue}
          icon={Timer}
          tone={k.overdue > 0 ? 'critical' : 'neutral'}
          testId="kpi-overdue"
          footer={
            <>
              {overdue[0] ? (
                <Chip tone="critical" icon={Timer} label={`${overdue[0].id} due ${formatScenarioTime(overdue[0].dueAt ?? state.clock)}`} size="sm" />
              ) : (
                <Chip tone="neutral" icon={Timer} label="Nothing past its target" size="sm" />
              )}
              <span className="kpi__hint" data-testid="kpi-closed-late">
                {closures.eligible === 0 ? 'Closed late: no verified closures yet' : `Closed late: ${formatOf(closures.late, closures.eligible)}`}
              </span>
            </>
          }
        />
      </section>

      <Section title="Pipeline" id="pipeline" tourTarget="pipeline" aside={<span className="muted">observed → actionable → owned → approved → verified</span>}>
        <PipelineFlow counts={pipeline} sweep={guided && tourStep === 8 && stepDone} />
      </Section>

      <WorkInMotion />

      <div className="grid grid--2">
        <Section title="Actionable findings by priority" id="priority-chart" aside={<span className="muted">Policy v2, first matching rule</span>}>
          <PriorityChart counts={distribution} />
        </Section>
        <Section title="Recent activity" id="activity" aside={<span className="muted">{formatNumber(state.events.length)} events</span>}>
          <Timeline events={state.events.slice(-6)} newestFirst emptyText="Nothing has happened yet. Confirm the duplicate in Findings, or start the guided demo." />
        </Section>
      </div>

      <Section title="Priority queue" id="queue" aside={<Link to="/findings">Open the findings inbox</Link>}>
        <table className="table table--cards table--wide" data-testid="queue">
          <thead>
            <tr>
              <th scope="col">Priority</th>
              <th scope="col">Finding</th>
              <th scope="col">Asset</th>
              <th scope="col">Severity</th>
              <th scope="col">Source</th>
              <th scope="col">Case</th>
            </tr>
          </thead>
          <tbody>
            {queue.map((q) => (
              <tr key={q.finding.id}>
                <td data-label="Priority">
                  <PriorityChip priority={q.decision.priority} provisional={q.decision.provisional} />
                </td>
                <td data-label="Finding">
                  <span className="id">{q.finding.id}</span> {q.finding.title}
                </td>
                <td data-label="Asset">
                  {q.asset.name}
                  <span className="muted"> · {q.asset.lane}</span>
                </td>
                <td data-label="Severity">
                  <SeverityChip severity={q.finding.severity} />
                </td>
                <td data-label="Source">
                  <SourceChip source={q.finding.source} size="sm" />
                </td>
                <td data-label="Case">
                  {q.case ? (
                    <Link to={`/cases/${q.case.id}`} className="caselink">
                      {q.case.id} <StatusChip status={q.case.status} size="sm" />
                    </Link>
                  ) : (
                    <span className="muted">No case</span>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <div className="grid grid--2">
        <Section title="Adoption readiness" id="readiness-teaser" aside={<Link to="/readiness">Open the checklist</Link>}>
          <p className="teaser__figure">
            <strong>{formatOf(assessedCount(false), requirementCount)}</strong> provider requirements assessed
          </p>
          <SegmentedBar
            ariaLabel={`${formatNumber(requirementCount)} provider requirements, all ${READINESS_STATUS_LABELS[READINESS.defaultStatus].toLowerCase()}`}
            segments={[{ label: READINESS_STATUS_LABELS[READINESS.defaultStatus], value: requirementCount, tone: 'neutral' }]}
          />
          <ul className="legend">
            <li>
              <span className="legend__swatch legend__swatch--neutral" aria-hidden="true" />
              {READINESS_STATUS_LABELS[READINESS.defaultStatus]}: {formatNumber(requirementCount)}
            </li>
          </ul>
          <p className="muted">
            {formatNumber(READINESS.requirements.length)} provider requirements and {formatNumber(READINESS.controls.length)} internal controls, each with a source reviewed on {READINESS.reviewedOn}. Nothing here has been assessed; a real pilot would work through this list.
          </p>
        </Section>
        <Section title="Capacity model" id="capacity-teaser" aside={<Link to="/value">Edit the assumptions</Link>}>
          <p className="teaser__figure">
            <strong>{formatHours(capacity.hours)}</strong> a year, net <strong>{formatMoney(capacity.net)}</strong>
          </p>
          <ul className="minibars" aria-label="Hours a year by work type">
            {capacity.rows.map((r) => (
              <li key={r.id} className="minibars__row">
                <span className="minibars__label">{r.label}</span>
                <span className="minibars__track">
                  <span className={`minibars__bar${r.hours < 0 ? ' minibars__bar--negative' : ''}`} style={{ width: `${(Math.abs(r.hours) / maxRowHours) * 100}%` }} />
                </span>
                <span className="minibars__value">{formatHours(r.hours)}</span>
              </li>
            ))}
          </ul>
          <p className="muted">
            Break-even {formatHours(capacity.breakEvenHours)} a year at the current assumptions. Capacity equivalent, not cash savings.
          </p>
        </Section>
      </div>

      <ConfirmDialog
        open={confirmStart}
        title="Start the guided demo?"
        confirmLabel="Start"
        onCancel={() => setConfirmStart(false)}
        onConfirm={begin}
      >
        <p>The guided demo starts from the seed scenario. The {formatNumber(state.events.length)} events from your Explore session will be discarded.</p>
      </ConfirmDialog>
    </Page>
  )
}
