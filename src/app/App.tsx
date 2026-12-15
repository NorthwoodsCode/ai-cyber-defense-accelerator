import type { MouseEvent } from 'react'
import { HashRouter } from 'react-router'
import { Masthead } from './frame/Masthead'
import { Nav } from './frame/Nav'
import { Notice } from './frame/Notice'
import { StatusStrip } from './frame/StatusStrip'
import { TourDeepLink } from './frame/TourDeepLink'
import { TourRail } from './frame/TourRail'
import { AppRoutes } from './routes'
import { BANNER_TEXT, REPO_URL } from './site'
import { StoreProvider } from './store'
import { useStore } from './useStore'

/** `href="#main"` would become the route `/main` under HashRouter, so the link moves focus itself. */
function skipToMain(e: MouseEvent<HTMLAnchorElement>) {
  e.preventDefault()
  document.getElementById('main')?.focus()
}

function Shell() {
  const { guided } = useStore()
  return (
    <div className="shell">
      <a className="skip" href="#main" onClick={skipToMain}>
        Skip to content
      </a>
      <p className="banner" role="note">
        {BANNER_TEXT}
      </p>
      <div className={`frame${guided ? ' frame--guided' : ''}`}>
        <Nav />
        <div className="frame__main">
          <Masthead />
          <StatusStrip />
          <Notice />
          <AppRoutes />
          <footer className="footer">
            <p>
              Independent portfolio project. Fictional organization, fictional data. Not affiliated with, endorsed by, or an
              assessment of any real organization. Not affiliated with Anthropic.
            </p>
            <p>Umami counts pageviews without cookies. Demo actions and case details stay in this tab.</p>
            <p>
              <a href={REPO_URL} rel="noopener noreferrer">
                Source on GitHub
              </a>
            </p>
          </footer>
        </div>
        <TourRail />
      </div>
    </div>
  )
}

export function App() {
  return (
    <HashRouter>
      <StoreProvider>
        <TourDeepLink />
        <Shell />
      </StoreProvider>
    </HashRouter>
  )
}
