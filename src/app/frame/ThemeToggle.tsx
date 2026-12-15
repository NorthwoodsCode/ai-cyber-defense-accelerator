import { Moon, Sun } from 'lucide-react'
import { DARK_THEME } from '../text'
import { useTheme } from '../useTheme'

/**
 * One toggle button, pressed when the dark theme is on (D-43). Its visible label is its name, so the label-in-name
 * rule holds in both states; below 640 px the label is hidden and the name stays. Works in both modes.
 */
export function ThemeToggle() {
  const { theme, toggle } = useTheme()
  const dark = theme === 'dark'
  return (
    <button type="button" className="button button--ghost button--sm theme-toggle" onClick={toggle} aria-pressed={dark} data-testid="theme-toggle">
      {dark ? <Sun className="button__icon" aria-hidden="true" /> : <Moon className="button__icon" aria-hidden="true" />}
      <span className="theme-toggle__label">{DARK_THEME}</span>
    </button>
  )
}
