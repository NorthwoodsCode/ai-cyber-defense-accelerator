import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { createSeed } from '../src/domain/seed'
import { theCase } from './helpers'
import { stateAfterStep, stepByNumber, TOUR_STEP_COUNT, TOUR_STEPS } from '../src/domain/tour'
import {
  connectorPath, FINALE_TARGET, finaleFigures, MAX_DELTAS, padBox, progressRatio, PULSE_CYCLES, scrollDeltaFor, stepDeltas, targetFor, targetSelector,
  TOUR_MOTION, SPOTLIGHT_PAD } from '../src/app/tourUi'

describe('spotlight targets (D-47)', () => {
  it('every step has a target before and after its commands, and steps without commands use one target', () => {
    for (const s of TOUR_STEPS) {
      const before = targetFor(s, false)
      const done = targetFor(s, true)
      expect(before.key.length).toBeGreaterThan(0)
      expect(done.key.length).toBeGreaterThan(0)
      if (s.commands.length === 0) expect(before).toEqual(done)
    }
  })

  it('frames the control to press before a step runs and the result once it ran', () => {
    const keys = (n: number) => [targetFor(stepByNumber(n), false).key, targetFor(stepByNumber(n), true).key]
    expect(keys(1)).toEqual(['pipeline', 'pipeline'])
    expect(keys(2)).toEqual(['duplicate', 'observations'])
    expect(keys(3)).toEqual(['finding-F01', 'priority'])
    expect(keys(4)).toEqual(['plan', 'current-plan'])
    expect(keys(5)).toEqual(['approval', 'approval'])
    expect(keys(6)).toEqual(['verification', 'attempts'])
    expect(keys(7)).toEqual(['plan', 'approval'])
    expect(keys(8)).toEqual(['verification', 'pipeline'])
    expect(keys(9)).toEqual(['requirements', 'requirements'])
    expect(keys(10)).toEqual(['shared', 'shared'])
    expect(keys(11)).toEqual(['report', 'report'])
    expect(FINALE_TARGET).toEqual({ key: 'main' })
  })

  it('the row framed at step 3 is the finding the script opens, and a target is one attribute selector', () => {
    const open = stepByNumber(3).commands.find((c) => c.type === 'OPEN_CASE')
    expect(targetFor(stepByNumber(3), false).key).toBe(`finding-${String(open?.payload.findingId)}`)
    expect(targetSelector({ key: 'plan' })).toBe('[data-tour-target="plan"]')
  })
})

describe('what changed (D-47): figures come from the selectors over the script, never from copy', () => {
  it('steps without commands change nothing', () => {
    for (const n of [1, 9, 10, 11]) expect(stepDeltas(n)).toEqual([])
  })

  it('lists the moved figures in a fixed order, old to new, at most MAX_DELTAS', () => {
    expect(MAX_DELTAS).toBe(5)
    expect(stepDeltas(2)).toEqual([
      { label: 'Actionable findings', from: 6, to: 5, countUp: true },
      { label: 'Events recorded', from: 0, to: 1, countUp: true },
    ])
    expect(stepDeltas(3)).toEqual([
      { label: 'Owned cases', from: 0, to: 1, countUp: true },
      { label: 'Events recorded', from: 1, to: 3, countUp: true },
    ])
    expect(stepDeltas(4)).toEqual([
      { label: 'Awaiting approval', from: 0, to: 1, countUp: true },
      { label: 'Plan version', from: null, to: 1, countUp: false },
      { label: 'Events recorded', from: 3, to: 4, countUp: true },
    ])
    expect(stepDeltas(5)).toEqual([
      { label: 'Awaiting approval', from: 1, to: 0, countUp: true },
      { label: 'Approved cases', from: 0, to: 1, countUp: true },
      { label: 'Events recorded', from: 4, to: 5, countUp: true },
    ])
    expect(stepDeltas(6)).toEqual([
      { label: 'Verification failures', from: 0, to: 1, countUp: true },
      { label: 'Overdue', from: 0, to: 1, countUp: true },
      { label: 'Events recorded', from: 5, to: 7, countUp: true },
    ])
    expect(stepDeltas(7)).toEqual([
      { label: 'Plan version', from: 1, to: 2, countUp: false },
      { label: 'Events recorded', from: 7, to: 9, countUp: true },
    ])
    expect(stepDeltas(8)).toEqual([
      { label: 'Verified fixes', from: 0, to: 1, countUp: true },
      { label: 'Overdue', from: 1, to: 0, countUp: true },
      { label: 'Time to verified closure', from: null, to: '29 h 15 min', countUp: false },
      { label: 'Closed after target', from: null, to: '5 h 05 min', countUp: false },
      { label: 'Closed late', from: null, to: '1 of 1', countUp: false },
    ])
    for (let n = 1; n <= TOUR_STEP_COUNT; n++) expect(stepDeltas(n).length).toBeLessThanOrEqual(MAX_DELTAS)
  })

  it('rejects step numbers outside the script', () => {
    expect(() => stepDeltas(0)).toThrow()
    expect(() => stepDeltas(12)).toThrow()
  })

  it('the finale figures are the §9 outcome after step 8, formatted', () => {
    expect(finaleFigures(stateAfterStep(11))).toEqual([
      { label: 'Verified fixes', value: '1' },
      { label: 'Verification failures', value: '1' },
      { label: 'Time to verified closure', value: '29 h 15 min' },
      { label: 'Closed after target', value: '5 h 05 min' },
      { label: 'Closed late', value: '1 of 1' },
      { label: 'Events recorded', value: '12' },
    ])
  })

  it('the finale and the strip read the case from the state, not from a name: before any closure the late line is empty', () => {
    expect(finaleFigures(stateAfterStep(7)).find((f) => f.label === 'Closed late')).toEqual({ label: 'Closed late', value: 'n/a' })
    expect(finaleFigures(createSeed()).map((f) => f.value)).toEqual(['0', '0', 'n/a', 'n/a', 'n/a', '0'])
    // Explore mode can hold several cases: the durations follow the verified-closed one, wherever it sits in the list.
    const s = stateAfterStep(8)
    const mixed = { ...s, cases: [{ ...theCase(stateAfterStep(3)), id: 'C-002' }, theCase(s)] }
    expect(finaleFigures(mixed).map((f) => f.value)).toEqual(['1', '1', '29 h 15 min', '5 h 05 min', '1 of 1', '12'])
  })
})

describe('spotlight geometry (pure)', () => {
  it('padBox grows a box by the padding and clamps it to the viewport', () => {
    expect(SPOTLIGHT_PAD).toBe(8) // the browser tests carry the same number
    expect(padBox({ top: 100, left: 50, width: 200, height: 40 }, 8, 1000, 800)).toEqual({ top: 92, left: 42, width: 216, height: 56 })
    expect(padBox({ top: 2, left: 2, width: 996, height: 796 }, 8, 1000, 800)).toEqual({ top: 0, left: 0, width: 1000, height: 800 })
    expect(padBox({ top: -30, left: 10, width: 100, height: 20 }, 8, 1000, 800)).toEqual({ top: 0, left: 2, width: 116, height: 0 })
  })

  it('connectorPath is one cubic from the rail to the target with the handles at the midpoint', () => {
    expect(connectorPath({ x: 900, y: 120 }, { x: 600, y: 300 })).toBe('M900 120 C750 120, 750 300, 600 300')
  })

  it('scrollDeltaFor centres the target in the part of the viewport the sheet leaves free', () => {
    // 844 px phone, 340 px sheet and tab bar: 504 px visible. A 100 px target at 700 px moves up to the centre.
    expect(scrollDeltaFor({ top: 700, left: 0, width: 300, height: 100 }, 844, 340)).toBe(700 - (504 - 100) / 2)
    // Already fully visible with the margin: no scroll.
    expect(scrollDeltaFor({ top: 200, left: 0, width: 300, height: 100 }, 844, 340)).toBe(0)
    // Taller than the free area: align its top to the margin instead of hiding its head.
    expect(scrollDeltaFor({ top: 300, left: 0, width: 300, height: 900 }, 844, 340)).toBe(300 - 16)
    // Above the fold.
    expect(scrollDeltaFor({ top: -250, left: 0, width: 300, height: 100 }, 844, 0)).toBe(-250 - (844 - 100) / 2)
  })

  it('progressRatio runs from 0 at step 1 to 1 at the last step', () => {
    expect(progressRatio(1)).toBe(0)
    expect(progressRatio(TOUR_STEP_COUNT)).toBe(1)
    expect(progressRatio(6)).toBe(0.5)
  })
})

interface Rule {
  prelude: string
  body: string
  ancestors: string[]
}

/** Flattens a stylesheet into its rules: each block's prelude, its own declarations and the at-rules around it. */
function rulesOf(css: string): Rule[] {
  const out: Rule[] = []
  const stack: { prelude: string; text: string }[] = []
  let text = ''
  for (const ch of css.replace(/\/\*[\s\S]*?\*\//g, '')) {
    if (ch === '{') {
      stack.push({ prelude: text.trim(), text: '' })
      text = ''
    } else if (ch === '}') {
      const block = stack.pop()
      if (!block) throw new Error('unbalanced stylesheet')
      out.push({ prelude: block.prelude, body: (block.text + text).trim(), ancestors: stack.map((b) => b.prelude) })
      text = ''
    } else {
      text += ch
    }
  }
  return out
}

const NO_PREFERENCE = '@media (prefers-reduced-motion: no-preference)'
const MOTION_SCOPE = "html:not([data-tour-motion='off'])"
const declaration = (rule: Rule, property: string): string | undefined =>
  rule.body
    .split(';')
    .map((d) => d.trim())
    .find((d) => d.startsWith(`${property}:`))
    ?.slice(property.length + 1)
    .trim()

describe('motion budget and the pulse cap are pinned to the stylesheet', () => {
  const components = rulesOf(readFileSync(new URL('../src/app/styles/components.css', import.meta.url), 'utf8'))
  const global = rulesOf(readFileSync(new URL('../src/app/styles/global.css', import.meta.url), 'utf8'))
  const ruleFor = (rules: Rule[], ending: string): Rule => {
    const found = rules.filter((r) => r.prelude.endsWith(ending))
    expect(found, `one rule ends with ${ending}`).toHaveLength(1)
    return found[0]!
  }

  it('the pulse runs PULSE_CYCLES times and then rests: no rule on the pulse class is infinite', () => {
    expect(PULSE_CYCLES).toBe(3)
    const pulseRules = components.filter((r) => /\.pulse\b/.test(r.prelude))
    expect(pulseRules.length).toBeGreaterThan(0)
    for (const r of pulseRules) {
      expect(r.body, `${r.prelude} never runs for ever`).not.toContain('infinite')
      const shorthand = declaration(r, 'animation')
      if (shorthand) {
        // `pulse 1.2s ease-out 3`: the one bare number is the iteration count.
        const count = shorthand.split(/\s+/).find((token) => /^\d+$/.test(token))
        expect(count, `${r.prelude} runs a counted number of times`).toBe(String(PULSE_CYCLES))
      }
      expect(declaration(r, 'animation-iteration-count') ?? String(PULSE_CYCLES)).toBe(String(PULSE_CYCLES))
    }
    expect(components.some((r) => r.prelude === '@keyframes pulse')).toBe(true)
  })

  it('the tour-only durations in the stylesheet equal TOUR_MOTION, declaration by declaration', () => {
    expect(TOUR_MOTION).toEqual({ glideMs: 450, connectorMs: 350, countUpMs: 600, sweepMs: 900, finaleMs: 900, mountWaitMs: 1500 })
    const spotlight = ruleFor(global, `${MOTION_SCOPE} .spotlight`)
    expect(declaration(spotlight, 'transition')).toMatch(new RegExp(`^top ${TOUR_MOTION.glideMs}ms`))
    expect(declaration(spotlight, 'animation')).toMatch(new RegExp(`^spotlight-glide ${TOUR_MOTION.glideMs}ms`))
    expect(declaration(ruleFor(global, `${MOTION_SCOPE} .connector__path`), 'animation')).toMatch(new RegExp(`^connector-draw ${TOUR_MOTION.connectorMs}ms`))
    expect(declaration(ruleFor(global, `${MOTION_SCOPE} .spotlight--finale`), 'animation')).toMatch(new RegExp(`^finale-fade ${TOUR_MOTION.finaleMs}ms`))
    expect(declaration(ruleFor(components, `${MOTION_SCOPE} [data-tour-sweep='true'] .flow__arrow`), 'animation')).toMatch(new RegExp(`^sweep ${TOUR_MOTION.sweepMs}ms`))
  })

  it('every tour animation sits inside the no-preference media block and under the Motion switch scope', () => {
    // Keyframes may be declared anywhere; every rule that plays one must be reduced-motion gated and switchable.
    const names = ['spotlight-glide', 'spotlight-beat', 'connector-draw', 'finale-fade', 'sweep']
    const all = [...global, ...components]
    for (const name of names) {
      expect(all.some((r) => r.prelude === `@keyframes ${name}`), `${name} is declared`).toBe(true)
      const players = all.filter((r) => new RegExp(`animation(?:-name)?:[^;]*\\b${name}\\b`).test(r.body))
      expect(players.length, `${name} is played`).toBeGreaterThan(0)
      for (const r of players) {
        expect(r.ancestors, `${r.prelude} plays ${name} inside the no-preference block`).toContain(NO_PREFERENCE)
        expect(r.prelude.startsWith(MOTION_SCOPE), `${r.prelude} plays ${name} under the Motion switch scope`).toBe(true)
      }
    }
    // The ring's glide and the tracking override that cancels it while the page scrolls live under the same scope.
    expect(declaration(ruleFor(global, `${MOTION_SCOPE} .spotlight--tracking`), 'transition')).toBe('none')
  })
})
