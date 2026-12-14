import { Briefcase, Calculator, FileText, Inbox, Info, LayoutDashboard, ListChecks, type LucideIcon } from 'lucide-react'
import { NavLink } from 'react-router'

const ITEMS: Array<{ to: string; label: string; icon: LucideIcon; end?: boolean }> = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/findings', label: 'Findings', icon: Inbox },
  { to: '/cases', label: 'Cases', icon: Briefcase },
  { to: '/readiness', label: 'Readiness', icon: ListChecks },
  { to: '/value', label: 'Capacity', icon: Calculator },
  { to: '/report', label: 'Report', icon: FileText },
  { to: '/about', label: 'About', icon: Info },
]

/** Sidebar at 1024 px and wider, bottom tab bar below (spec §4.1). Same markup, CSS decides. */
export function Nav() {
  return (
    <nav className="nav" aria-label="Primary">
      <ul className="nav__list">
        {ITEMS.map(({ to, label, icon: Icon, end }) => (
          <li key={to}>
            <NavLink to={to} end={end} className={({ isActive }) => `nav__link${isActive ? ' nav__link--active' : ''}`}>
              <Icon className="nav__icon" aria-hidden="true" />
              <span className="nav__label">{label}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
