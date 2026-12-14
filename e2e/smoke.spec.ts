import { expect, test } from '@playwright/test'
import { BANNER_TEXT, CSP } from '../src/app/site'
import { watchNetwork } from './helpers'

test('the overview loads under the production CSP with the banner and no cross-origin traffic', async ({ page, baseURL }) => {
  if (!baseURL) throw new Error('baseURL is not configured')
  const net = await watchNetwork(page, baseURL)

  await page.goto('./')

  await expect(page.getByRole('note')).toHaveText(BANNER_TEXT)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Overview')
  await expect(page.getByTestId('kpi-actionable')).toBeVisible()
  await expect(page.getByTestId('start-guided')).toBeVisible()
  await expect(page.getByTestId('mode')).toHaveText('Explore')

  const csp = page.locator('meta[http-equiv="Content-Security-Policy"]')
  await expect(csp).toHaveAttribute('content', CSP)

  expect(await net.violations()).toEqual([])
  expect(net.foreign).toEqual([])
  expect(net.failed).toEqual([])
  expect(net.consoleErrors).toEqual([])
})
