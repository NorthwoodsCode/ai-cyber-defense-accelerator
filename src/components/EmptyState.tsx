import { Link } from 'react-router'

interface EmptyStateProps {
  title: string
  text: string
  /** Where to go next (spec §4.5: every empty state says what to do next). */
  to?: string
  linkLabel?: string
}

export function EmptyState({ title, text, to, linkLabel }: EmptyStateProps) {
  return (
    <div className="empty" role="status">
      <p className="empty__title">{title}</p>
      <p className="empty__text">{text}</p>
      {to && linkLabel && (
        <Link className="button button--secondary" to={to}>
          {linkLabel}
        </Link>
      )}
    </div>
  )
}
