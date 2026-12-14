import { defineConfig, type Plugin } from 'vitest/config'
import react from '@vitejs/plugin-react'
import { CSP, SITE_BASE } from './src/app/site.ts'

/** Adds the Content-Security-Policy meta tag to the production build only (spec §5). */
function cspMeta(): Plugin {
  return {
    name: 'acda-csp-meta',
    apply: 'build',
    transformIndexHtml(html) {
      return {
        html,
        tags: [
          {
            tag: 'meta',
            attrs: { 'http-equiv': 'Content-Security-Policy', content: CSP },
            injectTo: 'head-prepend',
          },
        ],
      }
    },
  }
}

export default defineConfig({
  base: SITE_BASE,
  plugins: [react(), cspMeta()],
  build: {
    target: 'es2022',
    sourcemap: false,
  },
  test: {
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
})
