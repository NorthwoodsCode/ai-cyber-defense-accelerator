import { describe, expect, it } from 'vitest'
import { tourKeyAction, type KeyTarget } from '../src/app/keys'

const body: KeyTarget = { tag: 'BODY', editable: false, inDialog: false }
const button: KeyTarget = { tag: 'BUTTON', editable: false, inDialog: false }

describe('tour keyboard handling (spec §4.3, D-08)', () => {
  it('maps the arrows and Escape anywhere outside inputs, including on a focused button', () => {
    expect(tourKeyAction('ArrowRight', body, false)).toBe('primary')
    expect(tourKeyAction('ArrowLeft', body, false)).toBe('back')
    expect(tourKeyAction('Escape', body, false)).toBe('exit')
    expect(tourKeyAction('ArrowRight', button, false)).toBe('primary')
    expect(tourKeyAction('ArrowLeft', button, false)).toBe('back')
    expect(tourKeyAction('Escape', button, false)).toBe('exit')
    expect(tourKeyAction('Enter', body, false)).toBeNull()
    expect(tourKeyAction('a', body, false)).toBeNull()
  })

  it('Space presses the primary button, except when a button already has focus (native click wins)', () => {
    expect(tourKeyAction(' ', body, false)).toBe('primary')
    expect(tourKeyAction(' ', button, false)).toBeNull()
  })

  it('ignores keys while typing, inside a dialog, or while the rail is locked', () => {
    for (const tag of ['INPUT', 'TEXTAREA', 'SELECT']) {
      expect(tourKeyAction('ArrowRight', { tag, editable: false, inDialog: false }, false)).toBeNull()
      expect(tourKeyAction('Escape', { tag, editable: false, inDialog: false }, false)).toBeNull()
    }
    expect(tourKeyAction('ArrowRight', { tag: 'DIV', editable: true, inDialog: false }, false)).toBeNull()
    expect(tourKeyAction('Escape', { tag: 'BUTTON', editable: false, inDialog: true }, false)).toBeNull()
    expect(tourKeyAction('ArrowRight', body, true)).toBeNull()
    expect(tourKeyAction('ArrowLeft', body, true)).toBeNull()
    expect(tourKeyAction('Escape', body, true)).toBeNull()
  })

  it('leaves browser shortcuts and key repeat alone (modifier keys, auto-repeat)', () => {
    expect(tourKeyAction('ArrowLeft', body, false, { modified: true })).toBeNull()
    expect(tourKeyAction('ArrowRight', body, false, { modified: true })).toBeNull()
    expect(tourKeyAction(' ', body, false, { modified: true })).toBeNull()
    expect(tourKeyAction('Escape', body, false, { modified: true })).toBeNull()
    expect(tourKeyAction('ArrowRight', body, false, { repeat: true })).toBeNull()
    expect(tourKeyAction('ArrowLeft', body, false, { repeat: true })).toBeNull()
    expect(tourKeyAction('ArrowRight', body, false, { modified: false, repeat: false })).toBe('primary')
  })

  it('on the finale card only Back and Escape answer; the primary keys do nothing', () => {
    expect(tourKeyAction('ArrowRight', body, false, { finale: true })).toBeNull()
    expect(tourKeyAction(' ', body, false, { finale: true })).toBeNull()
    expect(tourKeyAction('ArrowLeft', body, false, { finale: true })).toBe('back')
    expect(tourKeyAction('Escape', body, false, { finale: true })).toBe('exit')
  })
})
