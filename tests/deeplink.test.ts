import { describe, expect, it } from 'vitest'
import { parseTourParam } from '../src/app/deepLink'

describe('deep link ?tour=N (spec §4.3, D-07)', () => {
  it('accepts integers 1–11 anywhere in the hash query', () => {
    expect(parseTourParam('#/?tour=6')).toBe(6)
    expect(parseTourParam('#/?tour=1')).toBe(1)
    expect(parseTourParam('#/?tour=11')).toBe(11)
    expect(parseTourParam('#/cases/C-001?tour=3')).toBe(3)
    expect(parseTourParam('#/?x=1&tour=5')).toBe(5)
    expect(parseTourParam('#/?tour=06')).toBe(6)
  })

  it('ignores everything else', () => {
    const bad = ['', '#/', '#/?tour=0', '#/?tour=12', '#/?tour=-1', '#/?tour=6.0', '#/?tour=abc', '#/?tour=', '#/?tour=1e1', '#/?step=6', '#/?tour=006']
    for (const hash of bad) expect(parseTourParam(hash), hash).toBeNull()
  })
})
