import { expect, type Page } from '@playwright/test'

declare global {
  interface Window {
    __cspViolations?: string[]
  }
}

export type PersonaId = 'avery' | 'jordan' | 'morgan'

export interface NetworkWatch {
  foreign: string[]
  failed: string[]
  consoleErrors: string[]
  violations(): Promise<string[]>
}

/** Records cross-origin requests, failed requests, console errors and CSP violations for the whole page life. */
export async function watchNetwork(page: Page, baseURL: string): Promise<NetworkWatch> {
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

  return {
    foreign,
    failed,
    consoleErrors,
    violations: () => page.evaluate(() => window.__cspViolations ?? []),
  }
}

/** Switches the acting persona through the status strip and waits for the switch to land. */
export async function actAs(page: Page, id: PersonaId): Promise<void> {
  const button = page.locator(`[data-persona="${id}"]`)
  await button.click()
  await expect(button).toHaveAttribute('aria-pressed', 'true')
}

/** Asserts the control is disabled and its reason is visible and equal to `reason` (or non-empty). */
export async function expectBlocked(page: Page, testId: string, reason?: string | RegExp): Promise<void> {
  const button = page.getByTestId(testId)
  await expect(button).toBeDisabled()
  const describedBy = await button.getAttribute('aria-describedby')
  expect(describedBy, `${testId} names its reason through aria-describedby`).toBeTruthy()
  const text = page.locator(`[id="${describedBy}"]`)
  await expect(text).toBeVisible()
  if (reason === undefined) await expect(text).not.toHaveText('')
  else if (typeof reason === 'string') await expect(text).toHaveText(reason)
  else await expect(text).toHaveText(reason)
}

/** Every disabled action control on the page shows a non-empty reason. */
export async function expectEveryDisabledActionExplained(page: Page): Promise<void> {
  const disabled = page.locator('.action > button[disabled]')
  const n = await disabled.count()
  for (let i = 0; i < n; i++) {
    const button = disabled.nth(i)
    const describedBy = await button.getAttribute('aria-describedby')
    expect(describedBy).toBeTruthy()
    const text = page.locator(`[id="${describedBy}"]`)
    await expect(text).toBeVisible()
    await expect(text).not.toHaveText('')
  }
}

export function statusChip(page: Page) {
  return page.locator('.page__actions .chip')
}

/**
 * E1–E3 by hand in Explore mode, as Avery: confirm the F01/F02 duplicate, open the case for F01, assign it to Jordan
 * (the default owner in the select). Returns the new case id, read from the URL (D-24).
 */
export async function openCaseByHand(page: Page): Promise<string> {
  await page.goto('./#/findings')
  await actAs(page, 'avery')
  await expect(page.getByTestId('duplicate-suggestion')).toHaveCount(1)
  await page.getByTestId('confirm-duplicate').click()
  await expect(page.getByTestId('duplicate-suggestion')).toHaveCount(0)
  await page.getByTestId('open-case-F01').click()
  await expect(page).toHaveURL(/#\/cases\/C-\d{3}$/)
  const id = /(C-\d{3})$/.exec(page.url())?.[1]
  if (!id) throw new Error('No case id in the URL')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(`Case ${id}`)
  await page.getByTestId('assign').click()
  await expect(statusChip(page)).toHaveText('Assigned')
  return id
}

/** The tour rail (or the finale card), the one `Guided demo` region. */
export function rail(page: Page) {
  return page.getByRole('region', { name: 'Guided demo' })
}

/** The rail as the tests see it: step number, finale flag and the primary button's label. */
async function railState(page: Page): Promise<string> {
  const r = rail(page)
  const primary = r.getByTestId('tour-primary')
  const [step, finale, count] = await Promise.all([r.getAttribute('data-tour-step'), r.getAttribute('data-tour-finale'), primary.count()])
  const label = count > 0 ? ((await primary.textContent()) ?? '').trim() : ''
  return `${step}|${finale}|${label}`
}

/**
 * Presses the rail's primary button and waits until the press has taken effect (the label, the step or the finale
 * changed, or a rejection is showing) and the step's commands and transitions have settled (spec §4.3).
 */
export async function pressPrimary(page: Page): Promise<void> {
  const before = await railState(page)
  await rail(page).getByTestId('tour-primary').click()
  await expect.poll(async () => (await railState(page)) !== before || (await rail(page).getByTestId('tour-error').count()) > 0).toBe(true)
  await expect(rail(page)).toHaveAttribute('data-tour-settled', 'true')
}

/** Runs step n's commands if it has any, leaving the rail on step n with the button reading Next or Finish. */
export async function runStepCommands(page: Page, n: number): Promise<void> {
  const r = rail(page)
  await expect(r).toHaveAttribute('data-tour-step', String(n))
  const primary = r.getByTestId('tour-primary')
  const label = ((await primary.textContent()) ?? '').trim()
  if (label !== 'Next' && label !== 'Finish') {
    await pressPrimary(page)
    await expect(primary).toHaveText(/^(Next|Finish)$/)
    await expect(r).toHaveAttribute('data-tour-step', String(n))
  }
}

/** Presses the primary button through all 11 steps until the finale card appears; `afterStep` runs once step n's commands are in. */
export async function runTour(page: Page, afterStep?: (n: number) => Promise<void>): Promise<void> {
  for (let n = 1; n <= 11; n++) {
    await runStepCommands(page, n)
    if (afterStep) await afterStep(n)
    await pressPrimary(page)
  }
  await expect(rail(page)).toHaveAttribute('data-tour-finale', 'true')
}

/** The true value of a KPI tile (the count-up shows a transient number; the hidden span carries the real one). */
export function kpiValue(page: Page, testId: string) {
  return page.getByTestId(testId).locator('.visually-hidden')
}

/**
 * Waits for every finite CSS animation and transition to finish, so an audit sees the settled page, not a fade. The
 * pulse ring is left running: it animates a box-shadow only (no colour an audit reads) and its three cycles take 3.6 s.
 */
export async function settleAnimations(page: Page): Promise<void> {
  await page.evaluate(() =>
    Promise.all(
      document
        .getAnimations()
        .filter((a) => a.effect?.getTiming().iterations !== Infinity && !(a instanceof CSSAnimation && a.animationName === 'pulse'))
        .map((a) => a.finished.then(() => undefined, () => undefined)),
    ),
  )
}
