import { useId, type ReactNode } from 'react'
import { useStore } from '../app/useStore'

interface ActionButtonProps {
  children: ReactNode
  onClick: () => void
  /** First failing guard, the Guided hint, or null when the action is allowed. Printed beside the control (§4.4). */
  reason: string | null
  /** D-32: the tour pulses this control while the current step's commands wait to run. */
  pulse?: string
  variant?: 'primary' | 'secondary' | 'danger'
  testId?: string
}

export function ActionButton({ children, onClick, reason, pulse, variant = 'primary', testId }: ActionButtonProps) {
  const id = useId()
  const { pulseTarget } = useStore()
  const disabled = reason !== null
  const pulsing = pulse !== undefined && pulse === pulseTarget
  return (
    <div className="action">
      <button
        type="button"
        className={`button button--${variant}${pulsing ? ' pulse' : ''}`}
        onClick={onClick}
        disabled={disabled}
        aria-describedby={disabled ? id : undefined}
        data-pulse={pulse}
        data-pulsing={pulsing ? 'true' : undefined}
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
