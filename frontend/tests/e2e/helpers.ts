import { expect, test as base, type Page } from '@playwright/test'

/** Each page must have no errors, no CSP violations, no other hosts and no keys in requests. */
export const test = base.extend<{ guard: void }>({
  guard: [
    async ({ context }, use) => {
      const problems: string[] = []
      const secrets = new Set<string>()
      const requests: string[] = []
      context.on('page', (page) => {
        page.on('pageerror', (error) => problems.push(error.message))
        page.on('console', (message) => {
          // The browser also writes failed requests here. The tests cause those on purpose.
          if (message.type() === 'error' && !message.text().startsWith('Failed to load resource')) {
            problems.push(message.text())
          }
        })
        page.on('framenavigated', (frame) => {
          const hash = new URL(frame.url()).hash.slice(1)
          for (const link of hash.split('~')) {
            const parts = link.split('.')
            if (parts.length >= 3) secrets.add(parts.at(-1)!)
          }
        })
      })
      context.on('request', (request) => {
        if (request.url().startsWith('blob:')) return
        requests.push(
          [request.url(), JSON.stringify(request.headers()), request.postData() ?? ''].join('\n'),
        )
      })
      await use()
      expect(problems).toEqual([])
      for (const request of requests) {
        expect(new URL(request.split('\n')[0]!).hostname).toBe('localhost')
        for (const secret of secrets)
          expect(request.includes(secret), 'a key left the browser').toBe(false)
      }
    },
    { auto: true },
  ],
})
export { expect }

export async function enter(page: Page, path = '/', choice = 'Do not save') {
  await page.goto(path)
  await page.getByRole('button', { name: 'I am 18 or older' }).click()
  await page.getByRole('button', { name: choice }).click()
  // The page behind the dialog accepts no text before the dialog is closed.
  await expect(page.getByRole('dialog')).toHaveCount(0)
}

export const step = (page: Page, name: string) =>
  page
    .getByRole('navigation', { name: 'Profile sections' })
    .getByRole('button', { name: new RegExp(`^${name}`) })
    .click()

export async function rate(
  page: Page,
  kink: string,
  interest: number,
  extra?: (card: ReturnType<Page['getByRole']>) => Promise<void>,
) {
  await step(page, 'Kinks')
  await page.locator('.segmented').getByText('Search', { exact: true }).click()
  await page.getByLabel('Search kinks').fill(kink)
  await page.getByRole('button', { name: new RegExp(`^${kink}`) }).click()
  const card = page.getByRole('article', { name: kink })
  for (const side of ['Interest in giving', 'Interest in receiving'])
    await card
      .getByRole('group', { name: side })
      .getByText(String(interest), { exact: true })
      .click()
  await extra?.(card)
}

export async function saveNew(page: Page) {
  await page.getByRole('button', { name: 'Save and get my links' }).click()
  await expect(page.getByRole('heading', { name: 'Your management link' })).toBeVisible()
  await expect(page).toHaveURL(/\/private-manage#1\./)
  return page.getByRole('textbox', { name: 'Management link', exact: true }).inputValue()
}

export async function makeShare(page: Page, name: string) {
  await page.getByLabel('Name (only you see it)').fill(name)
  await page.getByRole('button', { name: 'Make link' }).click()
  const card = page.getByRole('article').filter({ hasText: name })
  const field = card.getByRole('textbox', { name: 'Share link' })
  await expect(field).toHaveValue(/\/share#1\./)
  return field.inputValue()
}
