import { defineConfig, devices } from '@playwright/test'
import { SITE_BASE } from './src/app/site.ts'

const port = 4173
/** Ends with the Pages base path and a trailing slash. Navigate with page.goto('./...'). */
const baseURL = `http://localhost:${port}${SITE_BASE}`

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    ...devices['Desktop Chrome'],
    baseURL,
    reducedMotion: 'reduce',
    trace: 'retain-on-failure',
  },
  projects: [
    { name: 'desktop', use: { viewport: { width: 1440, height: 900 } } },
    { name: 'tablet', use: { viewport: { width: 820, height: 1180 }, hasTouch: true } },
    { name: 'mobile', use: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } },
    {
      name: 'desktop-motion',
      use: { viewport: { width: 1440, height: 900 }, reducedMotion: 'no-preference' },
      timeout: 20_000,
    },
  ],
  webServer: {
    command: 'npm run build && npm run preview',
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
})
