import type { ReactNode } from 'react'

interface PageProps {
  title: string
  lead?: ReactNode
  actions?: ReactNode
  children: ReactNode
  wide?: boolean
}

/** One h1 per route inside the main landmark. */
export function Page({ title, lead, actions, children, wide = false }: PageProps) {
  return (
    <main id="main" className={`page${wide ? ' page--wide' : ''}`} tabIndex={-1} data-tour-target="main">
      <header className="page__head">
        <div>
          <h1 className="page__title">{title}</h1>
          {lead && <p className="page__lead">{lead}</p>}
        </div>
        {actions && <div className="page__actions">{actions}</div>}
      </header>
      {children}
    </main>
  )
}

/** `tourTarget` names the section for the guided tour's spotlight (D-47); it is never read by the domain. */
export function Section({ title, children, aside, id, tourTarget }: { title: string; children: ReactNode; aside?: ReactNode; id?: string; tourTarget?: string }) {
  return (
    <section className="card" id={id} aria-labelledby={id ? `${id}-title` : undefined} data-tour-target={tourTarget}>
      <div className="card__head">
        <h2 className="card__title" id={id ? `${id}-title` : undefined}>{title}</h2>
        {aside && <div className="card__aside">{aside}</div>}
      </div>
      {children}
    </section>
  )
}
