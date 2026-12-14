import { describe, expect, it } from 'vitest'
import { describeEvent } from '../src/app/describe'
import { stateAfterStep } from '../src/domain/tour'
import { SIMULATED_LABEL } from '../src/domain/workflow'
import { cmd, ok, submitted } from './helpers'

describe('event lines for the timeline', () => {
  it('describes every scripted event in plain language', () => {
    const lines = stateAfterStep(8).events.map((e) => describeEvent(e).text)
    expect(lines).toEqual([
      'Avery confirmed F02 as a duplicate of F01',
      'Avery opened C-001 for F01',
      'Avery assigned C-001 to Jordan',
      'Jordan submitted plan v1',
      'Morgan approved plan v1',
      'Jordan recorded remediation for plan v1',
      'Morgan recorded verification attempt 1: failed',
      'Jordan submitted plan v2',
      'Morgan approved plan v2',
      'Jordan recorded remediation for plan v2',
      'Morgan recorded verification attempt 2: passed',
      'Morgan closed C-001 as verified',
    ])
  })

  it('labels simulated remediation and fixture-driven verification', () => {
    const events = stateAfterStep(8).events
    expect(describeEvent(events[5]!).note).toBe(SIMULATED_LABEL)
    expect(describeEvent(events[6]!).note).toBe('Result from fixture')
    expect(describeEvent(events[0]!).note).toBeNull()
  })

  it('describes rejections, duplicate rejections and clock advances', () => {
    const s = ok(submitted(), cmd('REJECT_PLAN', 'morgan', 'C-001', { reason: 'Evidence too vague.' }))
    expect(describeEvent(s.events.at(-1)!).text).toBe('Morgan rejected plan v1: Evidence too vague.')
    const t = ok(s, cmd('ADVANCE_CLOCK', 'avery'))
    expect(describeEvent(t.events.at(-1)!).text).toBe('Avery advanced the clock one day')
  })
})
