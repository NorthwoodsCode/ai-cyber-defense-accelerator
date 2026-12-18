import { describe, expect, it } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'

const DOMAIN_DIR = join(import.meta.dirname, '..', 'src', 'domain')

describe('domain boundary (spec §5: src/domain imports nothing from React or the DOM)', () => {
  const files = readdirSync(DOMAIN_DIR).filter((f) => f.endsWith('.ts'))

  it('contains the modules the spec and plan name', () => {
    const expected = ['audit.ts', 'clock.ts', 'dedupe.ts', 'ledger.ts', 'metrics.ts', 'pilot.ts', 'priority.ts', 'readiness.ts', 'replayFrames.ts', 'seed.ts', 'session.ts', 'tour.ts', 'types.ts', 'value.ts', 'waiting.ts', 'workflow.ts']
    expect(files.sort()).toEqual(expected)
  })

  it.each(files.map((f) => [f]))('%s has no React, router, icon or DOM dependency', (file) => {
    const raw = readFileSync(join(DOMAIN_DIR, file), 'utf8')
    // Comments may name the DOM to explain the boundary; code may not.
    const src = raw.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
    const imports = [...src.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((m) => m[1]!)
    for (const spec of imports) {
      expect(spec, `${file} imports ${spec}`).not.toMatch(/^(react|react-dom|react-router|lucide-react)(\/|$)/)
      expect(spec, `${file} imports ${spec}`).toMatch(/^\.\.?\//)
    }
    for (const token of ['window', 'document', 'sessionStorage', 'localStorage', 'navigator', 'fetch(', 'setTimeout', 'Date.now', 'Math.random']) {
      const escaped = token.replace(/[.(]/g, '\\$&')
      expect(src, `${file} references ${token}`).not.toMatch(new RegExp(`(^|[^A-Za-z0-9_'"\`])${escaped}(?![A-Za-z0-9_])`, 'm'))
    }
  })
})
