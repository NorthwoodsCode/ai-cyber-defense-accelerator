import { CircleDashed, Eye, Hourglass, ListChecks, Search } from 'lucide-react'
import { useState } from 'react'
import { SHOW_EXAMPLE } from '../../app/text'
import { Chip, type Tone } from '../../components/Chip'
import { Page, Section } from '../../components/Page'
import { SourceLink, SourceLinks } from '../../components/SourceLink'
import { READINESS, READINESS_STATUS_LABELS, requirementStatus, type ReadinessStatus } from '../../domain/readiness'

const STATUS_TONE: Record<ReadinessStatus, { tone: Tone; icon: typeof Search }> = {
  'not-assessed': { tone: 'neutral', icon: CircleDashed },
  'evidence-needed': { tone: 'warning', icon: Search },
  'in-progress': { tone: 'info', icon: Hourglass },
  'demonstrated-fictional': { tone: 'accent', icon: ListChecks },
}

function StatusCell({ status }: { status: ReadinessStatus }) {
  const s = STATUS_TONE[status]
  return <Chip tone={s.tone} icon={s.icon} label={READINESS_STATUS_LABELS[status]} dashed={status === 'not-assessed'} />
}

/** Spec §10. Read-only. Statuses are `Not assessed`; the example toggle is view state and never persisted (D-14). */
export function Readiness() {
  const [example, setExample] = useState(false)
  return (
    <Page
      title="Adoption readiness"
      lead="What an organization must have in place before it connects a real advanced AI security capability. Sources reviewed, nothing assessed."
      actions={
        <button type="button" className={`button button--secondary${example ? ' button--on' : ''}`} aria-pressed={example} onClick={() => setExample((v) => !v)} data-testid="toggle-example">
          <Eye className="button__icon" aria-hidden="true" />
          {SHOW_EXAMPLE}
        </button>
      }
      wide
    >
      <Section title="Two routes to capability" id="routes" aside={<span className="muted">reviewed {READINESS.reviewedOn}</span>}>
        <div className="grid grid--2">
          {READINESS.routes.map((r) => (
            <div key={r.id} className="route">
              <h3 className="route__title">{r.title}</h3>
              <p>{r.summary}</p>
              <p className="small">
                <SourceLinks ids={r.sourceIds} />
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section
        title="Provider requirements, Defense Access"
        id="requirements"
        tourTarget="requirements"
        aside={example ? <Chip tone="warning" icon={Eye} label="Fictional example shown" size="sm" /> : <span className="muted">Fictional organization: nothing assessed</span>}
      >
        <p className="muted small">
          Summaries in this project's words, 25 words or fewer each; the sources carry the provider's text. Red Team Access and Specialized Access carry stricter requirements and are out of scope.
        </p>
        <table className="table table--cards" data-testid="requirements" data-example={example}>
          <thead>
            <tr>
              <th scope="col">ID</th>
              <th scope="col">Requirement</th>
              <th scope="col">Status</th>
              <th scope="col">Source</th>
            </tr>
          </thead>
          <tbody>
            {READINESS.requirements.map((r) => (
              <tr key={r.id}>
                <td data-label="ID">
                  <span className="id">{r.id}</span>
                </td>
                <td data-label="Requirement">
                  {r.summary}
                </td>
                <td data-label="Status">
                  <StatusCell status={requirementStatus(r, example)} />
                </td>
                <td data-label="Source">
                  <SourceLinks ids={r.sourceIds} short withDate />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <Section title="Recommended internal controls" id="controls" aside={<span className="muted">Proposed by this project, not provider mandates</span>}>
        <p className="muted small">
          Tags are an illustrative mapping to NIST CSF 2.0 Functions <SourceLink id="S5" short />, not a certification.
        </p>
        <table className="table table--cards" data-testid="controls">
          <thead>
            <tr>
              <th scope="col">ID</th>
              <th scope="col">Control</th>
              <th scope="col">CSF function</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {READINESS.controls.map((c) => (
              <tr key={c.id}>
                <td data-label="ID">
                  <span className="id">{c.id}</span>
                </td>
                <td data-label="Control">{c.control}</td>
                <td data-label="CSF function">
                  {c.csf.map((tag) => (
                    <span key={tag} className="tag">
                      {tag}
                    </span>
                  ))}
                </td>
                <td data-label="Status">
                  <StatusCell status="not-assessed" />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Section>

      <p className="footnote" data-testid="readiness-footer">
        {READINESS.footer}
      </p>
    </Page>
  )
}
