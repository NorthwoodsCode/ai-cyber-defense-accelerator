import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { BANNER_TEXT, CSP } from '../src/app/site'
import { kpiValue, pressPrimary, rail, runTour, watchNetwork } from './helpers'

const SHOT_PROJECTS = new Set(['desktop', 'tablet', 'mobile'])

test('E01: all 11 steps by the primary button, KPIs after steps 2, 6 and 8, no foreign traffic, three screenshots', async ({ page, baseURL }, testInfo) => {
  test.slow()
  const net = await watchNetwork(page, baseURL!)
  await page.goto('./#/')
  await expect(page.getByRole('note')).toHaveText(BANNER_TEXT)
  await expect(page.locator('meta[http-equiv="Content-Security-Policy"]')).toHaveAttribute('content', CSP)
  await page.getByTestId('start-guided').click()
  await expect(rail(page)).toHaveAttribute('data-tour-step', '1')
  await expect(page.getByTestId('mode')).toHaveText('Guided')

  const shot = SHOT_PROJECTS.has(testInfo.project.name) ? resolve(process.cwd(), 'docs/screenshots', `dashboard-${testInfo.project.name}.png`) : null

  await runTour(page, async (n) => {
    if (n === 2) {
      // Navigation stays free in Guided mode; the rail offers Return to step.
      await page.goto('./#/')
      await expect(kpiValue(page, 'kpi-actionable')).toHaveText('5')
      await rail(page).getByTestId('tour-return').click()
      await expect(page).toHaveURL(/#\/findings$/)
    }
    if (n === 6) {
      await page.goto('./#/')
      await expect(kpiValue(page, 'kpi-overdue')).toHaveText('1')
      await expect(kpiValue(page, 'kpi-verified')).toHaveText('0')
      await expect(page.getByTestId('clock')).toHaveText('Day 2 · 10:00')
      await rail(page).getByTestId('tour-return').click()
      await expect(page).toHaveURL(/#\/cases\/C-001$/)
    }
    if (n === 8) {
      await expect(page).toHaveURL(/#\/$/)
      await expect(kpiValue(page, 'kpi-verified')).toHaveText('1')
      await expect(kpiValue(page, 'kpi-overdue')).toHaveText('0')
      await expect(kpiValue(page, 'kpi-awaiting')).toHaveText('0')
      if (shot) {
        mkdirSync(resolve(process.cwd(), 'docs/screenshots'), { recursive: true })
        await page.screenshot({ path: shot })
      }
    }
  })

  await expect(rail(page).getByTestId('tour-explore')).toBeVisible()
  await expect(rail(page).getByTestId('tour-restart')).toBeVisible()
  await expect(rail(page).getByTestId('tour-source')).toHaveAttribute('href', /github\.com/)

  expect(await net.violations()).toEqual([])
  expect(net.foreign).toEqual([])
  expect(net.failed).toEqual([])
  expect(net.consoleErrors).toEqual([])
})

test('E01 keyboard: → ← Esc after a mouse click; Space fires once on a focused button; keys idle while typing (D-08)', async ({ page }) => {
  await page.goto('./#/?tour=9')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '9')

  await rail(page).getByTestId('tour-primary').click()
  await expect(rail(page)).toHaveAttribute('data-tour-step', '10')
  await expect(rail(page).getByTestId('tour-primary')).toBeFocused()

  await page.keyboard.press('Space')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '11')
  await expect(rail(page)).not.toHaveAttribute('data-tour-finale', 'true')

  await page.keyboard.press('ArrowLeft')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '10')
  await expect(page).toHaveURL(/#\/value$/)

  const box = page.getByLabel('Events a month, number').first()
  await box.focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Escape')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '10')
  await expect(page.getByTestId('mode')).toHaveText('Guided')

  await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur())
  await page.keyboard.press('ArrowRight')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '11')
  await expect(page).toHaveURL(/#\/report$/)

  await page.keyboard.press('Escape')
  await expect(page.getByTestId('mode')).toHaveText('Explore')
  await expect(rail(page)).toHaveCount(0)
  await expect(page).toHaveURL(/#\/report$/)
})

/** Records, after the app's own listener has run, whether each keydown was claimed (defaultPrevented). */
async function armKeyRecorder(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __keys: Record<string, boolean> }
    w.__keys = {}
    window.addEventListener('keydown', (e) => {
      w.__keys[`${e.shiftKey ? 'Shift+' : ''}${e.ctrlKey ? 'Control+' : ''}${e.key}${e.repeat ? '(repeat)' : ''}`] = e.defaultPrevented
    })
  })
}

function claimedKeys(page: Page): Promise<Record<string, boolean>> {
  return page.evaluate(() => (window as unknown as { __keys: Record<string, boolean> }).__keys)
}

test('E01 keyboard, guarded: modifier keys and auto-repeat are left to the browser; the finale answers only Back and Esc (D-40)', async ({ page }) => {
  await page.goto('./#/?tour=2')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '2')
  await armKeyRecorder(page)

  await page.keyboard.press('ArrowRight')
  await expect(rail(page).getByTestId('tour-primary')).toHaveText(/^Next/)
  await expect(rail(page)).toHaveAttribute('data-tour-settled', 'true')

  // Browser and system shortcuts keep their modifier combinations; a held key does not fast-forward.
  await page.keyboard.press('Shift+ArrowRight')
  await page.keyboard.press('Control+ArrowRight')
  await page.keyboard.press('Shift+ArrowLeft')
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', repeat: true, bubbles: true, cancelable: true })))
  await expect(rail(page)).toHaveAttribute('data-tour-step', '2')
  await page.keyboard.press('ArrowRight')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '3')
  expect(await claimedKeys(page)).toMatchObject({ ArrowRight: true, 'Shift+ArrowRight': false, 'Control+ArrowRight': false, 'Shift+ArrowLeft': false, 'ArrowRight(repeat)': false })

  await page.goto('./#/?tour=11')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '11')
  await armKeyRecorder(page)
  await page.keyboard.press('ArrowRight')
  await expect(rail(page)).toHaveAttribute('data-tour-finale', 'true')
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Space')
  await expect(rail(page)).toHaveAttribute('data-tour-finale', 'true')
  expect(await claimedKeys(page)).toMatchObject({ ArrowRight: false, ' ': false })
  await page.keyboard.press('ArrowLeft')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '11')
  await expect(rail(page).getByTestId('tour-primary')).toHaveText(/^Finish/)
  expect((await claimedKeys(page)).ArrowLeft).toBe(true)
  await page.keyboard.press('ArrowRight')
  await expect(rail(page)).toHaveAttribute('data-tour-finale', 'true')
  await page.keyboard.press('Escape')
  await expect(page.getByTestId('mode')).toHaveText('Explore')
  await expect(rail(page)).toHaveCount(0)
})

test('with motion: a run disables the rail and hands focus back to the primary button when it ends (D-40)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-motion', 'needs the 500 ms pause between commands')
  await page.clock.install()
  await page.goto('./#/cases/C-001?tour=6')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '6')
  await page.clock.pauseAt(Date.now() + 60_000)

  const primary = rail(page).getByTestId('tour-primary')
  await primary.click()
  await expect(primary).toBeDisabled()
  await expect(primary).not.toBeFocused()
  await page.clock.runFor(1000)
  await expect(rail(page)).toHaveAttribute('data-tour-settled', 'true')
  await expect(primary).toHaveText(/^Next/)
  await expect(primary).toBeFocused()
})

test('with motion: a Reset confirmed while a step is paused between commands abandons the run; the fresh session stays untouched (D-38)', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-motion', 'needs the 500 ms pause between commands')
  await page.clock.install()
  await page.goto('./#/cases/C-001?tour=6')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '6')
  await page.clock.pauseAt(Date.now() + 60_000)

  // Step 6 has two commands; the first applies at once, the second waits 500 ms on the paused clock.
  await rail(page).getByTestId('tour-primary').click()
  await expect(rail(page)).toHaveAttribute('data-tour-settled', 'false')
  await page.getByTestId('reset-demo').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(page.getByTestId('mode')).toHaveText('Explore')
  await expect(page).toHaveURL(/#\/$/)

  // Let the paused run wake up: it must notice the reset and apply nothing to the fresh session.
  await page.clock.runFor(2000)
  await expect(page.getByTestId('mode')).toHaveText('Explore')
  await expect(page).toHaveURL(/#\/$/)
  await expect(rail(page)).toHaveCount(0)
  await expect(page.locator('[data-persona=avery]')).toHaveAttribute('aria-pressed', 'true')
  await expect(kpiValue(page, 'kpi-verified')).toHaveText('0')
  await expect(page.getByText('Nothing has happened yet')).toBeVisible()

  // The abandoned run wrote nothing: a reload restores the seed in Explore, duplicate still undecided.
  await page.reload()
  await expect(page.getByTestId('mode')).toHaveText('Explore')
  await expect(page.locator('[data-persona=avery]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Nothing has happened yet')).toBeVisible()
  await expect(rail(page)).toHaveCount(0)
  await page.goto('./#/findings')
  await expect(page.getByTestId('duplicate-suggestion')).toHaveCount(1)
})

test('E01 finale: Restart returns to step 1 on the overview; Explore freely keeps the state in Explore', async ({ page }) => {
  await page.goto('./#/?tour=11')
  await pressPrimary(page)
  await expect(rail(page)).toHaveAttribute('data-tour-finale', 'true')
  await rail(page).getByTestId('tour-restart').click()
  await expect(rail(page)).toHaveAttribute('data-tour-step', '1')
  await expect(page).toHaveURL(/#\/$/)
  await expect(kpiValue(page, 'kpi-verified')).toHaveText('0')

  await page.goto('./#/?tour=11')
  await pressPrimary(page)
  await rail(page).getByTestId('tour-explore').click()
  await expect(page.getByTestId('mode')).toHaveText('Explore')
  await expect(page).toHaveURL(/#\/$/)
  await expect(kpiValue(page, 'kpi-verified')).toHaveText('1')
})

test('E03: after load, go offline, then complete the tour with no failed request (D-13)', async ({ page, context, baseURL }) => {
  test.slow()
  const net = await watchNetwork(page, baseURL!)
  await page.goto('./#/')
  await expect(page.getByTestId('start-guided')).toBeVisible()
  await context.setOffline(true)
  await page.getByTestId('start-guided').click()
  await runTour(page)
  await expect(rail(page).getByTestId('tour-explore')).toBeVisible()
  expect(net.failed).toEqual([])
  expect(net.consoleErrors).toEqual([])
  await context.setOffline(false)
})

test('E05: print hides navigation and the rail, keeps the banner as a footer line, and fits one page (D-17)', async ({ page }) => {
  await page.goto('./#/?tour=11')
  await expect(page).toHaveURL(/#\/report$/)
  await expect(rail(page)).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.nav')).toBeHidden()
  await expect(rail(page)).toBeHidden()
  await expect(page.locator('.strip')).toBeHidden()
  await expect(page.getByTestId('print')).toBeHidden()
  const banner = page.getByRole('note')
  await expect(banner).toBeVisible()
  expect(await banner.evaluate((el) => getComputedStyle(el).position)).toBe('fixed')
  const pdf = await page.pdf({ format: 'Letter', printBackground: true })
  const pages = (pdf.toString('latin1').match(/\/Type\s*\/Page(?!s)/g) ?? []).length
  expect(pages).toBe(1)
  await page.emulateMedia({ media: null })

  // With the dark theme chosen, print still uses the light tokens (D-43): white page, dark text.
  await page.getByTestId('theme-toggle').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await page.emulateMedia({ media: 'print' })
  expect(await page.evaluate(() => [getComputedStyle(document.body).backgroundColor, getComputedStyle(document.body).color])).toEqual(['rgb(255, 255, 255)', 'rgb(17, 17, 17)'])
  const darkPdf = await page.pdf({ format: 'Letter', printBackground: true })
  expect((darkPdf.toString('latin1').match(/\/Type\s*\/Page(?!s)/g) ?? []).length).toBe(1)
  await page.emulateMedia({ media: null })
})

const ROUTES = ['/', '/findings', '/cases', '/cases/C-999', '/readiness', '/value', '/report', '/about', '/no-such-route']

test('E06: no horizontal scroll on any route, in Explore and with the rail open (D-17)', async ({ page }) => {
  const check = async (label: string) => {
    const m = await page.evaluate(() => ({
      doc: document.documentElement.scrollWidth,
      body: document.body.scrollWidth,
      client: document.documentElement.clientWidth,
    }))
    expect(m.doc, `${label}: document width`).toBeLessThanOrEqual(m.client)
    expect(m.body, `${label}: body width`).toBeLessThanOrEqual(m.client)
  }
  for (const route of ROUTES) {
    await page.goto(`./#${route}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await check(route)
  }
  await page.goto('./#/?tour=4')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '4')
  await check('guided /cases/C-001')
  for (const route of ROUTES) {
    await page.goto(`./#${route}`)
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
    await check(`guided ${route}`)
  }
})
