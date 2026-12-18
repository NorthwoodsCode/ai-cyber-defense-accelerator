import { Printer } from 'lucide-react'
import { adoptionSentence } from '../../app/adoption'
import { formatHours, formatMoney, formatNumber, formatOf, formatPercent } from '../../app/format'
import { controlText, dutiesShort, shortDecision } from '../../app/ledger'
import { largestSwingSentence } from '../../app/pilot'
import { REPORT_LEDGER_NOTE } from '../../app/text'
import { useStore } from '../../app/useStore'
import { Page } from '../../components/Page'
import { SourceLinks } from '../../components/SourceLink'
import { formatDuration } from '../../domain/clock'
import { controlsThatActed, decisionRows, dutiesFor } from '../../domain/ledger'
import { assumptionSwing } from '../../domain/pilot'
import {
  actionableCount, awaitingApproval, closedAfterDue, closureOutcomes, overdueCount, sourceObservations, timeToClosure, verificationFailures, verifiedFixes,
} from '../../domain/metrics'
import { READINESS } from '../../domain/readiness'
import { adoptionToCover, computeValue, PRESET_LABELS, presetMatching } from '../../domain/value'

const FIRST_TO_EVIDENCE = ['CVP-02', 'CVP-03', 'CVP-06']

/** Spec §12.1: one page, derived from current state, printable. */
export function Report() {
  const { state, valueInputs } = useStore()
  const capacity = computeValue(valueInputs)
  const preset = presetMatching(valueInputs)
  const closed = state.cases.filter((c) => c.status === 'verified-closed')
  const closures = closureOutcomes(state)
  const requirements = READINESS.requirements.filter((r) => FIRST_TO_EVIDENCE.includes(r.id))
  const controls = controlsThatActed(state)

  return (
    <Page
      title="One-page summary"
      lead="Derived from the current state of this session. Fictional data."
      actions={
        <button type="button" className="button button--secondary" onClick={() => window.print()} data-testid="print">
          <Printer className="button__icon" aria-hidden="true" />
          Print
        </button>
      }
    >
      <article className="report" data-tour-target="report">
        <section>
          <h2>What this demonstrates</h2>
          <p>
            Findings from AI-assisted code review and a conventional scanner become owned, approved and independently verified remediation work, with a deterministic
            priority rule, a recorded human decision at every step, and no live AI or enterprise connection. Alongside it sits the list of provider requirements an
            organization would have to evidence before connecting a real capability.
          </p>
        </section>

        <section>
          <h2>Outcomes</h2>
          <dl className="facts facts--report" data-testid="report-outcomes">
            <div>
              <dt>Source observations</dt>
              <dd>{formatNumber(sourceObservations(state))}</dd>
            </div>
            <div>
              <dt>Actionable findings</dt>
              <dd>{formatNumber(actionableCount(state))}</dd>
            </div>
            <div>
              <dt>Awaiting approval</dt>
              <dd>{formatNumber(awaitingApproval(state))}</dd>
            </div>
            <div>
              <dt>Verified fixes</dt>
              <dd>{formatNumber(verifiedFixes(state))}</dd>
            </div>
            <div>
              <dt>Verification failures</dt>
              <dd>{formatNumber(verificationFailures(state))}</dd>
            </div>
            <div>
              <dt>Overdue</dt>
              <dd>{formatNumber(overdueCount(state))}</dd>
            </div>
            <div>
              <dt>Closed late</dt>
              <dd data-testid="report-closed-late">{closures.eligible === 0 ? 'No verified closures yet' : formatOf(closures.late, closures.eligible)}</dd>
            </div>
            <div>
              <dt>Time to verified closure</dt>
              <dd>
                {closed.length === 0
                  ? 'No case verified and closed yet'
                  : closed.map((c) => {
                      const t = timeToClosure(c, state.events)
                      const late = closedAfterDue(c)
                      return (
                        <span key={c.id} className="block">
                          {c.id}: {t === null ? 'n/a' : formatDuration(t)}
                          {late !== null && late > 0 && `, closed ${formatDuration(late)} after its target`}
                          {late !== null && late <= 0 && ', closed on time'}
                        </span>
                      )
                    })}
              </dd>
            </div>
          </dl>
        </section>

        <section>
          <h2>Decisions and controls</h2>
          {state.cases.length === 0 ? (
            <p data-testid="report-chains">No case opened yet.</p>
          ) : (
            <ul className="plain chains" data-testid="report-chains">
              {state.cases.map((c) => {
                const duties = dutiesShort(dutiesFor(state, c.id))
                return (
                  <li key={c.id}>
                    <strong>{c.id}</strong> ({c.findingId}): {decisionRows(state, c.id).map(shortDecision).join(' · ')}.{duties && ` ${duties}`}
                  </li>
                )
              })}
            </ul>
          )}
          <p className="chains__label">Controls that acted</p>
          {controls.length === 0 ? (
            <p data-testid="report-controls">No safeguard has left a trace yet.</p>
          ) : (
            <ul className="plain chains" data-testid="report-controls">
              {controls.map((c) => {
                const line = controlText(c)
                return (
                  <li key={c.seq}>
                    <strong>{line.title}.</strong> {line.text}
                  </li>
                )
              })}
            </ul>
          )}
          <p className="muted small">{REPORT_LEDGER_NOTE}</p>
        </section>

        <section>
          <h2>Readiness</h2>
          <p>
            The three provider items a real organization would most likely need to evidence first. Sources reviewed {READINESS.reviewedOn}.
          </p>
          <ul>
            {requirements.map((r) => (
              <li key={r.id}>
                <strong>{r.id}.</strong> {r.summary}{' '}
                <SourceLinks ids={r.sourceIds} short />
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2>Capacity</h2>
          <p data-testid="report-capacity">
            Assumptions: {preset ? `${PRESET_LABELS[preset]} preset` : 'edited'}; loaded rate {formatMoney(valueInputs.loadedRate)}/hour; tool cost{' '}
            {formatMoney(valueInputs.toolCost)} a year; maintenance {formatHours(valueInputs.maintenanceHours)} a year; setup {formatMoney(valueInputs.setupCost)} once.
            Rows: {valueInputs.rows.filter((r) => r.enabled).map((r) => `${r.label} (${formatPercent(r.adoption, 0)} adoption)`).join('; ') || 'none enabled'}.
          </p>
          <p>
            Hours a year <strong>{formatHours(capacity.hours)}</strong>; net <strong>{formatMoney(capacity.net)}</strong>; first year{' '}
            <strong>{formatMoney(capacity.firstYear)}</strong>; break-even <strong>{formatHours(capacity.breakEvenHours)}</strong> a year. Capacity equivalent, not cash savings.
          </p>
          <p data-testid="report-adoption">{adoptionSentence(adoptionToCover(valueInputs))}</p>
          <p data-testid="report-swing">{largestSwingSentence(assumptionSwing(valueInputs))}</p>
        </section>

        <section>
          <h2>Proposed next step</h2>
          <ol>
            <li>Inventory the security tools already in place and configure what already exists.</li>
            <li>Agree a narrow, authorized pilot with a named owner, approved users and a budget ceiling.</li>
            <li>Measure a baseline for triage, verification and access-review time.</li>
            <li>Review the results, then configure further, integrate further, or stop.</li>
          </ol>
        </section>

        <section>
          <h2>Limitations</h2>
          <p>Fictional data. Simulated actions. No live AI. Not an assessment of any organization and not affiliated with any provider.</p>
        </section>
      </article>
    </Page>
  )
}
