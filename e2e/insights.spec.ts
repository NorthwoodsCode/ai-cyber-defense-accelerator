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
