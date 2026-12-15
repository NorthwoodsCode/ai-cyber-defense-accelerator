/** Single source of truth for site constants. Tested in tests/config.test.ts. */

/** Must equal "/<repository name>/" for a GitHub Pages project site. */
export const SITE_BASE = '/ai-cyber-defense-accelerator/'

export const SITE_URL = 'https://northwoodscode.github.io/ai-cyber-defense-accelerator/'

export const REPO_URL = 'https://github.com/NorthwoodsCode/ai-cyber-defense-accelerator'

/** Link preview image (spec §15, D-12): a 1200×630 screenshot written by `npm run og`. Absolute, so mail and chat clients can fetch it. */
export const OG_IMAGE_URL = `${SITE_URL}og-image.png`

export const SITE_TITLE = 'AI Cyber Defense Accelerator — demo edition'

export const SITE_DESCRIPTION =
  'Independent demonstration of how AI-assisted security findings become owned, approved and verified remediation work. Fictional data. No live AI or enterprise connection.'

/** Spec §5. Injected into the production build only; the dev server needs a socket for hot reload. */
export const CSP_DIRECTIVES = [
  "default-src 'self'",
  "connect-src https://gateway.umami.is/api/send",
  "img-src 'self' data:",
  "base-uri 'self'",
  "form-action 'none'",
] as const

export const CSP = CSP_DIRECTIVES.join('; ')

export const BANNER_TEXT = 'Independent demonstration • Fictional data • No live AI or enterprise connection'
