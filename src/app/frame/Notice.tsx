import { useStore } from '../useStore'

/** One-line notice after a failed session restore (spec §5). */
export function Notice() {
  const { notice, dismissNotice } = useStore()
  if (!notice) return null
  return (
    <div className="notice" role="status" data-testid="notice">
      <span>{notice}</span>
      <button type="button" className="button button--ghost button--sm" onClick={dismissNotice}>
        Dismiss
      </button>
    </div>
  )
}
