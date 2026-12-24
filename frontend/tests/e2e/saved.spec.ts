import AxeBuilder from '@axe-core/playwright'
import type { Locator, Page } from '@playwright/test'
import { enter, expect, makeShare, rate, saveNew, test } from './helpers'

const home = (page: Page) => page.getByRole('link', { name: 'OurKinks.fyi' }).click()
const menu = (page: Page, name: string) =>
  page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name }).click()
const profiles = (page: Page) => menu(page, 'My Profiles')
const stored = (page: Page) => page.evaluate(() => localStorage.getItem('okf:saved'))
const key = (url: string) => url.split('#')[1]!

test('saves opened profiles and comparisons on the device', async ({ page, context, browser }) => {
  // Another person makes a profile and does not save it.
  const person = await browser.newContext()
  const owl = await person.newPage()
  await enter(owl, '/new')
  await owl.getByLabel('Alias').fill('Owl')
  await rate(owl, 'Blindfolds', 4)
  await saveNew(owl)
  const owlShare = await makeShare(owl, 'Fox')
  expect(await stored(owl)).toBe('{"v":1,"mode":"off"}')
  await person.close()

  // The page that is open at the time of the choice is also saved.
  await page.goto(owlShare)
  await page.getByRole('button', { name: 'I am 18 or older' }).click()
  await expect(page.getByRole('heading', { name: 'Owl', includeHidden: true })).toBeAttached()
  expect(await stored(page)).toBeNull()
  await page.getByRole('button', { name: 'Save on this device' }).click()
  await expect.poll(() => stored(page)).toContain('Owl')
  // Talking points stay with the saved profile.
  const mark = page.getByRole('button', { name: 'Talk about Blindfolds' })
  await mark.click()
  await expect(page.getByText('It is saved on this device')).toBeVisible()
  await expect.poll(() => stored(page)).toContain('"marks":["blindfolds"]')
  await page.reload()
  await expect(mark).toHaveAttribute('aria-pressed', 'true')

  await page.goto('/new')
  await page.getByLabel('Alias').fill('Fox')
  // The user selects an animal, and can go back to an earlier one.
  const mine = page.getByRole('region', { name: 'Your animal' })
  const first = await mine.getByRole('img').getAttribute('aria-label')
  await mine.getByRole('button', { name: 'Try another animal' }).click()
  await mine.getByRole('button', { name: 'Previous animal' }).click()
  await expect(mine.getByRole('img')).toHaveAttribute('aria-label', first!)
  await mine.getByRole('button', { name: 'Try another animal' }).click()
  const chosen = await mine.getByRole('img').getAttribute('aria-label')
  const manage = await saveNew(page)
  await expect(page.getByText('This profile is in the saved list of this browser.')).toBeVisible()
  const foxShare = await makeShare(page, 'Owl')
  const other = await context.newPage()
  await other.goto(`/compare#${key(foxShare)}~${key(owlShare)}`)
  await expect(other.getByRole('heading', { name: 'Fox and Owl' })).toBeVisible()

  // The home page keeps its content, and points to the list.
  await home(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Talk about what you both want')
  await page.getByRole('link', { name: 'Welcome back' }).click()
  await expect(page).toHaveURL(/\/profiles$/)
  // The first tab gets the change of the other tab.
  await profiles(page)
  await expect(page.locator('.saved')).toHaveCount(3)
  const fox = page.locator('.saved[data-kind=owner]')
  await expect(fox).toHaveCount(1)
  const color = (kind: string) =>
    page
      .locator(`.saved[data-kind=${kind}]`)
      .evaluate((element) => getComputedStyle(element).backgroundColor)
  expect(await color('owner')).not.toBe(await color('share'))

  await page.getByRole('link', { name: 'Fox and Owl', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Fox and Owl' })).toBeVisible()
  await profiles(page)
  await page.getByRole('button', { name: 'Remove Owl' }).click()
  await expect(page.locator('.saved')).toHaveCount(2)
  await page.getByRole('link', { name: 'Fox', exact: true }).click()
  await expect(page.getByLabel('Alias')).toHaveValue('Fox')
  // This change is not saved yet. A new share link from the compare page must not remove it.
  await page.getByLabel('Alias').fill('Red Fox')
  page.once('dialog', (dialog) => dialog.accept())

  // The compare page has the saved profiles. The animal is the same for all links of a profile.
  const animal = (scope: Locator) => scope.getByRole('img').first().getAttribute('aria-label')
  await profiles(page)
  const savedAnimal = await animal(page.locator('.saved[data-kind=owner]'))
  expect(savedAnimal).toBe(chosen)
  await page
    .getByRole('navigation', { name: 'Main' })
    .getByRole('link', { name: 'Compare' })
    .click()
  const form = (title: string) => page.locator('form').filter({ hasText: title })
  await form('First profile').getByRole('button', { name: /Fox/ }).click()
  const picked = page.locator('.side-a')
  await expect(picked.getByRole('heading', { name: 'Fox' })).toBeVisible()
  expect(await animal(picked)).toBe(savedAnimal)
  // The other side does not offer the same profile.
  await expect(form('Second profile').getByRole('button', { name: /Fox/ })).toHaveCount(0)
  await form('Second profile').getByLabel('Share link').fill(owlShare)
  await form('Second profile').getByRole('button', { name: 'Open' }).click()
  await expect(page.getByRole('heading', { name: 'Fox and Owl' })).toBeVisible()
  expect(page.url()).not.toContain('#')

  // The user can share it. The page makes a share link, because a management link is a secret.
  await page.getByRole('button', { name: 'Share this comparison' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('Name (only you see it)')).toHaveValue('Comparison with Owl')
  await expect(dialog.getByRole('checkbox', { name: 'Medical' })).not.toBeChecked()
  const share = await new AxeBuilder({ page }).analyze()
  expect(share.violations).toEqual([])
  await dialog.getByRole('button', { name: 'Make the link' }).click()
  await expect(dialog.getByRole('heading', { name: 'Your comparison link' })).toBeVisible()
  await expect(dialog).toContainText('Before you send it, ask Owl if that is OK.')
  await dialog.getByText('Show the link').click()
  const field = dialog.getByRole('textbox', { name: 'Comparison link' })
  const url = await field.inputValue()
  const root = manage.split('.').at(-1)!
  expect(url).not.toContain(root)
  expect(url).toContain(key(owlShare))
  await dialog.getByRole('button', { name: 'Close' }).click()
  // The next time, the page offers the same link.
  await page.getByRole('button', { name: 'Share this comparison' }).click()
  await expect(dialog.getByRole('radio', { name: 'Comparison with Owl' })).toBeChecked()
  await dialog.getByRole('button', { name: 'Make the link' }).click()
  await dialog.getByText('Show the link').click()
  await expect(field).toHaveValue(url)
  await dialog.getByRole('button', { name: 'Close' }).click()
  const guest = await browser.newContext()
  const reader = await guest.newPage()
  await reader.goto(url)
  await reader.getByRole('button', { name: 'I am 18 or older' }).click()
  await expect(
    reader.getByRole('heading', { name: 'Fox and Owl', includeHidden: true }),
  ).toBeAttached()
  await guest.close()
  // The editor has the new link, and still has the change. The next save works.
  await profiles(page)
  await page.getByRole('link', { name: 'Fox', exact: true }).click()
  await expect(page.getByLabel('Alias')).toHaveValue('Red Fox')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText('Saved.')).toBeVisible()
  await page.getByRole('button', { name: 'Links and files' }).click()
  await expect(page.getByRole('heading', { name: 'Comparison with Owl' })).toBeVisible()

  // The user can stop, and this deletes the list.
  await profiles(page)
  page.on('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Change this' }).click()
  await page.getByRole('button', { name: 'Do not save' }).click()
  await expect(page.getByText('This browser does not save what you open.')).toBeVisible()
  expect(await stored(page)).toBe('{"v":1,"mode":"off"}')
})

test('grays out a saved link that the owner removed', async ({ page, browser }) => {
  const person = await browser.newContext()
  const owl = await person.newPage()
  await enter(owl, '/new')
  await owl.getByLabel('Alias').fill('Owl')
  await rate(owl, 'Blindfolds', 4)
  await saveNew(owl)
  const link = await makeShare(owl, 'Fox')

  await enter(page, '/new', 'Save on this device')
  await page.getByLabel('Alias').fill('Fox')
  await saveNew(page)
  const mine = await makeShare(page, 'Owl')
  await page.goto('/about')
  await page.goto(link)
  await page.getByRole('button', { name: 'Talk about Blindfolds' }).click()
  await expect.poll(() => stored(page)).toContain('"marks":["blindfolds"]')
  await page.goto(`/compare#${key(mine)}~${key(link)}`)
  await expect(page.getByRole('heading', { name: 'Fox and Owl' })).toBeVisible()

  owl.on('dialog', (dialog) => dialog.accept())
  await owl.getByRole('button', { name: 'Remove this link' }).click()
  await expect(owl.getByText('The link is removed.')).toBeVisible()
  await person.close()

  // A server problem does not change the list.
  const secret = key(link).split('.').at(-1)!
  const api = '**/api/v1/profiles/*/shares/*'
  await page.route(api, (route) => route.fulfill({ status: 503, body: '' }))
  await profiles(page)
  const card = page.locator('.saved[data-kind=share]')
  await card.getByRole('link', { name: 'View Owl' }).click()
  await expect(page.getByRole('alert')).toContainText('The server had a problem')
  expect(await stored(page)).toContain(secret)
  await page.unroute(api)

  await profiles(page)
  await card.getByRole('link', { name: 'View Owl' }).click()
  await expect(page.getByRole('alert')).toContainText('This link no longer works.')
  await expect(page.getByRole('alert')).toContainText('Owl')
  await expect.poll(() => stored(page)).not.toContain(secret)
  expect(await stored(page)).not.toContain('blindfolds')

  await page.getByRole('link', { name: 'Go to My Profiles' }).click()
  await expect(card).toContainText('No longer available')
  await expect(card.getByRole('link')).toHaveCount(0)
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
  // The comparison keeps the profile that still works.
  const pair = page.locator('.saved[data-kind=comparison]')
  await expect(pair).toContainText('No longer available')
  await pair.getByRole('link', { name: 'View the other profile' }).click()
  await expect(page.getByRole('heading', { name: 'Fox', exact: true })).toBeVisible()
  await profiles(page)
  await page.getByRole('button', { name: 'Remove Owl' }).click()
  await expect(page.getByText('Owl', { exact: true })).toHaveCount(0)
})

test('asks to save only after the user starts or opens a profile', async ({ page, context }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'I am 18 or older' }).click()
  const title = page.getByRole('heading', { level: 1 })
  const dialog = page.getByRole('dialog')
  await expect(title).toHaveText('Talk about what you both want')
  await expect(dialog).toHaveCount(0)
  for (const path of ['/compare', '/open']) {
    await page.goto(path)
    await expect(title).toBeVisible()
    await expect(dialog).toHaveCount(0)
  }
  await home(page)
  await page.getByRole('link', { name: 'Make my profile' }).click()
  await expect(dialog).toBeVisible()
  // The user can close the dialog without a choice. A profile link asks again on the next visit.
  await page.keyboard.press('Escape')
  await expect(dialog).toHaveCount(0)
  await page.getByLabel('Alias').fill('Fox')
  const manage = await saveNew(page)
  const other = await context.newPage()
  await other.goto('/')
  await expect(other.getByRole('heading', { level: 1 })).toBeVisible()
  await expect(other.getByRole('dialog')).toHaveCount(0)
  await other.goto(manage)
  await expect(other.getByRole('dialog')).toBeVisible()
})

test('protects the saved list with a password', async ({ page }) => {
  await page.goto('/new')
  await page.getByRole('button', { name: 'I am 18 or older' }).click()
  await page.getByLabel('Protect the list with a password').check()
  await page.getByLabel('Password for this list').fill('horse battery')
  await page.getByRole('button', { name: 'Save on this device' }).click()
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByLabel('Alias').fill('Fluffy Fox')
  const manage = await saveNew(page)
  const share = await makeShare(page, 'Sam')
  await expect(page.getByText('This profile is in the saved list of this browser.')).toBeVisible()
  const text = (await stored(page))!
  expect(text).toContain('"mode":"password"')
  expect(text).not.toContain('Fluffy')
  expect(text).not.toContain(key(manage))

  // A new visit needs the password. The list then also gets the page that was opened before.
  await page.goto('/about')
  await page.goto(share)
  await page.getByText('Your saved list is locked').click()
  const field = page.getByLabel('Password for your saved list')
  await field.fill('wrong password')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(page.getByText('The password is wrong.')).toBeVisible()
  await field.fill('horse battery')
  await page.getByRole('button', { name: 'Unlock' }).click()
  await expect(field).toHaveCount(0)
  await profiles(page)
  await expect(page.locator('.saved')).toHaveCount(2)

  await page.getByRole('button', { name: 'Lock the list' }).click()
  await expect(page.locator('.saved')).toHaveCount(0)
  await expect(field).toBeVisible()
  page.on('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'I forgot this password' }).click()
  await expect(page.getByRole('dialog')).toBeVisible()
  expect(await stored(page)).toBeNull()
})
