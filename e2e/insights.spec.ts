import { expect, test } from '@playwright/test'
import { LEDGER_NOTE } from '../src/app/text'
import { openCaseByHand, rail, watchNetwork } from './helpers'

test("L1: the ledger lists the scripted case's eleven decisions with roles and the duties line; the report names the four controls that acted (D-52)", async ({ page, baseURL }) => {
  const net = await watchNetwork(page, baseURL!)
  // Step 9's before state is the state after step 8: the case verified and closed.
  await page.goto('./#/?tour=9')
  await expect(page).toHaveURL(/#\/readiness$/)
  await expect(rail(page)).toHaveAttribute('data-tour-step', '9')
  await page.getByTestId('exit-tour').click()
  await expect(rail(page)).toHaveCount(0)

  await page.goto('./#/cases/C-001')
  const rows = page.getByTestId('ledger').locator('tbody tr')
  await expect(rows).toHaveCount(11)
  await expect(rows.nth(0)).toContainText('Avery')
  await expect(rows.nth(0)).toContainText('Coordinator')
  await expect(rows.nth(0)).toContainText('Opened for F01 at P1 under rule R2')
  await expect(rows.nth(1)).toContainText('Assigned to Jordan, due Day 2 · 09:30')
  await expect(rows.nth(5)).toContainText('Recorded verification attempt 1 on plan v1: failed (result from fixture)')
  await expect(rows.nth(7)).toContainText('Approved plan v2')
  await expect(rows.nth(10)).toContainText('Closed as verified on plan v2, 5 h 05 min after the target')
  await expect(page.getByTestId('duties')).toHaveText(
    'Plans by Jordan; approvals by Morgan; verification by Morgan; closed by Morgan. Every approval, verification and closure was by someone other than the author of the plan it covers.',
  )
  await expect(page.getByText(LEDGER_NOTE)).toBeVisible()

  await page.goto('./#/report')
  const chains = page.getByTestId('report-chains').locator('li')
  await expect(chains).toHaveCount(1)
  await expect(chains.first()).toHaveText(
    'C-001 (F01): opened P1 (R2) · assigned to Jordan · plan v1 · approved v1 · fix v1 · attempt 1 failed · plan v2 · approved v2 · fix v2 · attempt 2 passed · closed 5 h 05 min late. Duties separated.',
  )
  const controls = page.getByTestId('report-controls').locator('li')
  await expect(controls).toHaveCount(4)
  await expect(controls.nth(0)).toHaveText('Duplicate correlation. Avery confirmed F02 as a duplicate of F01; both records kept.')
  await expect(controls.nth(1)).toHaveText('Failed verification. Attempt 1 on plan v1 of C-001 failed; the case stayed open.')
  await expect(controls.nth(2)).toHaveText("Version-bound approval. Morgan's approval of plan v1 on C-001 lapsed when Jordan submitted plan v2.")
  await expect(controls.nth(3)).toHaveText('Closed late. C-001 closed 5 h 05 min after its target.')

  expect(await net.violations()).toEqual([])
  expect(net.foreign).toEqual([])
  expect(net.failed).toEqual([])
  expect(net.consoleErrors).toEqual([])
})

test('L2: a fresh session has no chain and no control; a case opened and assigned by hand shows two decisions, no duties yet, and the merge (D-52)', async ({ page }) => {
  await page.goto('./#/report')
  await expect(page.getByTestId('report-chains')).toHaveText('No case opened yet.')
  await expect(page.getByTestId('report-controls')).toHaveText('No safeguard has left a trace yet.')

  const id = await openCaseByHand(page)
  const rows = page.getByTestId('ledger').locator('tbody tr')
  await expect(rows).toHaveCount(2)
  await expect(rows.nth(0)).toContainText('Opened for F01 at P1 under rule R2')
  await expect(rows.nth(1)).toContainText('Assigned to Jordan')
  await expect(page.getByTestId('duties')).toHaveText('No approval, verification or closure yet.')

  await page.goto('./#/report')
  await expect(page.getByTestId('report-chains')).toHaveText(`${id} (F01): opened P1 (R2) · assigned to Jordan.`)
  const controls = page.getByTestId('report-controls').locator('li')
  await expect(controls).toHaveCount(1)
  await expect(controls.first()).toContainText('Duplicate correlation')
})

test('P1: the capacity page says what a pilot has to show and which assumption matters most; they follow the preset and the report names the largest (D-53)', async ({ page }) => {
  await page.goto('./#/value')
  await expect(page.getByTestId('pilot-rate')).toHaveText('Loaded rate at least $24/hour (now $60/hour).')
  await expect(page.getByTestId('pilot-triage')).toHaveText('Finding triage and routing: assisted minutes at or under 18 (now 6); covered at any volume (now 120 a month).')
  await expect(page.getByTestId('pilot-rows').locator('li')).toHaveCount(3)
  const swings = page.getByTestId('swing').locator('li')
  await expect(swings).toHaveCount(16)
  await expect(swings.first()).toContainText('Loaded rate')
  await expect(swings.first()).toContainText('first year $7,210 at $45/hour to $17,350 at $75/hour')
  await expect(swings.nth(1)).toContainText('Finding triage and routing: manual minutes per event')
  // The first bar is the full width; a later one is shorter.
  const widths = await swings.locator('.swing__fill').evaluateAll((els) => els.map((el) => (el as HTMLElement).getBoundingClientRect().width))
  expect(widths[0]).toBeGreaterThan(0)
  expect(widths[1]!).toBeLessThan(widths[0]!)

  await page.getByTestId('preset-conservative').click()
  await expect(page.getByTestId('pilot-rate')).toHaveText('Loaded rate at least $77/hour (now $60/hour).')
  await expect(page.getByTestId('pilot-triage')).toHaveText('Finding triage and routing: assisted minutes at or under 5 (now 9); at least 185 events a month (now 120).')

  await page.getByTestId('enable-triage').uncheck()
  await expect(page.getByTestId('pilot-rows').locator('li')).toHaveCount(2)
  await expect(swings).toHaveCount(12)

  await page.getByTestId('reset-assumptions').click()
  await page.goto('./#/report')
  await expect(page.getByTestId('report-swing')).toHaveText('Most sensitive assumption: loaded rate; a quarter down or up ($45/hour to $75/hour) gives a first year of $7,210 to $17,350.')
})

test('R1: the About page replays the finished demo frame by frame from the keyboard, and this session once it has events (D-54)', async ({ page }) => {
  await page.goto('./#/about')
  const range = page.getByTestId('replay-range')
  const readout = page.getByTestId('replay-readout')
  await expect(page.getByTestId('replay-source-session')).toBeDisabled()
  await expect(page.getByTestId('replay-source-tour')).toHaveAttribute('aria-pressed', 'true')
  await expect(range).toHaveAttribute('max', '12')
  await expect(readout).toHaveText('After event 12 of 12 · Day 2 · 14:35')
  await expect(page.getByTestId('replay-kpi-verifiedFixes')).toHaveText('1 (was 0)')
  await expect(page.getByTestId('replay-kpi-overdue')).toHaveText('0 (was 1)')
  await expect(page.getByTestId('replay-cases')).toContainText('Verified and closed')

  await range.focus()
  await page.keyboard.press('Home')
  await expect(readout).toHaveText('Seed, before any event · Day 1 · 09:00')
  await expect(page.getByTestId('replay-event')).toHaveText('Seed: 6 observations from 2 simulated tools, no case, nothing decided yet.')
  await expect(page.getByTestId('replay-kpi-actionable')).toHaveText('6')
  await expect(page.getByTestId('replay-cases')).toHaveText('No case yet.')
  for (let i = 0; i < 7; i++) await page.keyboard.press('ArrowRight')
  await expect(readout).toHaveText('After event 7 of 12 · Day 2 · 10:00')
  await expect(range).toHaveAttribute('aria-valuetext', 'After event 7 of 12 · Day 2 · 10:00')
  await expect(page.getByTestId('replay-event')).toHaveText('Morgan recorded verification attempt 1: failed · Morgan, Reviewer · Result from fixture')
  await expect(page.getByTestId('replay-kpi-overdue')).toHaveText('1 (was 0)')
  await expect(page.getByTestId('replay-kpi-failures')).toHaveText('1 (was 0)')
  await expect(page.getByTestId('replay-pipeline')).toHaveText('Observed 6 · Actionable 5 · Owned 1 · Approved 1 · Verified 0')
  await expect(page.getByTestId('replay-cases')).toContainText('Failed verification')
  await page.keyboard.press('End')
  await expect(readout).toHaveText('After event 12 of 12 · Day 2 · 14:35')

  await openCaseByHand(page)
  await page.goto('./#/about')
  const session = page.getByTestId('replay-source-session')
  await expect(session).toBeEnabled()
  await expect(session).toHaveAttribute('aria-pressed', 'true')
  await expect(session).toHaveText('This session · 3 events')
  await expect(range).toHaveAttribute('max', '3')
  await expect(readout).toHaveText('After event 3 of 3 · Day 1 · 10:30')
  await expect(page.getByTestId('replay-event')).toHaveText('Avery assigned C-001 to Jordan · Avery, Coordinator')
  await expect(page.getByTestId('replay-pipeline')).toHaveText('Observed 6 · Actionable 5 · Owned 1 · Approved 0 · Verified 0')
  await page.getByTestId('replay-source-tour').click()
  await expect(range).toHaveAttribute('max', '12')
  await expect(readout).toHaveText('After event 12 of 12 · Day 2 · 14:35')
})
