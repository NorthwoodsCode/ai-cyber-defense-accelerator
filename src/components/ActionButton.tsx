import { useId, type ReactNode } from 'react'

interface ActionButtonProps {
  children: ReactNode
  onClick: () => void
  /** First failing guard, the Guided hint, or null when the action is allowed. Printed beside the control (§4.4). */
  reason: string | null
  pulse?: string
  variant?: 'primary' | 'secondary' | 'danger'
  testId?: string
}

export function ActionButton({ children, onClick, reason, pulse, variant = 'primary', testId }: ActionButtonProps) {
  const id = useId()
  const disabled = reason !== null
  return (
    <div className="action">
      <button
        type="button"
        className={`button button--${variant}`}
        onClick={onClick}
        disabled={disabled}
        aria-describedby={disabled ? id : undefined}
        data-pulse={pulse}
        data-testid={testId}
      >
        {children}
      </button>
      {disabled && (
        <p id={id} className="action__reason">
          {reason}
        </p>
      )}
    </div>
  )
}
