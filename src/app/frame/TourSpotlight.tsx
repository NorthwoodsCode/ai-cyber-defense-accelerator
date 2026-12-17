import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useMediaQuery, useReducedMotion } from '../../components/motion'
import { connectorPath, padBox, scrollDeltaFor, SPOTLIGHT_PAD, TOUR_MOTION, type Box } from '../tourUi'

const WIDE = '(min-width: 1024px)'
/** How long after the last scroll event the ring goes back to gliding between targets. */
const SCROLL_SETTLE_MS = 120

interface TourSpotlightProps {
  /** The CSS selector of the element to frame (`targetSelector`). */
  selector: string
  /** Names the target for tests and the stylesheet. */
  targetKey: string
  /** Changes whenever the target should be looked up afresh: the step, its phase, the finale. */
  lookupKey: string
  dim: boolean
  motion: boolean
  /** Step 6 landed: the ring turns critical and beats once. */
  critical: boolean
  /** After Finish: widen to the page and fade, without scrolling anywhere. */
  finale: boolean
}

interface Geometry {
  box: Box
  rail: Box | null
  titleY: number | null
}

function boxOf(el: Element): Box {
  const r = el.getBoundingClientRect()
  return { top: r.top, left: r.left, width: r.width, height: r.height }
}

/** The bottom sheet's height when the rail is one (under 1024 px); zero when the rail is a side column. */
function sheetInset(): number {
  if (window.matchMedia(WIDE).matches) return 0
  const rail = document.querySelector('.rail')
  return rail ? Math.max(0, window.innerHeight - rail.getBoundingClientRect().top) : 0
}

/**
 * The spotlight (D-47): a fixed, `aria-hidden`, `pointer-events: none` cutout over the step's target, plus a connector
 * from the rail at 1024 px and wider. It waits for a late target (route changes mount screens after the step enters),
 * follows resize, scroll and layout changes, scrolls the target clear of the bottom sheet once per target and route,
 * and never dispatches anything. While the page scrolls the ring tracks the target frame by frame instead of gliding.
 * With no target in the document after a short wait, it renders nothing and the rail stands alone.
 */
export function TourSpotlight({ selector, targetKey, lookupKey, dim, motion, critical, finale }: TourSpotlightProps) {
  const reduced = useReducedMotion()
  const wide = useMediaQuery(WIDE)
  const { pathname } = useLocation()
  const [geo, setGeo] = useState<Geometry | null>(null)
  const [tracking, setTracking] = useState(false)
  const smooth = useRef(false)
  const scrolledFor = useRef('')
  useEffect(() => {
    smooth.current = motion && !reduced
  }, [motion, reduced])

  useEffect(() => {
    let el: Element | null = null
    let frame = 0
    let timer = 0
    let hide = 0
    let settle = 0
    let sizes: ResizeObserver | null = null
    const scrollKey = `${lookupKey}|${pathname}`

    const measure = () => {
      if (frame) return
      frame = window.requestAnimationFrame(() => {
        frame = 0
        if (!el || !el.isConnected) return
        const rail = document.querySelector('.rail')
        const title = document.querySelector('.rail__title')
        const t = title ? boxOf(title) : null
        setGeo({
          box: padBox(boxOf(el), SPOTLIGHT_PAD, window.innerWidth, window.innerHeight),
          rail: rail ? boxOf(rail) : null,
          titleY: t ? t.top + t.height / 2 : null,
        })
      })
    }

    const onScroll = () => {
      setTracking(true)
      window.clearTimeout(settle)
      settle = window.setTimeout(() => setTracking(false), SCROLL_SETTLE_MS)
      measure()
    }

    const attach = (found: Element) => {
      el = found
      // Once per target and route: the finale frames the whole page and must not move it.
      if (!finale && scrolledFor.current !== scrollKey) {
        scrolledFor.current = scrollKey
        const delta = scrollDeltaFor(boxOf(found), window.innerHeight, sheetInset())
        if (delta !== 0) window.scrollBy({ top: delta, behavior: smooth.current && Math.abs(delta) < window.innerHeight * 2 ? 'smooth' : 'auto' })
      }
      sizes = new ResizeObserver(measure)
      sizes.observe(found)
      sizes.observe(document.body)
      measure()
    }

    const detach = () => {
      sizes?.disconnect()
      sizes = null
      el = null
    }

    const lookup = (): boolean => {
      const found = document.querySelector(selector)
      if (!found) return false
      attach(found)
      return true
    }

    const giveUp = () => {
      detach()
      setGeo(null)
    }

    const changes = new MutationObserver(() => {
      if (el && !el.isConnected) giveUp()
      if (el) measure()
      else if (lookup()) {
        window.clearTimeout(timer)
        window.clearTimeout(hide)
      }
    })
    changes.observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['open', 'class', 'data-tour-target'] })
    window.addEventListener('scroll', onScroll, { capture: true, passive: true })
    window.addEventListener('resize', measure)

    if (!lookup()) {
      // Not in the document yet: drop the previous cutout on the next tick and wait a little for the screen to mount.
      hide = window.setTimeout(() => setGeo(null), 0)
      timer = window.setTimeout(() => {
        if (!el) changes.disconnect()
      }, TOUR_MOTION.mountWaitMs)
    }

    return () => {
      window.cancelAnimationFrame(frame)
      window.clearTimeout(timer)
      window.clearTimeout(hide)
      window.clearTimeout(settle)
      setTracking(false)
      changes.disconnect()
      detach()
      window.removeEventListener('scroll', onScroll, { capture: true })
      window.removeEventListener('resize', measure)
    }
  }, [selector, lookupKey, pathname, finale])

  if (!geo) return null
  const { box, rail, titleY } = geo
  const onScreen = box.width > 0 && box.height > 0
  const connector = wide && rail !== null && titleY !== null && onScreen && box.left + box.width + SPOTLIGHT_PAD < rail.left
  const from = { x: Math.round(rail?.left ?? 0), y: Math.round(titleY ?? 0) }
  const to = { x: Math.round(box.left + box.width + 2), y: Math.round(box.top + box.height / 2) }
  const className = [
    'spotlight',
    dim ? 'spotlight--dim' : '',
    critical ? 'spotlight--critical' : '',
    finale ? 'spotlight--finale' : '',
    tracking ? 'spotlight--tracking' : '',
    onScreen ? '' : 'spotlight--off',
  ]
    .filter(Boolean)
    .join(' ')

  return (
    <>
      <div
        className={className}
        style={{ top: Math.round(box.top), left: Math.round(box.left), width: Math.round(box.width), height: Math.round(box.height) }}
        data-tour-spotlight={targetKey}
        data-testid="tour-spotlight"
        aria-hidden="true"
      />
      {connector && !finale && (
        <svg className="connector" data-testid="tour-connector" aria-hidden="true">
          <path key={lookupKey} className="connector__path" pathLength={1} d={connectorPath(from, to)} />
          <circle className="connector__dot" cx={to.x} cy={to.y} r={4} />
        </svg>
      )}
    </>
  )
}
