import { mkdirSync } from 'node:fs'
import { resolve } from 'node:path'
import { expect, test, type Page } from '@playwright/test'
import { BANNER_TEXT, CSP } from '../src/app/site'
import { kpiValue, pressPrimary, rail, runTour, watchNetwork } from './helpers'

const SHOT_PROJECTS = new Set(['desktop', 'tablet', 'mobile'])

/** The spotlight target once step n's commands are in (D-47): the element the ring sits on after the press. */
const DONE_TARGETS: Record<number, string> = { 1: 'pipeline', 2: 'observations', 3: 'priority', 4: 'current-plan', 5: 'approval', 6: 'attempts', 7: 'approval', 8: 'pipeline', 9: 'requirements', 10: 'shared', 11: 'report' }

const spotlight = (page: Page) => page.getByTestId('tour-spotlight')
/** The ring's distance from its target: SPOTLIGHT_PAD in src/app/tourUi.ts, pinned there by tests/tourfx.test.ts (the app module pulls the scenario JSON, which this runner cannot import). */
const SPOTLIGHT_PAD = 8

type Edges = [left: number, top: number, right: number, bottom: number]
const edgesOf = (el: Element): Edges => {
  const r = el.getBoundingClientRect()
  return [r.left, r.top, r.right, r.bottom]
}

/**
 * The ring names the target and sits SPOTLIGHT_PAD outside the part of it that is inside the viewport, every edge
 * within 2 px: a stale ring from the previous target, an oversized one or a target scrolled out of view all fail.
 */
async function expectSpotlightOver(page: Page, key: string): Promise<void> {
  await expect(spotlight(page)).toHaveAttribute('data-tour-spotlight', key)
  await expect
    .poll(
      async () => {
        const [ring, target, view] = await Promise.all([
          spotlight(page).evaluate(edgesOf),
          page.locator(`[data-tour-target="${key}"]`).first().evaluate(edgesOf),
          page.evaluate(() => [window.innerWidth, window.innerHeight]),
        ])
        const want: Edges = [Math.max(0, target[0] - SPOTLIGHT_PAD), Math.max(0, target[1] - SPOTLIGHT_PAD), Math.min(view[0]!, target[2] + SPOTLIGHT_PAD), Math.min(view[1]!, target[3] + SPOTLIGHT_PAD)]
        if (want[2] - want[0] <= 0 || want[3] - want[1] <= 0) return `target outside the viewport: ${target.map(Math.round).join(',')}`
        const off = ring.map((edge, i) => Math.abs(edge - want[i]!))
        return off.every((d) => d <= 2) ? 'ok' : `ring ${ring.map(Math.round).join(',')} wanted ${want.map(Math.round).join(',')}`
      },
      { message: `the spotlight frames ${key}` },
    )
    .toBe('ok')
}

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
    await expectSpotlightOver(page, DONE_TARGETS[n]!)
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
      await expect(page.getByTestId('kpi-closed-late')).toHaveText('Closed late: no verified closures yet')
      await rail(page).getByTestId('tour-return').click()
      await expect(page).toHaveURL(/#\/cases\/C-001$/)
    }
    if (n === 8) {
      await expect(page).toHaveURL(/#\/$/)
      await expect(kpiValue(page, 'kpi-verified')).toHaveText('1')
      await expect(kpiValue(page, 'kpi-overdue')).toHaveText('0')
      await expect(kpiValue(page, 'kpi-awaiting')).toHaveText('0')
      await expect(page.getByTestId('kpi-closed-late')).toHaveText('Closed late: 1 of 1')
      if (shot) {
        mkdirSync(resolve(process.cwd(), 'docs/screenshots'), { recursive: true })
        await page.screenshot({ path: shot })
      }
    }
    if (n === 11) {
      await expect(page).toHaveURL(/#\/report$/)
      await expect(page.getByTestId('report-closed-late')).toHaveText('1 of 1')
    }
  })

  await expect(rail(page).getByTestId('tour-explore')).toBeVisible()
  await expect(rail(page).getByTestId('tour-restart')).toBeVisible()
  await expect(rail(page).getByTestId('tour-source')).toHaveAttribute('href', /github\.com/)
  await expect(spotlight(page)).toHaveAttribute('data-tour-spotlight', 'main')
  await expect(spotlight(page)).toHaveClass(/spotlight--finale/)
  await expect(rail(page).getByTestId('tour-stats').getByRole('listitem')).toHaveText([/^1Verified fixes$/, /^1Verification failures$/, /^29 h 15 minTime to verified closure$/, /^5 h 05 minClosed after target$/, /^1 of 1Closed late$/, /^12Events recorded$/])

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

test('E05: print hides navigation and the rail, keeps the banner as a footer line, and fits one page (D-17)', async ({ page }, testInfo) => {
  await page.goto('./#/?tour=11')
  await expect(page).toHaveURL(/#\/report$/)
  await expect(rail(page)).toBeVisible()
  // The spotlight (and, beside a side column, the connector) are on screen before print and gone in it (D-47).
  await expectSpotlightOver(page, 'report')
  await expect(spotlight(page)).toBeVisible()
  const connector = page.getByTestId('tour-connector')
  if (testInfo.project.name.startsWith('desktop')) await expect(connector).toBeVisible()
  await page.emulateMedia({ media: 'print' })
  await expect(page.locator('.nav')).toBeHidden()
  await expect(rail(page)).toBeHidden()
  await expect(spotlight(page)).toBeHidden()
  await expect(connector).toBeHidden()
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

test('D-47 spotlight: step 6 rings the verification section, then the attempts table; the strip and the log say what changed', async ({ page }, testInfo) => {
  // The event log is a side-column extra: the bottom sheet under 1024 px keeps the strip and hides the log.
  const wide = testInfo.project.name !== 'tablet' && testInfo.project.name !== 'mobile'
  await page.goto('./#/cases/C-001?tour=6')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '6')
  await expect(spotlight(page)).toHaveAttribute('aria-hidden', 'true')
  expect(await spotlight(page).evaluate((el) => [getComputedStyle(el).pointerEvents, getComputedStyle(el).position])).toEqual(['none', 'fixed'])
  await expectSpotlightOver(page, 'verification')
  await expect(rail(page).getByTestId('tour-strip')).toHaveCount(0)
  const log = rail(page).getByTestId('tour-log')
  await expect(log).toHaveAttribute('aria-live', 'off')
  if (wide) {
    await expect(log.getByRole('listitem')).toHaveCount(5)
    await expect(log.getByRole('listitem').last()).toHaveText('Day 1 · 11:30 · Morgan approved plan v1')
  } else {
    await expect(log).toBeHidden()
  }

  await pressPrimary(page)
  await expectSpotlightOver(page, 'attempts')
  await expect(spotlight(page)).toHaveClass(/spotlight--critical/)
  const strip = rail(page).getByTestId('tour-strip')
  await expect(strip).toHaveAttribute('aria-label', 'What changed')
  await expect(strip.getByRole('listitem')).toHaveText([/^Verification failures0\s*→\s*to\s*1$/, /^Overdue0\s*→\s*to\s*1$/, /^Events recorded5\s*→\s*to\s*7$/])
  await expect(rail(page).getByRole('status')).toHaveText('Step 6 of 11: The fix that did not hold. Verification failures 0 to 1. Overdue 0 to 1. Events recorded 5 to 7.')
  if (wide) await expect(log.getByRole('listitem').last()).toHaveText('Day 2 · 10:00 · Morgan recorded verification attempt 1: failed')
  // Back to the before state: the strip goes, the ring returns to the section.
  await rail(page).getByTestId('tour-back').click()
  await expect(rail(page)).toHaveAttribute('data-tour-step', '5')
  await expect(rail(page).getByTestId('tour-strip')).toHaveCount(0)
  await expectSpotlightOver(page, 'approval')
})

test('D-47 spotlight: step 8 lands on the overview with the pipeline ringed and the closure figures in the strip', async ({ page }) => {
  await page.goto('./#/cases/C-001?tour=8')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '8')
  await expectSpotlightOver(page, 'verification')
  await pressPrimary(page)
  await expect(page).toHaveURL(/#\/$/)
  await expectSpotlightOver(page, 'pipeline')
  await expect(spotlight(page)).not.toHaveClass(/spotlight--critical/)
  await expect(rail(page).getByTestId('tour-strip').getByRole('listitem')).toHaveText([/^Verified fixes0\s*→\s*to\s*1$/, /^Overdue1\s*→\s*to\s*0$/, /^Time to verified closure29 h 15 min$/, /^Closed after target5 h 05 min$/, /^Closed late1 of 1$/])
  // progressRatio(8) = 7/10: the track is scaled, never a width in pixels.
  await expect(rail(page).locator('.rail__track-fill')).toHaveCSS('transform', 'matrix(0.7, 0, 0, 1, 0, 0)')
})

test('D-49 case question: the question sits above the sections and its two lines follow the replayed state, never a later plan', async ({ page }) => {
  await page.goto('./#/cases/C-001?tour=6')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '6')
  const block = page.getByTestId('case-question')
  await expect(block.getByRole('heading', { level: 2 })).toHaveText('The question this case answers')
  await expect(block.locator('.question__text')).toHaveText("Can one dealer's user read or change another dealer's quotes through the quote API?")
  await expect(page.getByTestId('case-answer')).toHaveText('Not tested yet. No verification has run.')
  await expect(page.getByTestId('case-next')).toHaveText('The owner records the fix for plan v1.')
  // The block comes before the first section in reading order.
  expect(await page.evaluate(() => document.querySelector('[data-testid="case-question"]')!.compareDocumentPosition(document.querySelector('#context')!) & Node.DOCUMENT_POSITION_FOLLOWING)).toBeTruthy()
  await pressPrimary(page)
  await expect(page.getByTestId('case-answer')).toHaveText('Not yet. Attempt 1 failed: 11 of 12 passed. One legacy route is not covered by the change.')
  await expect(page.getByTestId('case-next')).toHaveText('The owner revises plan v1 to cover what the failed check found.')
  await expect(page.locator('main')).not.toContainText('quote-export')
  await page.goto('./#/cases/C-001?tour=8')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '8')
  await expect(page.getByTestId('case-next')).toHaveText('The owner records the fix for plan v2.')
  await pressPrimary(page)
  await page.goto('./#/cases/C-001')
  await expect(page.getByTestId('case-answer')).toHaveText('Yes. Attempt 2 passed at Day 2 · 14:30 and the case closed at Day 2 · 14:35.')
  await expect(page.getByTestId('case-next')).toHaveText('Nothing. The case is closed on a passed check.')
})

test('D-50 interval labels: every case timeline row says how long it waited on the one before; the overview list carries none', async ({ page }) => {
  await page.goto('./#/cases/C-001?tour=8')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '8')
  const labels = page.locator('#timeline .timeline__interval')
  await expect(labels).toHaveText([
    '40 min after the finding was observed',
    '10 min after opening',
    '1 h 00 min after assignment',
    '1 h 00 min after submission',
    '21 h 00 min after approval',
    '1 h 30 min after the fix',
    '45 min after the failure',
    '30 min after submission',
  ])
  await pressPrimary(page)
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.locator('.timeline__interval')).toHaveCount(0)
  await page.goto('./#/cases/C-001')
  await expect(labels).toHaveCount(11)
  await expect(labels.last()).toHaveText('5 min after the pass')
  await expect(labels.nth(8)).toHaveText('1 h 45 min after approval')
})

test('D-51 adoption to cover the costs: both thresholds under the result, they follow the preset, and the report repeats them', async ({ page }) => {
  await page.goto('./#/value')
  const line = page.getByTestId('adoption-to-cover')
  const BASE = 'If every enabled work type ran at the same adoption: the recurring cost is covered from 25% (exact 22.8%); the first year, setup included, from 35% (exact 32.1%).'
  await expect(line).toHaveText(BASE)
  await page.getByTestId('preset-conservative').click()
  await expect(line).toHaveText('If every enabled work type ran at the same adoption: the recurring cost is covered from 35% (exact 34.3%); the first year, setup included, from 50% (exact 48.1%).')
  await page.getByTestId('reset-assumptions').click()
  await expect(line).toHaveText(BASE)
  await page.goto('./#/report')
  await expect(page.getByTestId('report-adoption')).toHaveText(BASE)
})

test('D-47 switches: Dim page and Motion are switches with the documented defaults; Esc takes the overlay away', async ({ page }, testInfo) => {
  const motion = testInfo.project.name === 'desktop-motion'
  const wide = testInfo.project.name !== 'tablet' && testInfo.project.name !== 'mobile'
  await page.goto('./#/findings?tour=2')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '2')
  await expectSpotlightOver(page, 'duplicate')

  const dim = rail(page).getByRole('switch', { name: 'Dim page' })
  const motionSwitch = rail(page).getByRole('switch', { name: 'Motion' })
  await expect(dim).toHaveAttribute('aria-checked', wide && motion ? 'true' : 'false')
  await expect(motionSwitch).toHaveAttribute('aria-checked', motion ? 'true' : 'false')
  if (motion) await expect(motionSwitch).toBeEnabled()
  else await expect(motionSwitch).toBeDisabled()
  await expect(page.locator('html')).toHaveAttribute('data-tour-motion', motion ? 'on' : 'off')
  if (wide && motion) await expect(spotlight(page)).toHaveClass(/spotlight--dim/)
  else await expect(spotlight(page)).not.toHaveClass(/spotlight--dim/)

  await dim.click()
  await expect(dim).toHaveAttribute('aria-checked', wide && motion ? 'false' : 'true')
  if (wide && motion) await expect(spotlight(page)).not.toHaveClass(/spotlight--dim/)
  else await expect(spotlight(page)).toHaveClass(/spotlight--dim/)
  if (motion) {
    await motionSwitch.click()
    await expect(motionSwitch).toHaveAttribute('aria-checked', 'false')
    await expect(page.locator('html')).toHaveAttribute('data-tour-motion', 'off')
    await expect(spotlight(page)).toHaveCSS('transition-duration', '0s')
  }

  await page.keyboard.press('Escape')
  await expect(page.getByTestId('mode')).toHaveText('Explore')
  await expect(spotlight(page)).toHaveCount(0)
  await expect(page.getByTestId('tour-connector')).toHaveCount(0)
  await expect(page.locator('html')).not.toHaveAttribute('data-tour-motion', /.+/)
})

test('D-47 sheet: under 1024 px the ringed target is scrolled above the bottom sheet and no connector is drawn', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'tablet' && testInfo.project.name !== 'mobile', 'the rail is a side column at desktop widths')
  for (const [step, key] of [
    [2, 'duplicate'],
    [4, 'plan'],
    [9, 'requirements'],
  ] as const) {
    await page.goto(`./#/?tour=${step}`)
    await expect(rail(page)).toHaveAttribute('data-tour-step', String(step))
    await expectSpotlightOver(page, key)
    await expect(page.getByTestId('tour-connector')).toHaveCount(0)
    // Measured on the target itself, not the viewport-clamped ring: its top is on screen and above the sheet, and a
    // target short enough to fit between the top margin and the sheet ends above the sheet too (scrollDeltaFor).
    const m = await page.evaluate((selector) => {
      const t = document.querySelector(selector)!.getBoundingClientRect()
      const sheetTop = document.querySelector('.rail')!.getBoundingClientRect().top
      return { top: t.top, bottom: t.bottom, height: t.height, sheetTop }
    }, `[data-tour-target="${key}"]`)
    expect(m.top, `step ${step}: the target starts inside the viewport`).toBeGreaterThanOrEqual(0)
    expect(m.top, `step ${step}: the target starts above the sheet`).toBeLessThan(m.sheetTop)
    if (m.height + 32 <= m.sheetTop) expect(m.bottom, `step ${step}: a target that fits ends above the sheet`).toBeLessThanOrEqual(m.sheetTop + 1)
  }
})

test('D-47 with motion: the ring glides, the connector draws, the pulse stops after three cycles and the pipeline arrows sweep once step 8 lands', async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop-motion', 'motion is off under reduced motion')
  await page.goto('./#/cases/C-001?tour=8')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '8')
  await expectSpotlightOver(page, 'verification')
  await expect(spotlight(page)).toHaveCSS('transition-duration', /0\.45s/)
  await expect(page.getByTestId('tour-connector').locator('path')).toHaveCSS('animation-name', 'connector-draw')
  const pulsing = page.locator('[data-pulsing="true"]')
  await expect(pulsing).toHaveCount(1)
  await expect(pulsing).toHaveCSS('animation-name', 'pulse')
  await expect(pulsing).toHaveCSS('animation-iteration-count', '3')
  // Three cycles of 1.2 s, then rest: the animation finishes on its own while the button keeps its solid ring.
  await expect.poll(() => pulsing.evaluate((el) => el.getAnimations().filter((a) => a.playState === 'running').length), { timeout: 8_000 }).toBe(0)
  await expect(pulsing).toHaveCount(1)

  await pressPrimary(page)
  await expect(page).toHaveURL(/#\/$/)
  await expectSpotlightOver(page, 'pipeline')
  // One figure renders at a time (stacked under 640 px, the row otherwise); at step 8 done it carries the sweep flag.
  await expect(page.locator('[data-tour-sweep="true"]')).toHaveCount(1)
  await expect(page.locator('[data-tour-sweep="true"] .flow__arrow')).toHaveCount(4)
  await expect(page.locator('[data-tour-sweep="true"] .flow__arrow').first()).toHaveCSS('animation-name', 'sweep')
})
