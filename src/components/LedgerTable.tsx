import { decisionText } from '../app/ledger'
import { ROLE_LABELS } from '../app/text'
import { formatScenarioTime } from '../domain/clock'
import type { DecisionRow } from '../domain/ledger'
import { personaName } from '../domain/seed'

/** Who decided what (D-52): one row per event of a case, from `decisionRows`. Cards under a narrow content column. */
export function LedgerTable({ rows, testId = 'ledger' }: { rows: readonly DecisionRow[]; testId?: string }) {
  return (
    <table className="table table--cards ledger" data-testid={testId}>
      <thead>
        <tr>
          <th scope="col">Log entry</th>
          <th scope="col">When</th>
          <th scope="col">Who</th>
          <th scope="col">Decided</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((r) => (
          <tr key={r.seq} data-seq={r.seq} data-type={r.type}>
            <td data-label="Log entry">{r.seq}</td>
            <td data-label="When">
              <time dateTime={r.at}>{formatScenarioTime(r.at)}</time>
            </td>
            <td data-label="Who">
              {personaName(r.actorId)} <span className="muted">· {ROLE_LABELS[r.role]}</span>
            </td>
            <td data-label="Decided">{decisionText(r)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}
