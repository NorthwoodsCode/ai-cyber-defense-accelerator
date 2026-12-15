import { ShieldCheck } from 'lucide-react'
import { Link } from 'react-router'
import { ThemeToggle } from './ThemeToggle'

/** Site identity. Not an h1: each route owns its h1. */
export function Masthead() {
  return (
    <header className="masthead">
      <Link to="/" className="masthead__brand">
        <ShieldCheck className="masthead__icon" aria-hidden="true" />
        <span>
          <span className="masthead__kicker">Demo edition</span>
          <span className="masthead__title">AI Cyber Defense Accelerator</span>
        </span>
      </Link>
      <ThemeToggle />
    </header>
  )
}
