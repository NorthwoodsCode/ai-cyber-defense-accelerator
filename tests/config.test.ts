import { describe, expect, it } from 'vitest'
import { CSP, CSP_DIRECTIVES, SITE_BASE, SITE_URL } from '../src/app/site'

describe('site constants (spec §5, §14)', () => {
  // Forks: update SITE_BASE, SITE_URL and REPO_URL in src/app/site.ts, or this check fails in CI on purpose.
  it('base path is the GitHub Pages project path for this repository', () => {
    expect(SITE_BASE).toBe('/ai-cyber-defense-accelerator/')
    const repo = process.env.GITHUB_REPOSITORY
    if (repo) {
      const name = repo.split('/')[1]
      expect(SITE_BASE).toBe(`/${name}/`)
    }
  })

  it('site URL ends with the base path', () => {
    expect(SITE_URL.endsWith(SITE_BASE)).toBe(true)
    expect(SITE_URL.startsWith('https://')).toBe(true)
  })

  it('CSP carries every spec §5 directive and nothing is loosened', () => {
    const required = [
      "default-src 'self'",
      "connect-src 'none'",
      "img-src 'self' data:",
      "base-uri 'self'",
      "form-action 'none'",
    ]
    for (const directive of required) {
      expect(CSP_DIRECTIVES).toContain(directive)
    }
    expect(CSP_DIRECTIVES).toHaveLength(required.length)
    expect(CSP).toBe(CSP_DIRECTIVES.join('; '))
    expect(CSP).not.toContain('unsafe')
  })
})
