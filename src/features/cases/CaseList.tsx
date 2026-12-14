import { Link } from 'react-router'
import { formatNumber } from '../../app/format'
import { useStore } from '../../app/useStore'
import { PriorityChip, StatusChip } from '../../components/Chip'
import { EmptyState } from '../../components/EmptyState'
import { Page, Section } from '../../components/Page'
import { formatScenarioTime, isOverdue } from '../../domain/clock'
import { findingById, personaName } from '../../domain/seed'

/** Case index for the Cases tab (D-35). The workbench itself is /cases/:id. */
export function CaseList() {
  const { state } = useStore()
  return (
    <Page title="Cases" lead={`${formatNumber(state.cases.length)} remediation cases opened in this session.`} wide>
      {state.cases.length === 0 ? (
        <EmptyState
          title="No case has been opened yet."
          text="A case starts from an actionable finding. Confirm or reject the duplicate suggestion, then open a case as the coordinator."
          to="/findings"
          linkLabel="Go to the findings inbox"
        />
      ) : (
        <Section title="All cases" id="cases">
          <table className="table table--cards" data-testid="cases">
            <thead>
              <tr>
                <th scope="col">Case</th>
                <th scope="col">Finding</th>
                <th scope="col">Lane</th>
                <th scope="col">Priority</th>
                <th scope="col">Status</th>
                <th scope="col">Owner</th>
                <th scope="col">Due</th>
              </tr>
            </thead>
            <tbody>
              {state.cases.map((c) => {
                const f = findingById(state, c.findingId)
                return (
                  <tr key={c.id}>
                    <td data-label="Case">
                      <Link to={`/cases/${c.id}`} className="id">
                        {c.id}
                      </Link>
                    </td>
                    <td data-label="Finding">
                      <span className="id">{c.findingId}</span> {f?.title}
                    </td>
                    <td data-label="Lane">{c.lane}</td>
                    <td data-label="Priority">
                      <PriorityChip priority={c.decision.priority} provisional={c.decision.provisional} />
                    </td>
                    <td data-label="Status">
                      <StatusChip status={c.status} />
                    </td>
                    <td data-label="Owner">{c.ownerId ? personaName(c.ownerId) : <span className="muted">Unassigned</span>}</td>
                    <td data-label="Due">
                      {c.dueAt ? (
                        <>
                          <time dateTime={c.dueAt}>{formatScenarioTime(c.dueAt)}</time>
                          {isOverdue(c, state.clock) && <span className="overdue"> overdue</span>}
                        </>
                      ) : (
                        <span className="muted">Not set</span>
                      )}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </Section>
      )}
    </Page>
  )
}
