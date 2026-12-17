import { useEffect, useRef, useState } from 'react'

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const mq = window.matchMedia(query)
    const onChange = () => setMatches(mq.matches)
    onChange()
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [query])
  return matches
}

export function useReducedMotion(): boolean {
  return useMediaQuery('(prefers-reduced-motion: reduce)')
}

/** Counts from the previous value to `target` over `duration` ms (spec §4.5: 150–250 ms). Instant under reduced motion. */
export function useCountUp(target: number, duration = 220): number {
  const reduced = useReducedMotion()
  const [shown, setShown] = useState(target)
  const from = useRef(target)

  useEffect(() => {
    if (reduced || from.current === target) {
      from.current = target
      setShown(target)
      return
    }
    const start = from.current
    const delta = target - start
    let frame = 0
    let t0: number | null = null
    const tick = (now: number) => {
      if (t0 === null) t0 = now
      const p = Math.min(1, (now - t0) / duration)
      const eased = 1 - (1 - p) * (1 - p)
      setShown(Math.round(start + delta * eased))
      if (p < 1) frame = window.requestAnimationFrame(tick)
      else from.current = target
    }
    frame = window.requestAnimationFrame(tick)
    return () => {
      window.cancelAnimationFrame(frame)
      from.current = target
    }
  }, [target, duration, reduced])

  return shown
}

/**
 * Counts from `from` to `to` once, over `duration` ms (D-47: the tour's what-changed strip, 600 ms). Shows `to` at once
 * under reduced motion, when `enabled` is false, or when nothing moved.
 */
export function useCountBetween(from: number, to: number, duration: number, enabled = true): number {
  const reduced = useReducedMotion()
  const instant = reduced || !enabled || from === to
  const [shown, setShown] = useState(from)

  useEffect(() => {
    if (instant) return
    let frame = 0
    let t0: number | null = null
    const tick = (now: number) => {
      if (t0 === null) t0 = now
      const p = Math.min(1, (now - t0) / duration)
      const eased = 1 - (1 - p) * (1 - p)
      setShown(Math.round(from + (to - from) * eased))
      if (p < 1) frame = window.requestAnimationFrame(tick)
    }
    frame = window.requestAnimationFrame(tick)
    return () => window.cancelAnimationFrame(frame)
  }, [from, to, duration, instant])

  return instant ? to : shown
}
