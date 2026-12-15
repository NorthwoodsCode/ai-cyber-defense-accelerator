/** Keyboard handling for the tour (spec §4.3, D-08). Pure mapping, tested in tests/keys.test.ts. */

export interface KeyTarget {
  tag: string
  editable: boolean
  inDialog: boolean
}

export type TourKeyAction = 'primary' | 'back' | 'exit'

const TYPING = new Set(['INPUT', 'TEXTAREA', 'SELECT'])

export interface KeyFlags {
  /** Alt, Ctrl, Meta or Shift held: a browser or system shortcut, never a tour key. */
  modified?: boolean
  /** Auto-repeat while a key is held: one press is one step. */
  repeat?: boolean
  /** The finale card is showing: the primary keys have nothing to press; Back and Escape still answer. */
  finale?: boolean
}

/**
 * `→` and `Space` press the primary button, `←` goes back, `Esc` exits. Nothing fires while typing, inside an open
 * dialog, while the rail is locked, with a modifier key held, or on auto-repeat. When a button has focus, `Space` is
 * left to the native click so nothing fires twice.
 */
export function tourKeyAction(key: string, target: KeyTarget, locked: boolean, flags: KeyFlags = {}): TourKeyAction | null {
  if (locked || flags.modified || flags.repeat || target.editable || target.inDialog || TYPING.has(target.tag)) return null
  switch (key) {
    case 'ArrowRight':
      return flags.finale ? null : 'primary'
    case ' ':
      return target.tag === 'BUTTON' || flags.finale ? null : 'primary'
    case 'ArrowLeft':
      return 'back'
    case 'Escape':
      return 'exit'
    default:
      return null
  }
}

export function describeKeyFlags(e: KeyboardEvent, finale: boolean): KeyFlags {
  return { modified: e.altKey || e.ctrlKey || e.metaKey || e.shiftKey, repeat: e.repeat, finale }
}

export function describeKeyTarget(target: EventTarget | null): KeyTarget {
  const el = target instanceof Element ? target : null
  return {
    tag: (el?.tagName ?? 'BODY').toUpperCase(),
    editable: el instanceof HTMLElement && el.isContentEditable,
    inDialog: Boolean(el?.closest('dialog[open]')),
  }
}
