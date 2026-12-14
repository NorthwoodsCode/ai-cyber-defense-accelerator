import { describe, expect, it } from 'vitest'
import {
  SEED_CLOCK, addDays, addMinutes, compareTimes, diffMinutes, dueAtFor, formatDuration, formatScenarioTime, isBefore,
  isOverdue, isScenarioTime, scenarioTime,
} from '../src/domain/clock'
import { at, closed, failed, theCase } from './helpers'

describe('scenario clock (spec §7.4)', () => {
  it('anchors Day 1 at 2027-01-11 and never shows a calendar date', () => {
    expect(SEED_CLOCK).toBe('2027-01-11T09:00:00Z')
    expect(formatScenarioTime(SEED_CLOCK)).toBe('Day 1 · 09:00')
    expect(formatScenarioTime(at(2, '14:35'))).toBe('Day 2 · 14:35')
    expect(formatScenarioTime(addDays(SEED_CLOCK, 90))).toBe('Day 91 · 09:00')
    expect(formatScenarioTime(at(1, '00:05'))).toBe('Day 1 · 00:05')
    expect(formatScenarioTime('2027-01-10T23:59:00Z')).toBe('Day 0 · 23:59')
    expect(formatScenarioTime(SEED_CLOCK)).not.toMatch(/2027/)
  })

  it('adds minutes and days in UTC and keeps the Z suffix with no milliseconds', () => {
    expect(addMinutes(SEED_CLOCK, 30)).toBe('2027-01-11T09:30:00Z')
    expect(addMinutes(SEED_CLOCK, -30)).toBe('2027-01-11T08:30:00Z')
    expect(addDays(SEED_CLOCK, 1)).toBe('2027-01-12T09:00:00Z')
    expect(addDays('2027-01-31T09:00:00Z', 1)).toBe('2027-02-01T09:00:00Z')
    expect(diffMinutes(at(2, '14:35'), at(1, '09:20'))).toBe(29 * 60 + 15)
    expect(isBefore(at(1, '09:00'), at(1, '09:01'))).toBe(true)
    expect(isBefore(at(1, '09:01'), at(1, '09:01'))).toBe(false)
  })

  it('accepts only canonical scenario times from untrusted input', () => {
    expect(isScenarioTime(SEED_CLOCK)).toBe(true)
    expect(isScenarioTime(at(2, '14:35'))).toBe(true)
    for (const bad of [
      'garbage', '', null, undefined, 42, '2027-01-12', 'Jan 12 2027', '2027-01-11T09:00:00.000Z', '2027-01-11T09:00:00+02:00',
      '2027-02-30T09:00:00Z', '+275760-09-13T00:00:00Z', '9999-13-01T00:00:00Z',
    ]) {
      expect(isScenarioTime(bad), String(bad)).toBe(false)
    }
    expect(isScenarioTime('9999-12-31T23:59:59Z')).toBe(true)
  })

  it('compares instants, not strings, and rejects malformed input with a clear error', () => {
    expect(compareTimes('2027-01-01T10:00:00+02:00', '2027-01-01T09:00:00Z')).toBe(-1)
    expect(compareTimes(at(1, '09:00'), at(1, '09:00'))).toBe(0)
    expect(compareTimes(at(1, '09:01'), at(1, '09:00'))).toBe(1)
    expect(() => formatScenarioTime('garbage')).toThrow(/Invalid scenario time/)
    expect(() => addDays(SEED_CLOCK, 1e12)).toThrow(/out of range/)
    expect(() => addMinutes(SEED_CLOCK, Number.NaN)).toThrow(/out of range/)
    expect(() => scenarioTime(1, 'xx')).toThrow(/time of day/)
    expect(() => scenarioTime(1, '9')).toThrow(/time of day/)
    expect(() => scenarioTime(1, '24:00')).toThrow(/time of day/)
    expect(() => scenarioTime(1.5, '09:00')).toThrow(/scenario day/)
    expect(scenarioTime(2, '09:30')).toBe(at(2, '09:30'))
  })

  it('formats durations as hours and zero-padded minutes', () => {
    expect(formatDuration(29 * 60 + 15)).toBe('29 h 15 min')
    expect(formatDuration(5 * 60 + 5)).toBe('5 h 05 min')
    expect(formatDuration(45)).toBe('45 min')
    expect(formatDuration(0)).toBe('0 min')
    expect(formatDuration(120)).toBe('2 h 00 min')
    expect(formatDuration(-30)).toBe('−30 min')
    expect(formatDuration(-0.4)).toBe('0 min')
    expect(formatDuration(89.6)).toBe('1 h 30 min')
    expect(() => formatDuration(Number.NaN)).toThrow(/Invalid duration/)
    expect(() => formatDuration(Number.POSITIVE_INFINITY)).toThrow(/Invalid duration/)
  })

  it('computes due dates from the priority target', () => {
    expect(dueAtFor('P1', at(1, '09:30'))).toBe(at(2, '09:30'))
    expect(dueAtFor('P2', at(1, '09:30'))).toBe('2027-01-18T09:30:00Z')
  })

  it('a case is overdue when it is not verified-closed and dueAt is before the clock', () => {
    const open = theCase(failed())
    expect(isOverdue(open, open.dueAt!)).toBe(false)
    expect(isOverdue(open, addMinutes(open.dueAt!, 1))).toBe(true)
    const done = theCase(closed())
    expect(isOverdue(done, addDays(done.dueAt!, 10))).toBe(false)
    expect(isOverdue({ ...open, dueAt: null }, addDays(SEED_CLOCK, 400))).toBe(false)
  })
})
