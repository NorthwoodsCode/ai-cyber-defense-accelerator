import { ExternalLink } from 'lucide-react'
import { Fragment } from 'react'
import { READINESS, sourceById } from '../domain/readiness'

interface SourceLinkProps {
  id: string
  withDate?: boolean
  short?: boolean
}

/** `[S3] Title`, linking to the fixed §17 list only. Shows the review date when asked. */
export function SourceLink({ id, withDate = false, short = false }: SourceLinkProps) {
  const source = sourceById(id)
  if (!source) return <span className="source">[{id}]</span>
  const href = source.urls[0]
  return (
    <span className="source">
      <a href={href} rel="noopener noreferrer" className="source__link">
        [{source.id}]{!short && ` ${source.title}`}
        <ExternalLink className="source__icon" aria-hidden="true" />
      </a>
      {withDate && <span className="source__date"> reviewed {READINESS.reviewedOn}</span>}
    </span>
  )
}

/** Several source links with a spoken separator, so a screen reader never hears `[S1] Title[S2] Title`. */
export function SourceLinks({ ids, withDate = false, short = false }: { ids: readonly string[] } & Omit<SourceLinkProps, 'id'>) {
  return (
    <>
      {ids.map((id, i) => (
        <Fragment key={id}>
          {i > 0 && ', '}
          <SourceLink id={id} withDate={withDate} short={short} />
        </Fragment>
      ))}
    </>
  )
}
