import type { MouseEvent } from 'react'
import { HashRouter } from 'react-router'
import { GuidedBar } from './frame/GuidedBar'
import { Masthead } from './frame/Masthead'
import { Nav } from './frame/Nav'
import { Notice } from './frame/Notice'
import { StatusStrip } from './frame/StatusStrip'
import { TourDeepLink } from './frame/TourDeepLink'
import { AppRoutes } from './routes'
import { BANNER_TEXT, REPO_URL } from './site'
import { StoreProvider } from './store'

/** `href="#main"` would become the route `/main` under HashRouter, so the link moves focus itself. */
function skipToMain(e: MouseEvent<HTMLAnchorElement>) {
  e.preventDefault()
  document.getElementById('main')?.focus()
}

export function App() {
  return (
    <HashRouter>
      <StoreProvider>
        <TourDeepLink />
        <div className="shell">
          <a className="skip" href="#main" onClick={skipToMain}>
            Skip to content
          </a>
          <p className="banner" role="note">
            {BANNER_TEXT}
          </p>
          <div className="frame">
            <Nav />
            <div className="frame__main">
              <Masthead />
              <StatusStrip />
              <Notice />
              <GuidedBar />
              <AppRoutes />
              <footer className="footer">
                <p>
                  Independent portfolio project. Fictional organization, fictional data. Not affiliated with, endorsed by,
                  or an assessment of any real organization. Not affiliated with Anthropic.
                </p>
                <p>Umami counts pageviews without cookies. Demo actions and case details stay in this tab.</p>
                <p>
                  <a href={REPO_URL} rel="noopener noreferrer">
                    Source on GitHub
                  </a>
                </p>
              </footer>
            </div>
          </div>
        </div>
      </StoreProvider>
    </HashRouter>
  )
}
