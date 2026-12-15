import { describe, expect, it } from 'vitest'
import { THEME_KEY, parseTheme, resolveTheme } from '../src/app/theme'

describe('theme choice (D-43)', () => {
  it('keeps the stored choice only when it is a known theme', () => {
    expect(parseTheme('dark')).toBe('dark')
    expect(parseTheme('light')).toBe('light')
    expect(parseTheme('auto')).toBeNull()
    expect(parseTheme('')).toBeNull()
    expect(parseTheme(null)).toBeNull()
    expect(parseTheme(undefined)).toBeNull()
  })

  it('follows the system preference until the viewer chooses, then the choice wins both ways', () => {
    expect(resolveTheme(null, false)).toBe('light')
    expect(resolveTheme(null, true)).toBe('dark')
    expect(resolveTheme('light', true)).toBe('light')
    expect(resolveTheme('dark', false)).toBe('dark')
  })

  it('stores the choice under its own key, apart from the session', () => {
    expect(THEME_KEY).toBe('acda.theme')
    expect(THEME_KEY).not.toBe('acda.v2')
  })
})
