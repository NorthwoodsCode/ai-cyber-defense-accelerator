import { describeEvent } from '../app/describe'
import { formatScenarioTime } from '../domain/clock'
import type { DomainEvent } from '../domain/types'
import { TIMELINE_NOTE } from '../app/text'
import { EmptyState } from './EmptyState'

interface TimelineProps {
  events: readonly DomainEvent[]
  /** Newest first when true (overview); oldest first otherwise (case). */
  newestFirst?: boolean
  emptyText: string
  showNote?: boolean
}

export function Timeline({ events, newestFirst = false, emptyText, showNote = false }: TimelineProps) {
  const ordered = newestFirst ? [...events].reverse() : [...events]
  if (ordered.length === 0) return <EmptyState title="No events yet" text={emptyText} />
  return (
    <div className="timeline">
      <ol className="timeline__list">
        {ordered.map((e) => {
          const line = describeEvent(e)
          return (
            <li key={e.seq} className="timeline__item" data-seq={e.seq} data-type={e.type}>
              <span className="timeline__dot" aria-hidden="true" />
              <time className="timeline__time" dateTime={e.at}>{formatScenarioTime(e.at)}</time>
              <span className="timeline__text">
                {line.text}
                {line.note && <span className="timeline__note">{line.note}</span>}
              </span>
            </li>
          )
        })}
      </ol>
      {showNote && <p className="timeline__footnote">{TIMELINE_NOTE}</p>}
    </div>
  )
}
