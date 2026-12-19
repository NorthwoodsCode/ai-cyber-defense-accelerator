import { Timer } from 'lucide-react'
import { Link } from 'react-router'
import { formatCount } from '../../app/format'
import { MOTION_NOTE, ROLE_LABELS } from '../../app/text'
import { useStore } from '../../app/useStore'
import { Chip, PriorityChip, StatusChip } from '../../components/Chip'
import { Section } from '../../components/Page'
import { formatDuration } from '../../domain/clock'
import { PERSONAS, personaName } from '../../domain/seed'
import { groupByRole, ROLE_ORDER, waitingOn } from '../../domain/waiting'

/** Work in motion (D-56): per role, the open items whose next move waits on it, with the wait in scenario time. Reads only. */
export function WorkInMotion() {
  const { state } = useStore()
  const items = waitingOn(state)
  const groups = groupByRole(items)

  return (
    <Section title="Work in motion" id="work-in-motion" aside={<span className="muted">who the next move waits on, in scenario time</span>}>
      <div className="motion" data-testid="work-in-motion">
        {ROLE_ORDER.map((role) => {
          const group = groups[role]
          const persona = PERSONAS.find((p) => p.role === role)
          return (
            <section className="motion__column" key={role} data-testid={`motion-${role}`} aria-labelledby={`motion-${role}-title`}>
              <h3 className="motion__title" id={`motion-${role}-title`}>
                {ROLE_LABELS[role]}
                {persona && <span className="muted"> · {personaName(persona.id)}</span>}
              </h3>
              <p className="muted small motion__summary" data-testid={`motion-${role}-summary`}>
                {group.oldestMinutes === null ? 'Nothing waiting.' : `${formatCount(group.items.length, 'item')}, longest wait ${formatDuration(group.oldestMinutes)}.`}
              </p>
              {group.items.length > 0 && (
                <ul className="motion__list">
                  {group.items.map((item) => (
                    <li key={item.id} className="motion__item" data-testid={`motion-item-${item.id}`}>
                      <Link to={item.kind === 'case' ? `/cases/${item.id}` : '/findings'} className="id">
                        {item.id}
                      </Link>
                      <PriorityChip priority={item.priority} provisional={item.provisional} size="sm" />
                      {item.status && <StatusChip status={item.status} size="sm" />}
                      {item.overdue && <Chip tone="critical" icon={Timer} label="Overdue" size="sm" />}
                      <span className="muted small">{item.lane}</span>
                      <span className="motion__wait">waited {formatDuration(item.minutes)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )
        })}
      </div>
      <p className="motion__footer" data-testid="motion-footer">
        {formatCount(items.length, 'fictional item')} waiting, scenario time.
      </p>
      <p className="muted small">{MOTION_NOTE}</p>
    </Section>
  )
}
