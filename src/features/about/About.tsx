import { ArrowRight } from 'lucide-react'
import { Page, Section } from '../../components/Page'
import { SourceLink } from '../../components/SourceLink'
import { READINESS } from '../../domain/readiness'
import { REPO_URL } from '../../app/site'
import { Replay } from './Replay'

const ARCHITECTURE = `scenario.json ──► replay(seed, events) ──► AppState ──► selectors/metrics ──► screens
                        ▲                                   │
   tour script ──► apply(state, command) ◄── explore-mode controls
                        │
                 event log ──► timeline, sessionStorage`

const PILOT_PATH = [
  ['Discover', 'inventory tools, scope, owner, baseline'],
  ['Validate', 'read-only import in an approved test environment'],
  ['Trial', 'human-approved workflow, measured'],
  ['Review', 'configure existing tooling, integrate further, or stop'],
]

/** Spec §12.2: real, simulated, proposed; vendor vs this layer; pilot path; architecture; limitations; sources. */
export function About() {
  return (
    <Page title="Architecture and trust" lead="What is real in this demo, what is simulated, what a real version would need, and where every claim comes from." wide>
      <Section title="Real, simulated, proposed" id="real">
        <table className="table table--cards" data-testid="real-simulated">
          <thead>
            <tr>
              <th scope="col">Real in this demo</th>
              <th scope="col">Simulated</th>
              <th scope="col">Proposed, not built</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td data-label="Real in this demo">Priority rules, duplicate correlation, lifecycle guards, clock, metrics, capacity math</td>
              <td data-label="Simulated">Findings, personas, remediation actions, verification results</td>
              <td data-label="Proposed, not built">Integration with a real security product, ticketing, identity and asset records</td>
            </tr>
          </tbody>
        </table>
      </Section>

      <Section title="What the vendor product already does, and what this layer adds" id="vendor" aside={<span className="muted">Limited to what <SourceLink id="S4" short /> describes, reviewed {READINESS.reviewedOn}</span>}>
        <table className="table table--cards" data-testid="vendor-layer">
          <thead>
            <tr>
              <th scope="col">Capability</th>
              <th scope="col">Claude Security per [S4]</th>
              <th scope="col">This demo layer</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td data-label="Capability">Find and verify code vulnerabilities</td>
              <td data-label="Claude Security per [S4]">Yes</td>
              <td data-label="This demo layer">No. It only consumes findings.</td>
            </tr>
            <tr>
              <td data-label="Capability">Close a finding as duplicate, accepted risk or false positive</td>
              <td data-label="Claude Security per [S4]">Yes, per finding</td>
              <td data-label="This demo layer">Correlates across different tools, with a recorded human decision</td>
            </tr>
            <tr>
              <td data-label="Capability">Track whether a fix landed</td>
              <td data-label="Claude Security per [S4]">Re-checks findings when code changes</td>
              <td data-label="This demo layer">Plan-versioned approval and an independent verification record</td>
            </tr>
            <tr>
              <td data-label="Capability">Send findings elsewhere</td>
              <td data-label="Claude Security per [S4]">API, connector, webhooks</td>
              <td data-label="This demo layer">Not built. A real version would consume these.</td>
            </tr>
            <tr>
              <td data-label="Capability">Business context and accountable owner</td>
              <td data-label="Claude Security per [S4]">Not described in the reviewed source</td>
              <td data-label="This demo layer">Asset, lane, owner, due date, priority explanation</td>
            </tr>
            <tr>
              <td data-label="Capability">Staff-time measurement</td>
              <td data-label="Claude Security per [S4]">Not described in the reviewed source</td>
              <td data-label="This demo layer">Capacity model</td>
            </tr>
          </tbody>
        </table>
        <p>
          <strong>The first rule of a real pilot: configure what already exists before building anything.</strong>
        </p>
      </Section>

      <Section title="Pilot path" id="pilot">
        <ol className="path">
          {PILOT_PATH.map(([name, detail], i) => (
            <li key={name} className="path__step">
              <span className="path__name">{name}</span>
              <span className="path__detail">{detail}</span>
              {i < PILOT_PATH.length - 1 && <ArrowRight className="path__arrow" aria-hidden="true" />}
            </li>
          ))}
        </ol>
      </Section>

      <Section title="Architecture" id="architecture">
        <p>
          Event-sourced state: <code>state = replay(seed, events)</code>. Every change goes through <code>apply(state, command)</code>, which rejects with a reason and never mutates. One
          bundle for all routes. The simulation runs offline after loading. React never mutates domain state; <code>src/domain/</code> imports nothing from React or the DOM.
        </p>
        <pre className="diagram" tabIndex={0} role="region" aria-label="Architecture diagram: scenario data is replayed through apply into app state, selectors derive the screens, the tour script and explore controls both send commands, and the event log feeds the timeline and session storage">
          {ARCHITECTURE}
        </pre>
      </Section>

      <Section title="Replay the scenario" id="replay" aside={<span className="muted">state = replay(seed, events)</span>}>
        <Replay />
      </Section>

      <Section title="Limitations and hard boundaries" id="limitations">
        <ul className="plain">
          <li>Fictional data only. No real organization, employee, customer, system, domain, log, secret or source code.</li>
          <li>The public site sends one optional pageview per page load to Umami. Demo actions, case details and route changes stay local.</li>
          <li>No model calls, no claims of Mythos access, no output presented as real AI findings.</li>
          <li>No scanning, probing, exploit content, credential handling or automated remediation.</li>
          <li>Simulated actors, actions and results are labeled as simulated wherever they appear.</li>
          <li>The persona switcher is role simulation, not access control. The event history is a browser-side log, not a tamper-proof audit trail.</li>
          <li>No compliance, certification, risk-reduction or savings claims.</li>
        </ul>
      </Section>

      <Section title="Sources" id="sources" aside={<span className="muted">Reviewed {READINESS.reviewedOn}. Re-read before acting on any of this.</span>}>
        <ul className="plain" data-testid="sources">
          {READINESS.sources.map((s) => (
            <li key={s.id}>
              <SourceLink id={s.id} />
              {s.urls.length > 1 && (
                <span className="muted small">
                  {' '}
                  and{' '}
                  <a href={s.urls[1]} rel="noopener noreferrer">
                    a second page
                  </a>
                </span>
              )}
            </li>
          ))}
        </ul>
        <p className="muted small">These links do not authorize use of any live API or restricted system. The app links only to this fixed list.</p>
        <p>
          <a href={REPO_URL} rel="noopener noreferrer">
            Source code and build history on GitHub
          </a>
        </p>
      </Section>
    </Page>
  )
}
