import { PERSONAS } from '../../domain/seed'
import { useStore } from '../useStore'
import { GUIDED_HINT, ROLE_CAPTION } from '../text'

const ROLE_LABEL: Record<string, string> = { coordinator: 'Coordinator', engineer: 'Engineer', reviewer: 'Reviewer' }

/** Avery (Coordinator), Jordan (Engineer), Morgan (Reviewer). Disabled while the Guided demo drives. */
export function PersonaSwitcher() {
  const { actingPersonaId, setPersona, guided } = useStore()
  return (
    <div className="persona" role="group" aria-label="Acting as">
      <div className="persona__buttons">
        {PERSONAS.map((p) => (
          <button
            key={p.id}
            type="button"
            className={`persona__button${p.id === actingPersonaId ? ' persona__button--active' : ''}`}
            aria-pressed={p.id === actingPersonaId}
            onClick={() => setPersona(p.id)}
            disabled={guided}
            title={guided ? GUIDED_HINT : `Act as ${p.name}, ${ROLE_LABEL[p.role]}`}
            data-persona={p.id}
          >
            <span className="persona__name">{p.name}</span>
            <span className="persona__role">{ROLE_LABEL[p.role]}</span>
          </button>
        ))}
      </div>
      <p className="persona__caption">{ROLE_CAPTION}</p>
    </div>
  )
}
