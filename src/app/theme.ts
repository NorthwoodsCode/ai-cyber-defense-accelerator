/** Theme choice (D-43): light or dark, the viewer's choice in localStorage, the system preference until then. */

export type Theme = 'light' | 'dark'

/** Separate from the session key, so Reset demo and session rules never touch it. */
export const THEME_KEY = 'acda.theme'

export function parseTheme(value: unknown): Theme | null {
  return value === 'light' || value === 'dark' ? value : null
}

export function resolveTheme(stored: Theme | null, systemDark: boolean): Theme {
  return stored ?? (systemDark ? 'dark' : 'light')
}

export const DARK_QUERY = '(prefers-color-scheme: dark)'

export function readStoredTheme(): Theme | null {
  try {
    return parseTheme(localStorage.getItem(THEME_KEY))
  } catch {
    return null
  }
}

export function storeTheme(theme: Theme): void {
  try {
    localStorage.setItem(THEME_KEY, theme)
  } catch {
    // A blocked store only loses the preference for the next visit.
  }
}

export function systemPrefersDark(): boolean {
  return typeof window !== 'undefined' && typeof window.matchMedia === 'function' && window.matchMedia(DARK_QUERY).matches
}

/** Stamps the document; the stylesheet's dark scope keys off `data-theme`. */
export function applyTheme(theme: Theme): void {
  document.documentElement.dataset.theme = theme
}

/** The theme to show right now: the stored choice, otherwise the system preference. Applied before the first render. */
export function initTheme(): Theme {
  const theme = resolveTheme(readStoredTheme(), systemPrefersDark())
  applyTheme(theme)
  return theme
}
