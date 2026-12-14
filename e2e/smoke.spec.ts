import { expect, test } from '@playwright/test'
import { BANNER_TEXT, CSP } from '../src/app/site'

declare global {
  interface Window {
    __cspViolations?: string[]
  }
}

test('placeholder loads under the production CSP with the banner and no cross-origin traffic', async ({
  page,
  baseURL,
}) => {
  if (!baseURL) throw new Error('baseURL is not configured')
  const origin = new URL(baseURL).origin
  const foreign: string[] = []
  const failed: string[] = []
  const consoleErrors: string[] = []

  page.on('request', (request) => {
    const url = request.url()
    if (url.startsWith('data:') || url.startsWith('blob:')) return
    if (new URL(url).origin !== origin) foreign.push(url)
  })
  page.on('requestfailed', (request) => failed.push(request.url()))
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text())
  })
  await page.addInitScript(() => {
    window.__cspViolations = []
    document.addEventListener('securitypolicyviolation', (event) => {
      window.__cspViolations?.push(`${event.violatedDirective} ${event.blockedURI}`)
    })
  })

  await page.goto('./')

  await expect(page.getByRole('note')).toHaveText(BANNER_TEXT)
  await expect(page.getByRole('heading', { level: 1 })).toContainText('AI Cyber Defense Accelerator')
  await expect(page.getByText('Demo under construction')).toBeVisible()

  const csp = page.locator('meta[http-equiv="Content-Security-Policy"]')
  await expect(csp).toHaveAttribute('content', CSP)

  expect(await page.evaluate(() => window.__cspViolations ?? [])).toEqual([])
  expect(foreign).toEqual([])
  expect(failed).toEqual([])
  expect(consoleErrors).toEqual([])
})
