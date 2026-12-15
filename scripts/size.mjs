// JavaScript budget check (spec §13.2): sum of gzip -9 over dist/assets/*.js must stay at or under 200 KB.
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'

const LIMIT_BYTES = 200 * 1024
const dir = join('dist', 'assets')
let total = 0

for (const file of readdirSync(dir).filter((name) => name.endsWith('.js')).sort()) {
  const gz = gzipSync(readFileSync(join(dir, file)), { level: 9 }).length
  total += gz
  console.log(`${file.padEnd(32)} ${(gz / 1024).toFixed(1).padStart(7)} KB gzipped`)
}

for (const file of ['analytics.js', 'umami/script.js']) {
  const gz = gzipSync(readFileSync(join('dist', file)), { level: 9 }).length
  total += gz
  console.log(`${file.padEnd(32)} ${(gz / 1024).toFixed(1).padStart(7)} KB gzipped`)
}
console.log(`${'total'.padEnd(32)} ${(total / 1024).toFixed(1).padStart(7)} KB gzipped (limit 200.0 KB)`)
if (total > LIMIT_BYTES) {
  console.error('JavaScript budget exceeded')
  process.exit(1)
}
