import { REPO_URL } from './site'

/** Milestone M0 placeholder. Replaced by the overview dashboard in M2. */
export function Placeholder() {
  return (
    <main className="placeholder" id="main">
      <p className="placeholder__status">
        Demo under construction
      </p>
      <h2 className="placeholder__title">A five-minute guided demonstration is being built here.</h2>
      <p className="placeholder__lead">
        It will show how findings from AI-assisted code review and conventional security tools could become owned,
        approved and verified remediation work, and what an organization must have in place before it connects a
        real advanced AI security capability.
      </p>
      <ul className="placeholder__list">
        <li>Two simulated tools report overlapping findings. A person confirms the duplicate.</li>
        <li>A deterministic, inspectable priority policy explains why one case goes first.</li>
        <li>A plan is proposed, approved by a second person, and bound to that exact version.</li>
        <li>A recorded fix fails verification. The case cannot close until the evidence holds.</li>
        <li>A readiness checklist, a capacity model and a one-page printable summary.</li>
      </ul>
      <p>
        Follow the build in the <a href={REPO_URL}>repository</a>. The specification and build plan are in its{' '}
        <code>docs</code> folder.
      </p>
    </main>
  )
}
