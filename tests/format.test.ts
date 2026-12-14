import { describe, expect, it } from 'vitest'
import { formatHours, formatMoney, formatNumber, formatOf, formatPercent } from '../src/app/format'

const MINUS = '−'

describe('display formatting (spec §11 figures)', () => {
  it('formats money as whole dollars with a true minus sign', () => {
    expect(formatMoney(22680)).toBe('$22,680')
    expect(formatMoney(-1760)).toBe(`${MINUS}$1,760`)
    expect(formatMoney(-10424)).toBe(`${MINUS}$10,424`)
    expect(formatMoney(0)).toBe('$0')
    expect(formatMoney(-0.2)).toBe('$0')
    expect(formatMoney(7400.4)).toBe('$7,400')
  })

  it('formats hours to one decimal and never shows a signed zero', () => {
    expect(formatHours(378)).toBe('378.0 h')
    expect(formatHours(-50.4)).toBe(`${MINUS}50.4 h`)
    expect(formatHours(7.269)).toBe('7.3 h')
    expect(formatHours(123.333)).toBe('123.3 h')
    expect(formatHours(-0.01)).toBe('0.0 h')
  })

  it('formats ratios as percentages', () => {
    expect(formatPercent(0.1817)).toBe('18.2%')
    expect(formatPercent(0)).toBe('0.0%')
    expect(formatPercent(-0.05)).toBe(`${MINUS}5.0%`)
    expect(formatPercent(0.7, 0)).toBe('70%')
  })

  it('formats counts', () => {
    expect(formatNumber(1284)).toBe('1,284')
    expect(formatNumber(6)).toBe('6')
    expect(formatOf(0, 9)).toBe('0 of 9')
  })
})
