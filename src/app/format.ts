/** Display formatting. Locale is fixed to en-US so every viewer sees the same figures. */

const MINUS = '−'

function signed(negative: boolean, body: string): string {
  return negative ? `${MINUS}${body}` : body
}

/** `$22,680`, `−$10,424`. Whole dollars. */
export function formatMoney(n: number): string {
  const abs = Math.abs(Math.round(n))
  return signed(n < 0 && abs > 0, `$${abs.toLocaleString('en-US')}`)
}

/** `378.0 h`, `−50.4 h`. */
export function formatHours(n: number, digits = 1): string {
  const rounded = Number(Math.abs(n).toFixed(digits))
  return signed(n < 0 && rounded > 0, `${rounded.toFixed(digits)} h`)
}

/** `18.2%` from a ratio of 0.1817. */
export function formatPercent(ratio: number, digits = 1): string {
  const rounded = Number(Math.abs(ratio * 100).toFixed(digits))
  return signed(ratio < 0 && rounded > 0, `${rounded.toFixed(digits)}%`)
}

/** `1,284`. */
export function formatNumber(n: number): string {
  return signed(n < 0, Math.abs(n).toLocaleString('en-US'))
}

/** `1 event`, `12 events`. */
export function formatCount(n: number, noun: string, plural = `${noun}s`): string {
  return `${formatNumber(n)} ${n === 1 ? noun : plural}`
}

/** `6 of 9`. */
export function formatOf(part: number, whole: number): string {
  return `${formatNumber(part)} of ${formatNumber(whole)}`
}
