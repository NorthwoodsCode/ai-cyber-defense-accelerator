import { CircleCheck, CircleX, ClipboardCheck, FlaskConical, Timer, UserCheck, Wrench } from 'lucide-react'
import { useState } from 'react'
import { useParams } from 'react-router'
import { caseAnswer } from '../../app/caseQuestion'
import { intervalLabel } from '../../app/describe'
import { dutiesText } from '../../app/ledger'
import { LEDGER_NOTE } from '../../app/text'
import { useStore } from '../../app/useStore'
import { ActionButton } from '../../components/ActionButton'
import { Chip, PriorityChip, SeverityChip, SourceChip, StatusChip } from '../../components/Chip'
import { EmptyState } from '../../components/EmptyState'
import { LedgerTable } from '../../components/LedgerTable'
import { Page, Section } from '../../components/Page'
import { Timeline } from '../../components/Timeline'
import { formatDuration, formatScenarioTime, isOverdue } from '../../domain/clock'
import { decisionRows, dutiesFor } from '../../domain/ledger'
import { caseEvents, caseIntervals, closedAfterDue, timeToClosure } from '../../domain/metrics'
import { RESPONSE_TARGET_DAYS, whatWouldChange } from '../../domain/priority'
import { assetById, caseById, findingById, PERSONAS, personaName } from '../../domain/seed'
import { PLAN_V1, PLAN_V2 } from '../../domain/tour'
import type { Command, PersonaId, RemediationCase } from '../../domain/types'
import { SIMULATED_LABEL } from '../../domain/workflow'

export function CaseWorkbench() {
  const { id } = useParams()
  const { state } = useStore()
  const c = id ? caseById(state, id) : undefined
  if (!c) {
    return (
      <Page title="Case not found">
        <EmptyState
          title={`There is no case ${id ?? ''} in this session.`}
          text="Cases are opened from actionable findings and numbered in order: C-001, C-002 and so on."
          to="/findings"
          linkLabel="Go to the findings inbox"
        />
      </Page>
    )
  }
  return <Workbench key={c.id} c={c} />
}

function Workbench({ c }: { c: RemediationCase }) {
  const { state, actingPersonaId, send, reasons, epoch } = useStore()
  const finding = findingById(state, c.findingId)!
  const asset = assetById(state, c.assetId)!
  const engineers = PERSONAS.filter((p) => p.role === 'engineer')
  const [ownerId, setOwnerId] = useState<PersonaId>(engineers[0]?.id ?? 'jordan')
  const [action, setAction] = useState('')
  const [evidence, setEvidence] = useState('')
  const [rejectReason, setRejectReason] = useState('')
  const [error, setError] = useState<{ text: string; epoch: number } | null>(null)
  const shownError = error && error.epoch === epoch ? error.text : null

  const cmd = (type: Command['type'], payload: Command['payload'] = {}): Command => ({ type, actorId: actingPersonaId, caseId: c.id, payload })
  const first = (command: Command): string | null => reasons(command)[0] ?? null
  const run = (command: Command, after?: () => void) => {
    const r = send(command)
    setError(r.ok ? null : { text: r.reason, epoch })
    if (r.ok) after?.()
  }

  const assign = cmd('ASSIGN', { ownerId })
  const submit = cmd('SUBMIT_PLAN', { action, expectedEvidence: evidence })
  const approve = cmd('APPROVE_PLAN')
  const reject = cmd('REJECT_PLAN', { reason: rejectReason })
  const remediate = cmd('RECORD_REMEDIATION')
  const verify = cmd('RECORD_VERIFICATION')
  const close = cmd('CLOSE_CASE')

  const overdue = isOverdue(c, state.clock)
  const closure = timeToClosure(c, state.events)
  const late = closedAfterDue(c)
  const example = c.plan ? PLAN_V2 : PLAN_V1
  const asked = caseAnswer(c)
  const intervals = new Map(caseIntervals(state, c.id).map((i) => [i.seq, intervalLabel(i)]))
  const ledger = decisionRows(state, c.id)

  return (
    <Page
      title={`Case ${c.id}`}
      lead={
        <>
          <span className="id">{finding.id}</span> {finding.title} · {asset.name}, {c.lane}
        </>
      }
      actions={<StatusChip status={c.status} />}
      wide
    >
      {shownError && (
        <p className="action__reason action__reason--banner" role="alert">
          {shownError}
        </p>
      )}

      <section className="question" aria-labelledby="question-title" data-testid="case-question">
        <h2 className="question__label" id="question-title">
          The question this case answers
        </h2>
        <p className="question__text">{finding.question}</p>
        <dl className="question__lines">
          <div>
            <dt>Answer so far</dt>
            <dd data-testid="case-answer">{asked.answer}</dd>
          </div>
          <div>
            <dt>Next</dt>
            <dd data-testid="case-next">{asked.next}</dd>
          </div>
        </dl>
      </section>

      <div className="grid grid--2">
        <Section title="Asset and business context" id="context">
          <dl className="facts">
            <div>
              <dt>Asset</dt>
              <dd>{asset.name}</dd>
            </div>
            <div>
              <dt>Lane</dt>
              <dd>{asset.lane}</dd>
            </div>
            <div>
              <dt>Business process</dt>
              <dd>{asset.businessProcess}</dd>
            </div>
            <div>
              <dt>Exposure / criticality</dt>
              <dd>
                {asset.exposure} / {asset.criticality}
              </dd>
            </div>
            <div>
              <dt>Reported by</dt>
              <dd>
                <SourceChip source={finding.source} size="sm" /> at {formatScenarioTime(finding.observedAt)}
              </dd>
            </div>
          </dl>
          <p className="muted">{finding.summary}</p>
          <p className="muted small">Invented control gap. Not a vulnerability, not a CVE.</p>
        </Section>

        <Section title="Priority" id="priority" tourTarget="priority" aside={<span className="muted">Policy v2</span>}>
          <div className="pair">
            <div>
              <span className="facts__label">Source severity</span>
              <SeverityChip severity={finding.severity} />
            </div>
            <div>
              <span className="facts__label">Operational priority</span>
              <PriorityChip priority={c.decision.priority} provisional={c.decision.provisional} />
            </div>
          </div>
          <p>
            <strong>Rule {c.decision.ruleId}</strong>, {RESPONSE_TARGET_DAYS[c.decision.priority]}-day target.
          </p>
          <ul className="reasons">
            {c.decision.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
          {c.decision.missingContext.length > 0 && (
            <p>
              <strong>Missing context:</strong> {c.decision.missingContext.join(', ')}.
            </p>
          )}
          <p className="muted">
            <strong>What would change it:</strong> {whatWouldChange(finding, asset, c.decision)}
          </p>
          <dl className="facts">
            <div>
              <dt>Owner</dt>
              <dd>{c.ownerId ? personaName(c.ownerId) : <span className="muted">Not assigned</span>}</dd>
            </div>
            <div>
              <dt>Due</dt>
              <dd>
                {c.dueAt ? <time dateTime={c.dueAt}>{formatScenarioTime(c.dueAt)}</time> : <span className="muted">Set at assignment</span>}
                {overdue && <Chip tone="critical" icon={Timer} label="Overdue" size="sm" />}
              </dd>
            </div>
            {closure !== null && (
              <div>
                <dt>Time to verified closure</dt>
                <dd data-testid="time-to-closure">
                  {formatDuration(closure)}
                  {late !== null && late > 0 && <span className="muted"> · closed {formatDuration(late)} after the target</span>}
                  {late !== null && late <= 0 && <span className="muted"> · closed on time</span>}
                </dd>
              </div>
            )}
          </dl>
        </Section>
      </div>

      <div className="grid grid--2">
        <Section title="Owner and plan" id="plan" tourTarget="plan">
          <div className="control">
            <label htmlFor="owner-select" className="facts__label">
              Assign to an engineer
            </label>
            <div className="control__row">
              <select id="owner-select" value={ownerId} onChange={(e) => setOwnerId(e.target.value as PersonaId)} className="select">
                {engineers.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · Engineer
                  </option>
                ))}
              </select>
              <ActionButton onClick={() => run(assign)} reason={first(assign)} testId="assign">
                <UserCheck className="button__icon" aria-hidden="true" />
                Assign
              </ActionButton>
            </div>
          </div>

          {c.plan ? (
            <div className="plan" data-testid="current-plan" data-tour-target="current-plan">
              <p className="facts__label">
                Plan v{c.plan.version} by {personaName(c.plan.authorId)}, {formatScenarioTime(c.plan.submittedAt)}
              </p>
              <p>
                <strong>Action.</strong> {c.plan.action}
              </p>
              <p>
                <strong>Expected evidence.</strong> {c.plan.expectedEvidence}
              </p>
            </div>
          ) : (
            <p className="muted">No plan yet. The owner proposes an action and the evidence that would prove it.</p>
          )}

          {c.planHistory.length > 0 && (
            <details className="history">
              <summary>Plan history ({c.planHistory.length})</summary>
              <ol>
                {c.planHistory.map((p) => (
                  <li key={p.version}>
                    <strong>v{p.version}</strong> by {personaName(p.authorId)}, {formatScenarioTime(p.submittedAt)}: {p.action} <em>Evidence:</em> {p.expectedEvidence}
                  </li>
                ))}
              </ol>
            </details>
          )}

          <div className="control">
            <p className="facts__label">{c.plan ? `Revise the plan (becomes v${c.plan.version + 1}; voids the current approval)` : 'Propose plan v1'}</p>
            <label htmlFor="plan-action" className="small">
              Action
            </label>
            <textarea id="plan-action" className="textarea" rows={2} value={action} onChange={(e) => setAction(e.target.value)} />
            <label htmlFor="plan-evidence" className="small">
              Expected evidence
            </label>
            <textarea id="plan-evidence" className="textarea" rows={2} value={evidence} onChange={(e) => setEvidence(e.target.value)} />
            <div className="actions">
              <ActionButton
                onClick={() =>
                  run(submit, () => {
                    setAction('')
                    setEvidence('')
                  })
                }
                reason={first(submit)}
                pulse="submit-plan"
                testId="submit-plan"
              >
                <ClipboardCheck className="button__icon" aria-hidden="true" />
                Submit plan
              </ActionButton>
              <button
                type="button"
                className="button button--ghost button--sm"
                onClick={() => {
                  setAction(example.action)
                  setEvidence(example.expectedEvidence)
                }}
                data-testid="fill-example-plan"
              >
                Fill with example text
              </button>
            </div>
          </div>
        </Section>

        <Section title="Approval" id="approval" tourTarget="approval">
          {c.approval ? (
            <p data-testid="approval">
              <Chip tone="accent" icon={ClipboardCheck} label={`Approved v${c.approval.planVersion}`} size="sm" /> by {personaName(c.approval.approverId)},{' '}
              {formatScenarioTime(c.approval.at)}. Bound to plan version {c.approval.planVersion}.
            </p>
          ) : (
            <p className="muted" data-testid="approval">No approval on record{c.plan ? ` for v${c.plan.version}` : ''}. A reviewer who did not write the plan approves it.</p>
          )}
          <div className="actions">
            <ActionButton onClick={() => run(approve)} reason={first(approve)} pulse="approve-plan" testId="approve">
              <CircleCheck className="button__icon" aria-hidden="true" />
              Approve{c.plan ? ` v${c.plan.version}` : ''}
            </ActionButton>
          </div>
          <div className="control">
            <label htmlFor="reject-reason" className="small">
              Reason for rejection
            </label>
            <input id="reject-reason" className="input" value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} />
            <ActionButton onClick={() => run(reject, () => setRejectReason(''))} reason={first(reject)} variant="secondary" testId="reject">
              <CircleX className="button__icon" aria-hidden="true" />
              Reject plan
            </ActionButton>
          </div>
        </Section>
      </div>

      <Section title="Remediation and verification" id="verification" tourTarget="verification">
        <div className="actions">
          <ActionButton onClick={() => run(remediate)} reason={first(remediate)} pulse="record-remediation" testId="record-remediation">
            <Wrench className="button__icon" aria-hidden="true" />
            Record remediation
          </ActionButton>
          <span className="muted small">{SIMULATED_LABEL}</span>
        </div>
        {c.attempts.length === 0 ? (
          <p className="muted">No verification attempt yet. The result comes from the fixture, never from the verifier.</p>
        ) : (
          <table className="table table--cards" data-testid="attempts" data-tour-target="attempts">
            <thead>
              <tr>
                <th scope="col">Attempt</th>
                <th scope="col">Plan</th>
                <th scope="col">Result</th>
                <th scope="col">Expected</th>
                <th scope="col">Observed</th>
                <th scope="col">Verifier</th>
                <th scope="col">Provenance</th>
              </tr>
            </thead>
            <tbody>
              {c.attempts.map((a) => (
                <tr key={a.attempt}>
                  <td data-label="Attempt">{a.attempt}</td>
                  <td data-label="Plan">v{a.planVersion}</td>
                  <td data-label="Result">
                    {a.result === 'passed' ? (
                      <Chip tone="good" icon={CircleCheck} label="Passed" size="sm" />
                    ) : (
                      <Chip tone="critical" icon={CircleX} label="Failed" size="sm" />
                    )}
                  </td>
                  <td data-label="Expected">{a.expected}</td>
                  <td data-label="Observed">{a.observed}</td>
                  <td data-label="Verifier">
                    {personaName(a.verifierId)}, {formatScenarioTime(a.at)}
                  </td>
                  <td data-label="Provenance">
                    <Chip tone="neutral" icon={FlaskConical} label={a.provenance} size="sm" />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <div className="actions">
          <ActionButton onClick={() => run(verify)} reason={first(verify)} variant="secondary" testId="record-verification">
            <FlaskConical className="button__icon" aria-hidden="true" />
            Record verification
          </ActionButton>
          <ActionButton onClick={() => run(close)} reason={first(close)} testId="close-case">
            <CircleCheck className="button__icon" aria-hidden="true" />
            Close case
          </ActionButton>
        </div>
      </Section>

      <Section title="Who decided what" id="ledger">
        {ledger.length === 0 ? <p className="muted">No decision recorded for this case yet.</p> : <LedgerTable rows={ledger} />}
        <p className="ledger__duties" data-testid="duties">
          {dutiesText(dutiesFor(state, c.id))}
        </p>
        <p className="muted small">{LEDGER_NOTE}</p>
      </Section>

      <Section title="Event timeline" id="timeline">
        <Timeline events={caseEvents(state, c.id)} emptyText="No events for this case yet." showNote intervals={intervals} />
      </Section>
    </Page>
  )
}
