import { useCallback, useEffect, useState } from 'react'
import { DARK_QUERY, applyTheme, readStoredTheme, resolveTheme, storeTheme, systemPrefersDark, type Theme } from './theme'

/** The current theme and a toggle that stores the choice (D-43). Follows the system until the viewer chooses. */
export function useTheme(): { theme: Theme; toggle: () => void } {
  const [theme, setTheme] = useState<Theme>(() => resolveTheme(readStoredTheme(), systemPrefersDark()))

  useEffect(() => {
    applyTheme(theme)
  }, [theme])

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia(DARK_QUERY)
    const follow = () => {
      if (readStoredTheme() === null) setTheme(query.matches ? 'dark' : 'light')
    }
    query.addEventListener('change', follow)
    return () => query.removeEventListener('change', follow)
  }, [])

  const toggle = useCallback(() => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark'
    storeTheme(next)
    setTheme(next)
  }, [theme])

  return { theme, toggle }
}
