import { readFileSync } from 'node:fs'
import { THEME_KEY } from '../src/app/theme'
import { describe, expect, it } from 'vitest'
import { CSP, CSP_DIRECTIVES, SITE_BASE, SITE_DESCRIPTION, SITE_TITLE, SITE_URL } from '../src/app/site'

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

  it('CSP only allows the Umami collection path for connections, with local scripts', () => {
    const required = [
      "default-src 'self'",
      "connect-src https://gateway.umami.is/api/send",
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

  it('index.html carries the title and description from site.ts, so the two cannot drift', () => {
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
    expect(html).toContain(`<title>${SITE_TITLE}</title>`)
    expect(html).toContain(`<meta name="description" content="${SITE_DESCRIPTION}" />`)
  })

  it('the pre-paint theme script in public/ reads the same key as the theme module and is loaded by index.html', () => {
    const script = readFileSync(new URL('../public/theme-init.js', import.meta.url), 'utf8')
    const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
    expect(script).toContain(`localStorage.getItem('${THEME_KEY}')`)
    expect(script).toContain('prefers-color-scheme: dark')
    expect(html).toContain('<script src="%BASE_URL%theme-init.js"></script>')
  })
})
