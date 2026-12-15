// Link preview image (spec §15, D-12): a real 1200×630 screenshot of the production build, written to public/og-image.png.
// Needs dist/ from `npm run build`; `npm run og` does both. The capture state and scale are recorded as D-45 in docs/build-plan.md.
import { existsSync, writeFileSync } from 'node:fs'
import { preview } from 'vite'
import { chromium } from '@playwright/test'
import { SITE_BASE } from '../src/app/site.ts'

const OUT = 'public/og-image.png'
const WIDTH = 1200
const HEIGHT = 630
// The desktop layout at 1600×840 CSS px, rendered at 0.75 device pixels per CSS px, is exactly 1200×630 image px.
const SCALE = 0.75
const PORT = 4190

if (!existsSync('dist/index.html')) {
  console.error('dist/index.html is missing: run `npm run build` first (or `npm run og`, which builds)')
  process.exit(1)
}

const server = await preview({ preview: { port: PORT, strictPort: true, open: false }, logLevel: 'error' })
const base = `http://localhost:${PORT}${SITE_BASE}`
const browser = await chromium.launch()
try {
  const context = await browser.newContext({
    viewport: { width: WIDTH / SCALE, height: HEIGHT / SCALE },
    deviceScaleFactor: SCALE,
    colorScheme: 'light',
    reducedMotion: 'reduce',
  })
  const page = await context.newPage()
  const failures = []
  page.on('pageerror', (e) => failures.push(`pageerror ${e.message}`))
  page.on('console', (m) => { if (m.type() === 'error') failures.push(`console ${m.text()}`) })

  // Deep link to step 8, run it (the recorded fix passes verification and the case closes), then leave Guided mode so the
  // dashboard fills the width: one verified fix, nothing overdue, the pipeline full from observed to verified.
  await page.goto(`${base}#/?tour=8`)
  const rail = page.getByRole('region', { name: 'Guided demo' })
  const primary = rail.getByTestId('tour-primary')
  const before = (await primary.textContent()) ?? ''
  await primary.click()
  await page.waitForFunction(
    ([label]) => {
      const button = document.querySelector('[data-testid="tour-primary"]')
      const error = document.querySelector('[data-testid="tour-error"]')
      return Boolean(error) || (button !== null && button.textContent !== label)
    },
    [before],
    { timeout: 15_000 },
  )
  if ((await rail.getByTestId('tour-error').count()) > 0) throw new Error(`step 8 failed: ${await rail.getByTestId('tour-error').textContent()}`)
  await page.waitForSelector('[data-tour-step="8"][data-tour-settled="true"]')
  await page.getByText('Closed after a passed check').first().waitFor()
  await rail.getByTestId('exit-tour').click()
  await page.waitForSelector('[data-tour-step]', { state: 'detached' })
  await page.evaluate(async () => {
    await document.fonts.ready
    await Promise.all(document.getAnimations().map((a) => a.finished.catch(() => undefined)))
  })
  // Capture to memory and check it before anything touches the tracked file.
  const png = await page.screenshot({ type: 'png' })
  if (failures.length > 0) throw new Error(`page reported errors: ${failures.join('; ')}`)
  const [width, height] = [png.readUInt32BE(16), png.readUInt32BE(20)]
  if (width !== WIDTH || height !== HEIGHT) throw new Error(`capture is ${width}×${height}, expected ${WIDTH}×${HEIGHT}`)
  writeFileSync(OUT, png)
  console.log(`${OUT} ${width}×${height}, ${(png.length / 1024).toFixed(1)} KB`)
} finally {
  await browser.close()
  await server.close()
}
