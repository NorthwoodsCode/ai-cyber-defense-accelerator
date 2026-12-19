import { Link } from 'react-router'
import { auditHeadline, duplicateDecisionText, duplicateHeadline, notTriggeredText } from '../../app/audit'
import { AUDIT_NOTE, DUPLICATE_NOTE } from '../../app/text'
import { useStore } from '../../app/useStore'
import { PriorityChip } from '../../components/Chip'
import { Section } from '../../components/Page'
import { duplicateRows, policyAudit, RULES, rulesNotTriggered } from '../../domain/audit'
import { actionableCount, sourceObservations } from '../../domain/metrics'

/**
 * Policy audit and duplicate explainer (D-55): which §7.1 rule decided each actionable finding and how the suggested
 * pairs were decided. Reads selectors; dispatches nothing.
 */
export function Audit() {
  const { state } = useStore()
  const rows = policyAudit(state)
  const notTriggered = rulesNotTriggered(state)
  const pairs = duplicateRows(state)

  return (
    <>
      <Section title="Policy audit" id="policy-audit" aside={<span className="muted">Policy v2, spec §7.1, first matching rule</span>}>
        <details className="audit" data-testid="policy-audit">
          <summary>{auditHeadline(rows, notTriggered)}</summary>
          <table className="table table--cards table--wide audit__table">
            <thead>
              <tr>
                <th scope="col">Finding</th>
                <th scope="col">Asset</th>
                <th scope="col">Rule</th>
                <th scope="col">Priority</th>
                <th scope="col">Why</th>
                <th scope="col">What would change it</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.finding.id} data-finding={r.finding.id}>
                  <td data-label="Finding">
                    <span className="id">{r.finding.id}</span> {r.finding.title}
                    {r.caseId && (
                      <>
                        {' '}
                        <Link to={`/cases/${r.caseId}`} className="caselink">
                          {r.caseId}
                        </Link>
                      </>
                    )}
                  </td>
                  <td data-label="Asset">
                    {r.asset.name}
                    <span className="muted small audit__asset">
                      {r.asset.exposure}, {r.asset.criticality} criticality
                    </span>
                  </td>
                  <td data-label="Rule">
                    <strong>{r.decision.ruleId}</strong>
                    <span className="muted small"> {RULES.find((rule) => rule.id === r.decision.ruleId)!.condition}</span>
                  </td>
                  <td data-label="Priority">
                    <PriorityChip priority={r.decision.priority} provisional={r.decision.provisional} />
                  </td>
                  <td data-label="Why">
                    <ul className="audit__reasons">
                      {r.decision.reasons.map((reason) => (
                        <li key={reason}>{reason}</li>
                      ))}
                    </ul>
                  </td>
                  <td data-label="What would change it">{r.whatWouldChange}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="audit__footer" data-testid="rules-not-triggered">
            {notTriggeredText(notTriggered)}
          </p>
          <p className="muted small">{AUDIT_NOTE}</p>
        </details>
      </Section>

      <Section title="Duplicate correlation" id="duplicates" aside={<span className="muted">Spec §7.2: asset, rule and component, across sources</span>}>
        <details className="audit" data-testid="duplicate-rows">
          <summary>{duplicateHeadline(sourceObservations(state), actionableCount(state), pairs)}</summary>
          {pairs.length === 0 ? (
            <p className="muted">No two sources report the same asset, rule and component.</p>
          ) : (
            <table className="table table--cards audit__table">
              <thead>
                <tr>
                  <th scope="col">Pair</th>
                  <th scope="col">Match key</th>
                  <th scope="col">Decision</th>
                </tr>
              </thead>
              <tbody>
                {pairs.map((p) => (
                  <tr key={`${p.keepId}-${p.mergedId}`} data-pair={`${p.keepId}-${p.mergedId}`}>
                    <td data-label="Pair">
                      <span className="id">{p.keepId}</span> and <span className="id">{p.mergedId}</span>
                    </td>
                    <td data-label="Match key">
                      <code>{p.key}</code>
                    </td>
                    <td data-label="Decision">{duplicateDecisionText(p)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          <p className="muted small">{DUPLICATE_NOTE}</p>
        </details>
      </Section>
    </>
  )
}
