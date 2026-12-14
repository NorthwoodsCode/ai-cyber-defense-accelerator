import { ShieldCheck } from 'lucide-react'
import { AppRoutes } from './routes'
import { BANNER_TEXT, REPO_URL } from './site'

export function App() {
  return (
    <div className="shell">
      <p className="banner" role="note">
        {BANNER_TEXT}
      </p>
      <header className="masthead">
        <ShieldCheck className="masthead__icon" aria-hidden="true" />
        <div>
          <p className="masthead__kicker">Demo edition</p>
          <h1 className="masthead__title">AI Cyber Defense Accelerator</h1>
        </div>
      </header>
      <AppRoutes />
      <footer className="footer">
        <p>
          Independent portfolio project. Fictional organization, fictional data. Not affiliated with, endorsed by, or an
          assessment of any real organization. Not affiliated with Anthropic.
        </p>
        <p>
          <a href={REPO_URL}>Source on GitHub</a>
        </p>
      </footer>
    </div>
  )
}
