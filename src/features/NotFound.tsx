import { EmptyState } from '../components/EmptyState'
import { Page } from '../components/Page'

/** D-20: unknown routes say what to do next and link to the overview. */
export function NotFound() {
  return (
    <Page title="Page not found">
      <EmptyState
        title="There is nothing at this address."
        text="Use the navigation to reach the overview, findings, cases, readiness, capacity, report or about screens."
        to="/"
        linkLabel="Go to the overview"
      />
    </Page>
  )
}
