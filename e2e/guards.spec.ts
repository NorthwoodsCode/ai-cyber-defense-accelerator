import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { OG_IMAGE_URL } from '../src/app/site'
import { GUIDED_HINT, TIMELINE_NOTE } from '../src/app/text'
import { actAs, expectBlocked, expectEveryDisabledActionExplained, openCaseByHand, pressPrimary, rail, settleAnimations, statusChip, watchNetwork } from './helpers'

const guidedBar = (page: Parameters<typeof actAs>[0]) => page.getByRole('region', { name: 'Guided demo' })

test('E02: deep link to step 5, Exit tour, act as Jordan: Approve is disabled with the reason visible', async ({ page, baseURL }) => {
  const net = await watchNetwork(page, baseURL!)
  await page.goto('./#/?tour=5')

  await expect(page).toHaveURL(/#\/cases\/C-001$/)
  await expect(guidedBar(page)).toHaveAttribute('data-tour-step', '5')
  await expect(guidedBar(page)).toContainText('Step 5 of 11')
  await expect(page.getByTestId('mode')).toHaveText('Guided')
  await expect(statusChip(page)).toHaveText('Awaiting approval')
  await expect(page.locator('[data-persona="jordan"]')).toBeDisabled()
  await expect(page.getByTestId('advance-day')).toBeDisabled()
  await expectBlocked(page, 'approve', GUIDED_HINT)

  await page.getByTestId('exit-tour').click()
  await expect(guidedBar(page)).toHaveCount(0)
  await expect(page.getByTestId('mode')).toHaveText('Explore')
  await expect(page).toHaveURL(/#\/cases\/C-001$/)

  await actAs(page, 'jordan')
  await expectBlocked(page, 'approve', 'Jordan wrote this plan and cannot approve it')
  await expectBlocked(page, 'reject', 'Jordan wrote this plan and cannot reject it')

  expect(await net.violations()).toEqual([])
  expect(net.foreign).toEqual([])
  expect(net.failed).toEqual([])
  expect(net.consoleErrors).toEqual([])
})

test('E04a: #/?tour=6 loads step 6 in its before state, the §9 state after step 5', async ({ page }) => {
  await page.goto('./#/?tour=6')
  await expect(page).toHaveURL(/#\/cases\/C-001$/)
  await expect(guidedBar(page)).toHaveAttribute('data-tour-step', '6')
  await expect(statusChip(page)).toHaveText('Approved')
  await expect(page.getByTestId('approval')).toContainText('Approved v1')
  await expect(page.getByTestId('current-plan')).toContainText('Plan v1 by Jordan')
  await expect(page.locator('[data-persona="jordan"]')).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByTestId('clock')).toHaveText('Day 1 · 11:30')
})

test('E04b: axe reports no serious or critical issue on any route', async ({ page }) => {
  // 23 axe runs (eleven routes in two themes, plus the guided step's done state): the motion project's 20 s × 3 was tight.
  test.setTimeout(150_000)
  const caseId = await openCaseByHand(page)
  const routes = ['/', '/findings', '/cases', `/cases/${caseId}`, '/cases/C-999', '/readiness', '/value', '/report', '/about', '/no-such-route', '/cases/C-001?tour=4']
  const problems: string[] = []
  // Every route in the light theme, then again in the dark theme (D-43): the stored choice is read before the first render.
  for (const theme of ['light', 'dark'] as const) {
    if (theme === 'dark') {
      // Hash routes are same-document navigations, so the init script needs one fresh document to take effect.
      await page.addInitScript(() => localStorage.setItem('acda.theme', 'dark'))
      await page.reload()
    }
    for (const route of routes) {
      await page.goto(`./#${route}`)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme)
      // Under motion the timeline entries fade in; a slow runner once caught the timestamps mid-fade as a contrast failure.
      await settleAnimations(page)
      const audit = async (label: string) => {
        const results = await new AxeBuilder({ page }).analyze()
        for (const v of results.violations) {
          if (v.impact === 'serious' || v.impact === 'critical') {
            problems.push(`${theme} ${label}: ${v.id} (${v.impact}) ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`)
          }
        }
      }
      await audit(route)
      if (route.endsWith('tour=4')) {
        // The step's done state adds the what-changed strip and the spotlight (D-47); audit those as well.
        await pressPrimary(page)
        await expect(rail(page).getByTestId('tour-strip')).toBeVisible()
        await settleAnimations(page)
        await audit(`${route} after the press`)
      }
    }
  }
  expect(problems).toEqual([])
})

test('the theme switch follows the system until pressed, then keeps the choice across reloads and modes (D-43)', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('./#/')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  const toggle = page.getByTestId('theme-toggle')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')

  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')

  await toggle.click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(toggle).toHaveAttribute('aria-pressed', 'true')
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')

  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByTestId('theme-toggle')).toHaveAttribute('aria-pressed', 'true')

  // Guided mode leaves the switch alone, and a Reset does not touch the choice.
  await page.goto('./#/?tour=3')
  await expect(rail(page)).toHaveAttribute('data-tour-step', '3')
  await expect(page.getByTestId('theme-toggle')).toBeEnabled()
  await page.getByTestId('theme-toggle').click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  await page.getByTestId('reset-demo').click()
  await page.getByRole('dialog').getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(page.getByTestId('mode')).toHaveText('Explore')
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light')
  expect(await page.evaluate(() => localStorage.getItem('acda.theme'))).toBe('light')
})

test('every §7.3 control works by hand with the right persona, and every rejection shows its reason', async ({ page }) => {
  test.slow()
  await page.goto('./#/findings')

  // T9 and T1 as the wrong persona, then the undecided-duplicate guard as Avery.
  await actAs(page, 'jordan')
  await expectBlocked(page, 'confirm-duplicate', 'Only a coordinator can decide a duplicate')
  await expectBlocked(page, 'reject-duplicate', 'Only a coordinator can decide a duplicate')
  await expectBlocked(page, 'open-case-F01', 'Only a coordinator can open a case')
  await actAs(page, 'avery')
  await expectBlocked(page, 'open-case-F01', 'F01 has an undecided duplicate suggestion')
  await expectEveryDisabledActionExplained(page)

  // T9 confirm, T1 open, T2 assign (Avery).
  const id = await openCaseByHand(page)
  await expect(page.getByTestId('current-plan')).toHaveCount(0)

  await actAs(page, 'jordan')
  await expectBlocked(page, 'assign', `${id} is assigned and cannot be assigned`)

  // T3 as the reviewer, then as the owner with empty text, then for real.
  await actAs(page, 'morgan')
  await page.getByTestId('fill-example-plan').click()
  await expectBlocked(page, 'submit-plan', 'Only the case owner, Jordan, can submit a plan')
  await actAs(page, 'jordan')
  await page.locator('#plan-action').fill('')
  await page.locator('#plan-evidence').fill('')
  await expectBlocked(page, 'submit-plan', 'A plan needs an action and expected evidence')
  await page.getByTestId('fill-example-plan').click()
  await page.getByTestId('submit-plan').click()
  await expect(statusChip(page)).toHaveText('Awaiting approval')
  await expect(page.getByTestId('current-plan')).toContainText('Plan v1 by Jordan')

  // T4 and T5: separation of duties before role (D-05), then the coordinator, then a reviewer without a reason.
  await expectBlocked(page, 'approve', 'Jordan wrote this plan and cannot approve it')
  await expectBlocked(page, 'reject', 'Jordan wrote this plan and cannot reject it')
  await actAs(page, 'avery')
  await expectBlocked(page, 'approve', 'Only a reviewer can approve a plan')
  await actAs(page, 'morgan')
  await expectBlocked(page, 'reject', 'A rejection needs a reason')
  await page.locator('#reject-reason').fill('Name the specific endpoints the change covers.')
  await page.getByTestId('reject').click()
  await expect(statusChip(page)).toHaveText('Assigned')

  // T3 again: the revised plan must differ, then v2 goes in.
  await actAs(page, 'jordan')
  await page.locator('#plan-action').fill('Enforce server-side authorization on quote and order endpoints through the standard change process.')
  await page.locator('#plan-evidence').fill('All authorization regression checks pass.')
  await expectBlocked(page, 'submit-plan', 'The revised plan must differ from version 1')
  await page.getByTestId('fill-example-plan').click()
  await page.getByTestId('submit-plan').click()
  await expect(statusChip(page)).toHaveText('Awaiting approval')
  await expect(page.getByTestId('current-plan')).toContainText('Plan v2 by Jordan')
  await expect(page.locator('.history summary')).toContainText('Plan history (1)')

  // T4 approve as Morgan; T6 as the reviewer is blocked, as the owner it works and is labeled simulated.
  await actAs(page, 'morgan')
  await page.getByTestId('approve').click()
  await expect(statusChip(page)).toHaveText('Approved')
  await expect(page.getByTestId('approval')).toContainText('Approved v2')
  await expectBlocked(page, 'record-remediation', 'Only the case owner, Jordan, can record remediation')
  await actAs(page, 'jordan')
  await page.getByTestId('record-remediation').click()
  await expect(statusChip(page)).toHaveText('Awaiting verification')
  await expect(page.getByText('Simulated — no external action performed').first()).toBeVisible()

  // T7: the author cannot verify, the coordinator cannot, the reviewer can; the fixture fails attempt 1.
  await expectBlocked(page, 'record-verification', 'Jordan wrote this plan and cannot verify it')
  await actAs(page, 'avery')
  await expectBlocked(page, 'record-verification', 'Only a reviewer can record verification')
  await actAs(page, 'morgan')
  await page.getByTestId('record-verification').click()
  await expect(statusChip(page)).toHaveText('Failed verification')
  await expect(page.getByTestId('attempts')).toContainText('11 of 12 passed')
  await expect(page.getByTestId('attempts')).toContainText('simulated')
  await expectBlocked(page, 'close-case', `${id} failed verification and cannot be closed`)

  // T3 from verification-failed clears the approval; then approve, remediate, verify (attempt 2 passes) and close.
  await actAs(page, 'jordan')
  await page.locator('#plan-action').fill('Cover the legacy quote-export route as well, through the same change process.')
  await page.locator('#plan-evidence').fill('All authorization regression checks pass, including the legacy route.')
  await page.getByTestId('submit-plan').click()
  await expect(statusChip(page)).toHaveText('Awaiting approval')
  await expect(page.getByTestId('approval')).toContainText('No approval on record for v3')
  await actAs(page, 'morgan')
  await page.getByTestId('approve').click()
  await expect(page.getByTestId('approval')).toContainText('Approved v3')
  await actAs(page, 'jordan')
  await page.getByTestId('record-remediation').click()
  await actAs(page, 'morgan')
  await page.getByTestId('record-verification').click()
  await expect(page.getByTestId('attempts')).toContainText('12 of 12 passed')
  await expect(statusChip(page)).toHaveText('Awaiting verification')
  await expectBlocked(page, 'record-verification', 'Plan version 3 already has a passed verification')
  await actAs(page, 'avery')
  await expectBlocked(page, 'close-case', 'Only a reviewer can close a case')
  await actAs(page, 'morgan')
  await page.getByTestId('close-case').click()
  await expect(statusChip(page)).toHaveText('Verified and closed')
  await expectEveryDisabledActionExplained(page)
  await expect(page.getByText(TIMELINE_NOTE)).toBeVisible()

  // T10: +1 day moves the clock; the overview reflects the closed case.
  const before = await page.getByTestId('clock').textContent()
  await page.getByTestId('advance-day').click()
  await expect(page.getByTestId('clock')).not.toHaveText(before ?? '')
  await page.goto('./#/')
  await expect(page.getByTestId('kpi-verified')).toContainText('1')
})

test('Explore state survives a reload, and a deep link wins over it (D-07, D-08)', async ({ page }) => {
  const id = await openCaseByHand(page)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Case ${id}`)
  await expect(statusChip(page)).toHaveText('Assigned')
  await expect(page.getByTestId('mode')).toHaveText('Explore')

  await page.goto('./#/?tour=2')
  await expect(page).toHaveURL(/#\/findings$/)
  await expect(guidedBar(page)).toHaveAttribute('data-tour-step', '2')
  await expect(page.getByTestId('duplicate-suggestion')).toHaveCount(1)
  await expect(page.getByTestId('mode')).toHaveText('Guided')
})

test('Reset demo confirms in a dialog, then returns the seed on the overview (D-14)', async ({ page }) => {
  const id = await openCaseByHand(page)
  await page.getByTestId('reset-demo').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toBeVisible()
  await dialog.getByRole('button', { name: 'Cancel' }).click()
  await expect(dialog).toBeHidden()
  await expect(page).toHaveURL(new RegExp(`#/cases/${id}$`))

  await page.getByTestId('reset-demo').click()
  await dialog.getByRole('button', { name: 'Reset', exact: true }).click()
  await expect(page).toHaveURL(/#\/$/)
  await expect(page.getByTestId('kpi-actionable')).toBeVisible()
  await page.goto('./#/findings')
  await expect(page.getByTestId('duplicate-suggestion')).toHaveCount(1)
  await expect(page.getByTestId('open-case-F01')).toBeVisible()
})

test('the built page advertises the link-preview image with absolute URLs, and the image is served at 1200×630 (spec §15, D-12)', async ({ page }) => {
  await page.goto('./')
  expect(OG_IMAGE_URL.startsWith('https://')).toBe(true)
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', OG_IMAGE_URL)
  await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute('content', OG_IMAGE_URL)
  await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute('content', 'summary_large_image')
  // The advertised URL is the live site's; the preview serves the same file under the same base path.
  const response = await page.request.get(new URL('og-image.png', page.url()).href)
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('image/png')
  const body = await response.body()
  expect([body.readUInt32BE(16), body.readUInt32BE(20)]).toEqual([1200, 630])
})
