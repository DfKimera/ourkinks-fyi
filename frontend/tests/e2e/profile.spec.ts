import AxeBuilder from '@axe-core/playwright'
import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import {
  enter,
  expect,
  goToCategory,
  makeShare,
  rate,
  saveNew,
  setList,
  step,
  test,
} from './helpers'

test('makes, shares, compares and revokes', async ({ page, context }) => {
  await enter(page, '/new')
  await page.getByLabel('Alias').fill('Fox')
  await rate(page, 'Blindfolds', 5)
  await rate(page, 'Tickling', 1, async (row) => {
    await row.getByLabel(/^Limit/).selectOption('Hard limit')
  })
  await step(page, 'Medical')
  await page.getByRole('textbox', { name: 'Other details' }).fill('Allergic to latex')
  const manage = await saveNew(page)
  const shareA = await makeShare(page, 'Sam')

  await step(page, 'Medical')
  await expect(page.getByRole('textbox', { name: 'Other details' })).toHaveValue(
    'Allergic to latex',
  )

  // The share hides medical data.
  const other = await context.newPage()
  await other.goto(shareA)
  await expect(other.getByRole('heading', { name: 'Fox' })).toBeVisible()
  await expect(other.getByRole('listitem', { name: 'Blindfolds' })).toBeVisible()
  await expect(other.getByText(/This link does not show: Medical, Triggers/)).toBeVisible()
  await expect(other.getByText('Allergic to latex')).toHaveCount(0)

  // A second profile.
  await other.goto('/new')
  await other.getByLabel('Alias').fill('Owl')
  await rate(other, 'Blindfolds', 4)
  await rate(other, 'Tickling', 4)
  await saveNew(other)
  const shareB = await makeShare(other, 'Fox')

  await other.goto(`/compare#${shareA.split('#')[1]}~${shareB.split('#')[1]}`)
  await expect(other.getByRole('heading', { name: 'Fox and Owl' })).toBeVisible()
  await expect(other.locator('#group-conflict')).toContainText('Tickling')
  await expect(other.locator('#group-strong')).toContainText('Blindfolds')

  // The management link opens the profile again. The user can drag it to the bookmarks.
  await expect(other.getByText('Only for you. Do not send it.')).toHaveCount(0)
  const again = await context.newPage()
  await again.goto(manage)
  await expect(again.getByLabel('Alias')).toHaveValue('Fox')
  await step(again, 'Links and files')
  const bookmark = again.getByRole('link', { name: 'Manage Fox (private)' })
  await expect(bookmark).toHaveAttribute('href', manage)
  // The old paths still work.
  await again.goto('/contact')
  await again.goto(manage.replace('/private-manage', '/manage'))
  await expect(again.getByLabel('Alias')).toHaveValue('Fox')
  expect(again.url()).toBe(manage)
  await other.goto('/contact')
  await other.goto(shareA.replace('/share', '/s'))
  await expect(other.getByRole('heading', { name: 'Fox' })).toBeVisible()
  expect(other.url()).toBe(shareA)

  // A removed link stops.
  await step(again, 'Links and files')
  again.on('dialog', (dialog) => dialog.accept())
  await again.getByRole('button', { name: 'Remove this link' }).click()
  await expect(again.getByText('The link is removed.')).toBeVisible()
  await other.goto('/')
  await other.goto(shareA)
  await expect(other.getByText(/This link no longer works/)).toBeVisible()

  // The first tab has an old revision now.
  await page.getByRole('textbox', { name: 'Other details' }).fill('Changed')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText(/Not saved. This profile was changed in another tab/)).toBeVisible()
})

test('keeps the genitals section optional and discreet', async ({ page, context }) => {
  const genitals = (target: typeof page) =>
    target.getByRole('heading', { name: 'Body parts', exact: true })
  const makeProfile = async (target: typeof page, alias: string) => {
    await target.getByLabel('Alias').fill(alias)
    await step(target, 'Body parts')
    await expect(target.getByText(/you absolutely do not have to answer/)).toBeVisible()
    await target.getByRole('checkbox', { name: 'Vagina' }).check()
    await target.getByLabel('I had surgery to get it').check()
    const group = (name: string) => target.getByRole('group', { name })
    await group('Vagina: how I feel about it').getByLabel('I’m unsure about it').check()
    await group('Anus: how I feel about it').getByLabel('I’m comfortable using it').check()
    await group('A partner’s vagina').getByLabel('Maybe').check()
    return saveNew(target)
  }
  await enter(page, '/new')
  const manage = await makeProfile(page, 'Fox')
  const hidden = await makeShare(page, 'Sam')
  await page
    .getByRole('group', { name: 'Sections in this link' })
    .last()
    .getByLabel('Body parts')
    .check()
  const shown = await makeShare(page, 'Alex')

  // A link that hides the section does not mention it.
  const other = await context.newPage()
  await other.goto(hidden)
  await expect(other.getByRole('heading', { name: 'Fox' })).toBeVisible()
  await expect(other.getByText(/This link does not show: Medical, Triggers/)).toBeVisible()
  await expect(other.getByText(/body parts/i)).toHaveCount(0)

  await other.goto('/about')
  await other.goto(shown)
  await expect(genitals(other)).toBeVisible()
  const section = other.getByRole('region', { name: 'Body parts' })
  for (const text of ['Vagina', 'Vagina: Maybe', 'Had surgery to get it', 'Unsure about it'])
    await expect(section.getByText(text, { exact: true })).toBeVisible()
  await expect(other.getByText('Anus', { exact: true })).toBeVisible()

  // A comparison uses the section only if both links show it.
  const key = (url: string) => url.split('#')[1]
  await other.goto(`/compare#${key(shown)}~${key(hidden)}`)
  await expect(other.getByRole('heading', { name: 'Fox (1) and Fox (2)' })).toBeVisible()
  await expect(other.getByText(/body parts|vagina/i)).toHaveCount(0)
  await other.goto('/about')
  await other.goto(`/compare#${key(shown)}~${key(shown)}`)
  await expect(genitals(other)).toBeVisible()
  const first = other.locator('[data-group=discuss]').filter({ hasText: 'Talk about this first' })
  await expect(first.getByRole('listitem').first()).toHaveText(
    /Fox \(1\) may be comfortable with a partner’s vagina, and\s+Fox \(2\) is unsure about theirs/,
  )

  // The answers stay after a reload, and the owner can remove them.
  await other.goto('/about')
  await other.goto(manage)
  await step(other, 'Body parts')
  const origin = other.getByRole('group', { name: 'Vagina: how I got it' })
  await expect(origin.getByLabel('I had surgery to get it')).toBeChecked()
  await other.getByRole('checkbox', { name: 'Vagina' }).uncheck()
  for (const name of ['Anus: how I feel about it', 'A partner’s vagina'])
    await other.getByRole('group', { name }).getByLabel('No answer').check()
  await expect(other.getByRole('button', { name: 'Skip this section' })).toBeVisible()
})

test('asks for passwords, and deletes the profile', async ({ page, context }) => {
  await enter(page, '/new')
  await page.getByLabel('Alias').fill('Fox')
  const manage = await saveNew(page)
  const share = await makeShare(page, 'Sam')
  await page.getByLabel('Password (optional) for the management link').fill('correct hörse')
  await page.getByRole('button', { name: 'Set password' }).first().click()
  await expect(page.getByText('The password is set.')).toBeVisible()
  const card = page.getByRole('article').filter({ hasText: 'Sam' })
  await card.getByLabel(/^Password/).fill('battery staple')
  await card.getByRole('button', { name: 'Set password' }).click()
  await expect(card.getByText('The password is set.')).toBeVisible()

  // A save works with the new password, and the share keeps its password.
  await step(page, 'You')
  await page.getByLabel('Alias').fill('Red Fox')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText('Saved.', { exact: true })).toBeVisible()

  const other = await context.newPage()
  for (const [url, password] of [
    [share, 'battery staple'],
    [manage, 'correct hörse'],
  ] as const) {
    await other.goto('/about')
    await other.goto(url)
    await other.getByLabel('Password').fill('wrong password')
    await other.getByRole('button', { name: 'Open profile' }).click()
    await expect(other.getByText('The password is wrong.')).toBeVisible()
    await other.getByLabel('Password').fill(password)
    await other.getByRole('button', { name: 'Open profile' }).click()
    if (url === share) await expect(other.getByRole('heading', { name: 'Red Fox' })).toBeVisible()
    else await expect(other.getByLabel('Alias')).toHaveValue('Red Fox')
  }

  await step(page, 'Links and files')
  page.on('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Delete profile' }).click()
  await expect(page.getByRole('heading', { name: 'Talk about what you both want' })).toBeVisible()
  await other.goto('/about')
  await other.goto(manage)
  await expect(other.getByText(/This profile does not exist/)).toBeVisible()
})

test('exports, then opens and compares files offline', async ({ page, context }) => {
  await enter(page, '/new')
  await page.getByLabel('Alias').fill('Fox')
  await rate(page, 'Blindfolds', 5)
  const manage = await saveNew(page)
  page.on('dialog', (dialog) => dialog.accept())
  const save = async (button: string, path: string) => {
    const waiting = page.waitForEvent('download')
    await page.getByRole('button', { name: button }).click()
    await (await waiting).saveAs(path)
    return path
  }
  const info = test.info()
  const encrypted = await save('Download encrypted file', info.outputPath('encrypted.json'))
  const readable = await save('Download readable file', info.outputPath('readable.json'))
  // Short words can be in random base64 text by chance.
  for (const word of ['Blindfolds', '"alias"']) {
    expect(readFileSync(encrypted, 'utf8')).not.toContain(word)
    expect(readFileSync(readable, 'utf8')).toContain(word)
  }
  expect(JSON.parse(readFileSync(readable, 'utf8')).sections.identity.alias).toBe('Fox')

  await page.evaluate(() => navigator.serviceWorker.ready)
  await context.setOffline(true)
  await page.goto('/compare')
  const [first, second] = [
    page.locator('form').filter({ hasText: 'First profile' }),
    page.locator('form').filter({ hasText: 'Second profile' }),
  ]
  await second.getByLabel('Or use a profile file').setInputFiles(readable)
  await first.getByLabel('Or use a profile file').setInputFiles(encrypted)
  await expect(first.getByText(/This file is encrypted/)).toBeVisible()
  await first.getByLabel('Management link or share link').fill(manage)
  await first.getByRole('button', { name: 'Open' }).click()
  await expect(page.locator('#group-strong')).toContainText('Blindfolds')

  await page.goto('/open')
  await page.getByLabel('Profile file').setInputFiles(readable)
  await page.getByRole('button', { name: 'Make a new profile from this file' }).click()
  await expect(page.getByLabel('Alias')).toHaveValue('Fox')
  await page.getByRole('button', { name: 'Save and get my links' }).click()
  await expect(page.getByText(/Not saved. The server did not answer/)).toBeVisible()
})

test('answers kinks in the full list', async ({ page }) => {
  await enter(page, '/new')
  await step(page, 'Kinks')
  const row = page.getByRole('listitem', { name: 'Blindfolds' })
  const interest = row.getByRole('slider', { name: /^Giving/ })
  const drag = async (up: number, right = 0) => {
    const box = (await interest.boundingBox())!
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
    await page.mouse.move(x, y)
    await page.mouse.down()
    await page.mouse.move(x + right, y - up, { steps: 5 })
    await page.mouse.up()
  }
  await interest.scrollIntoViewIfNeeded()
  await expect(row).not.toHaveClass(/answered/)
  await drag(16 * 5)
  await expect(interest).toHaveText('4')
  await expect(row).toHaveClass(/answered/)
  await drag(-16 * 2)
  await expect(interest).toHaveText('2')
  await drag(0, 16)
  await expect(interest).toHaveText('3')
  await interest.click()
  await expect(interest).toHaveText('4')
  await drag(-16 * 5)
  await expect(interest).toHaveText('–')
  await expect(row).not.toHaveClass(/answered/)
  await interest.press('n')
  await expect(interest).toHaveText('N/A')
  await interest.press('5')

  await row.getByLabel(/^Limit/).selectOption('Soft limit')
  await row.getByLabel(/^Position/).selectOption('Top')
  await row.getByRole('button', { name: /^Partners/ }).click()
  // All partners are selected at the start, and one must stay.
  const partner = (name: string) => row.getByRole('checkbox', { name, exact: true })
  await expect(row.getByRole('button', { name: /^Partners/ })).toHaveText('Any partners')
  await partner('Enby / androgynous').uncheck()
  await partner('Masculine').uncheck()
  await expect(partner('Feminine')).toBeDisabled()
  await partner('Masculine').check()
  await row.getByLabel(/^Position/).focus()
  await expect(row.locator('.dropdown-list')).toHaveCount(0)
  await expect(row).not.toHaveClass(/noted/)
  await row.getByRole('button', { name: /notes/ }).click()
  await page.getByRole('textbox', { name: 'Notes' }).fill('Silk only')
  await page.keyboard.press('Escape')
  await expect(row).toHaveClass(/noted/)
  await page.getByLabel('Show', { exact: true }).selectOption('With notes')
  await expect(page.locator('.full-row')).toHaveCount(1)

  const manage = await saveNew(page)
  await page.goto('/about')
  await page.goto(manage)
  await step(page, 'Kinks')
  await page.getByLabel('Show', { exact: true }).selectOption('My answers')
  await expect(page.locator('.full-row')).toHaveCount(1)
  await expect(row.getByLabel(/^Limit/)).toHaveValue('soft')
  await expect(row.getByLabel(/^Position/)).toHaveValue('top')
  await expect(row.getByRole('button', { name: /^Partners/ })).toHaveText('Feminine, Masculine')
  await row.getByRole('button', { name: /notes/ }).click()
  await expect(page.getByRole('textbox', { name: 'Notes' })).toHaveValue('Silk only')
})

test('moves between the categories, and shows a short list', async ({ page }) => {
  await enter(page, '/new')
  await step(page, 'Kinks')
  const nav = page.getByRole('navigation', { name: 'Categories' })
  const here = nav.locator('.here')
  const summary = (id: string) => page.locator(`[data-category=${id}] > summary`)
  await expect(here).toContainText('Intimacy and touch')
  await nav.getByRole('button', { name: 'Next: Sex' }).click()
  await expect(summary('sex')).toBeInViewport()
  await expect(here).toContainText('Sex')
  await goToCategory(page, 'Fetish')
  await expect(summary('fetish')).toBeInViewport()
  await expect(here).toContainText('Fetish')
  await expect(nav.getByRole('button', { name: /^Next/ })).toHaveCount(0)
  // The bar also follows the scroll of the page, and shows the progress.
  const row = (name: string) => page.getByRole('listitem', { name, exact: true })
  await row('Rituals').evaluate((item) => item.scrollIntoView({ block: 'center' }))
  await expect(here).toContainText('Power play')
  await expect(here).toContainText('0 of 52')
  await row('Rituals')
    .getByRole('slider', { name: /^Giving/ })
    .press('3')
  await expect(here).toContainText('1 of 52')

  // On a small screen, only the line with the categories stays, and nothing is too wide.
  await page.setViewportSize({ width: 360, height: 740 })
  await goToCategory(page, 'Role play')
  await expect(nav).toBeInViewport({ ratio: 0.99 })
  await expect(page.getByRole('searchbox')).not.toBeInViewport()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
  await page.setViewportSize({ width: 1280, height: 720 })

  // The short list keeps the answers of the user.
  await page.getByText('Short list', { exact: true }).click()
  await expect(page.locator('.full-row')).toHaveCount(46)
  await expect(page.locator('[data-category=medical-play]')).toHaveCount(0)
  await row('Rituals')
    .getByRole('slider', { name: /^Giving/ })
    .press('Delete')
  await expect(row('Rituals')).toBeVisible()
  await expect(row('Caning')).toHaveCount(0)
  await page.getByRole('button', { name: 'Show 42 more in S&M' }).click()
  await expect(row('Caning')).toBeVisible()
  // The search looks in all kinks.
  const search = page.getByRole('searchbox', { name: 'Search all kinks' })
  await search.fill('catheter')
  await expect(page.locator('.full-row')).toHaveCount(1)
  await search.fill('')

  // The browser remembers the settings of the list.
  await setList(page, 'Show only the current category')
  await expect(page.locator('.full-group')).toHaveCount(1)
  await goToCategory(page, 'Bondage')
  await expect(row('Gags')).toBeVisible()
  await expect(page.locator('.full-group')).toHaveCount(1)
  await page.locator('.full-foot').getByRole('button', { name: 'Next: S&M' }).click()
  await expect(row('Spanking')).toBeVisible()
  await expect(row('Gags')).toHaveCount(0)
  await search.fill('gag')
  await expect(row('Gags')).toBeVisible()
})

test('finds kinks in the list, explains them and filters a shared profile', async ({
  page,
  context,
}) => {
  await enter(page, '/new')
  await step(page, 'Kinks')
  const row = (name: string) => page.getByRole('listitem', { name, exact: true })
  const search = page.getByRole('searchbox', { name: 'Search all kinks' })
  const set = async (name: string, values: Record<string, string>) => {
    for (const [column, value] of Object.entries(values))
      await row(name)
        .getByRole('slider', { name: new RegExp(`^${column}`) })
        .press(value)
  }

  // The search also knows types and other names.
  await row('Restraints')
    .getByRole('button', { name: /^Types/ })
    .click()
  await row('Restraints').getByLabel('Thumb cuffs').check()
  await row('Restraints').getByLabel('Rope', { exact: true }).check()
  await set('Restraints', { Giving: '0', Receiving: '5' })
  await search.fill('shibari')
  await expect(page.locator('.full-row')).toHaveCount(1)
  await set('Bondage - Rope', { Willingness: '4', Experience: '0' })
  await search.fill('')
  await set('Tickling', { Giving: '0', Receiving: '0' })
  // This kink has no position.
  await expect(row('Tickling').getByLabel(/^Position/)).toHaveCount(0)

  await row('Gags').getByRole('button', { name: 'About Gags' }).click()
  const info = page.getByRole('dialog', { name: 'Gags' })
  await expect(info).toContainText('Agree on a signal')
  // The photo comes from this site, because the content security policy blocks other sites.
  await expect
    .poll(() => info.getByRole('img').evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0)
  await expect(info.locator('figcaption')).toContainText('CC BY-SA')
  await info.getByRole('button', { name: 'Close' }).click()
  await expect(info).toHaveCount(0)

  await saveNew(page)
  const other = await context.newPage()
  await other.goto(await makeShare(page, 'Sam'))
  const list = other.getByRole('region', { name: 'Kinks' })
  await expect(list.locator('.full-row')).toHaveCount(3)
  await expect(list.getByText('Types: Thumb cuffs, Rope')).toBeVisible()
  for (const [filter, name] of [
    ['Favorites (1)', 'Restraints'],
    ['Wants to try (1)', 'Bondage - Rope'],
    ['Dislikes and limits (1)', 'Tickling'],
  ] as const) {
    await list.getByLabel('Show', { exact: true }).selectOption(filter)
    await expect(list.locator('.full-row')).toHaveCount(1)
    await expect(list.getByRole('listitem', { name, exact: true })).toBeVisible()
  }
  await list.getByRole('searchbox', { name: 'Search kinks' }).fill('gag')
  await list.getByRole('button', { name: 'Show all' }).click()
  await expect(list.locator('.full-row')).toHaveCount(3)

  // The reader marks kinks to talk about. The list is at the bottom, and stays on this device.
  const points = other.getByRole('region', { name: 'Talking points' })
  for (const name of ['Restraints', 'Tickling'])
    await list.getByRole('button', { name: `Talk about ${name}` }).click()
  await other.getByRole('button', { name: 'Talking points (2)' }).click()
  await expect(points).toBeInViewport()
  await expect(points).toBeFocused()
  await expect(points).toBeInViewport()
  await expect(points.getByRole('listitem')).toHaveCount(2)
  await check(other, 'shared profile')
  await expect(points.getByLabel('Talking points as text')).toHaveValue(
    /^- Restraints \(Giving: 0 of 5; Receiving: 5 of 5; Types: Thumb cuffs, Rope\)\n- Tickling/,
  )
  await points.getByRole('button', { name: 'Remove Tickling' }).click()
  await expect(list.getByRole('button', { name: 'Talk about Tickling' })).toHaveAttribute(
    'aria-pressed',
    'false',
  )
  await expect(points).toContainText('It goes away when you close this page.')
})

test('uses the correct numbers for each kink, and shows details', async ({ page, context }) => {
  await enter(page, '/new')
  await step(page, 'Kinks')
  const row = (name: string) => page.getByRole('listitem', { name, exact: true })
  await row('Kissing').getByRole('slider', { name: 'Interest, Kissing' }).press('4')
  await expect(row('Kissing').getByRole('slider', { name: /^(Giving|Receiving)/ })).toHaveCount(0)
  await row('Latex').getByRole('slider', { name: 'On me, Latex' }).press('5')
  await row('Latex').getByRole('slider', { name: 'On a partner, Latex' }).press('2')

  // “Interest” is above its two columns, and stays there when the page scrolls.
  await expect(row('Kissing').getByText('Interest', { exact: true })).toBeHidden()
  const group = page.locator('[data-category=power-play] > .full-part').first()
  const [names, last] = [group.locator('.full-head'), group.locator('.full-row').last()]
  await last.evaluate((item) => item.scrollIntoView({ block: 'center' }))
  await expect(names.getByText('Interest')).toBeInViewport()
  // The numbers of a row are in one line, also if two of them have their own names.
  const tops = await row('Latex')
    .getByRole('slider')
    .evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().top)))
  expect(new Set(tops).size).toBe(1)

  // The list can show the explanation and a photo. The browser remembers the choice.
  const photo = row('Latex').getByRole('img')
  await expect(photo).toHaveCount(0)
  await setList(page, 'Show kink descriptions and photos')
  await expect(row('Kissing')).toContainText('Kissing on the mouth or body.')
  await photo.scrollIntoViewIfNeeded()
  await expect
    .poll(() => photo.evaluate((image: HTMLImageElement) => image.naturalWidth))
    .toBeGreaterThan(0)
  await setList(page, 'Show only the current category')
  await check(page, 'list with details')
  await setList(page, 'Show all categories')

  await saveNew(page)
  const other = await context.newPage()
  await other.goto(await makeShare(page, 'Sam'))
  const read = (name: string) => other.getByRole('listitem', { name, exact: true })
  await expect(read('Kissing')).toContainText('Kissing on the mouth or body.')
  await expect(read('Kissing').locator('.cell')).toHaveCount(3)
  await expect(read('Latex').locator('.cell').nth(0)).toContainText('Partner')
  await expect(read('Latex').locator('.cell').nth(1)).toContainText('On them')
  await setList(other, 'Show kink descriptions and photos', false)
  await expect(read('Kissing')).not.toContainText('Kissing on the mouth or body.')
})

test('shows the words and names that the user wrote', async ({ page, context }) => {
  await enter(page, '/new')
  await page.getByLabel('Alias').fill('Fox')
  await page.getByRole('textbox', { name: 'Bio / Intro' }).fill('Hello')
  await page.getByLabel('Other', { exact: true }).check()
  await page.getByLabel('In your own words').fill('Moon being')
  await page.getByRole('button', { name: 'Add a point' }).click()
  // One presentation needs no name.
  await expect(page.getByLabel('I use different names for these')).toHaveCount(0)
  await page.getByRole('button', { name: 'Add another point' }).click()
  await page.getByLabel('I use different names for these').check()
  await page.getByLabel('Name for presentation 1').fill('Reynard')
  await page.getByLabel('Name for presentation 2').fill('Vixen')
  // Three steps go to the next name.
  const slider = page.getByRole('slider', { name: 'Gender presentation 2' })
  await expect(slider).toHaveAttribute('aria-valuetext', 'Androgynous')
  for (let i = 0; i < 3; i++) await slider.press('ArrowRight')
  await expect(slider).toHaveAttribute('aria-valuetext', 'Feminine')
  await step(page, 'Orientation')
  await page.getByLabel('Other', { exact: true }).check()

  // A longer name does not change the size or the place of the sliders.
  await step(page, 'Who you like')
  await page.getByRole('button', { name: 'Add a range' }).first().click()
  const [start, end] = [/range 1, start/, /range 1, end/].map((name) =>
    page.getByRole('slider', { name }),
  )
  const boxes = () => Promise.all([start!.boundingBox(), end!.boundingBox()])
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 720 })
    await start!.press('End')
    await end!.press('Home')
    const before = await boxes()
    await start!.press('Home')
    await end!.press('End')
    await expect(page.getByText('Hyper masculine to hyper feminine').last()).toBeVisible()
    expect(await boxes()).toEqual(before)
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  await saveNew(page)
  const share = await makeShare(page, 'Sam')

  const other = await context.newPage()
  await other.goto(share)
  const about = other.getByRole('region', { name: 'About' })
  for (const text of ['Moon being', 'Reynard: androgynous', 'Vixen: feminine'])
    await expect(about.getByText(text, { exact: true })).toBeVisible()
  await expect(about.getByText('Other', { exact: true })).toHaveCount(0)
  await expect(other.getByRole('region', { name: 'Orientation' })).toContainText('Other')

  // Words and names do not stay in the profile if the page does not show them.
  await step(page, 'You')
  await page.getByLabel('Other', { exact: true }).uncheck()
  await page.getByRole('button', { name: 'Remove' }).first().click()
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText('Saved.', { exact: true })).toBeVisible()
  await other.reload()
  await expect(about.getByRole('listitem').filter({ hasText: /^Feminine$/ })).toBeVisible()
  await expect(about.getByText(/Moon being|Vixen|Reynard/)).toHaveCount(0)
})

test('shows safety and medical answers to other people', async ({ page, context }) => {
  await enter(page, '/new')
  await step(page, 'Safety')
  await page.getByLabel('I’m on daily PrEP').check()
  await page.getByLabel('HPV vaccinated').check()
  await page.getByLabel('How often do you test for STIs?').fill('Every 3 months')
  await step(page, 'Medical')
  await page.getByLabel('I have a latex allergy').check()
  await page.getByRole('textbox', { name: 'Other details' }).fill('I have an inhaler')
  await step(page, 'Socials')
  await page.getByLabel('Telegram').fill('@fox')
  await page.getByLabel('Personal website').fill('fox.example')
  await step(page, 'Touch map')
  await page.locator('.figure-front [data-segment=throat]').click()
  await page.locator('.figure-back [data-segment=neck]').click()
  await saveNew(page)
  const sections = page.getByRole('group', { name: 'Sections in this link' }).last()
  await expect(sections.getByLabel('Socials')).not.toBeChecked()
  await sections.getByLabel('Medical').check()
  await sections.getByLabel('Socials').check()
  const share = await makeShare(page, 'Sam')

  const other = await context.newPage()
  await other.goto(share)
  const safety = other.getByRole('region', { name: 'Safety' })
  await expect(safety).toContainText('On daily PrEP')
  await expect(safety).toContainText('HPV vaccinated')
  await expect(safety).toContainText('Tests for STIs: Every 3 months')
  const medical = other.getByRole('region', { name: 'Medical' })
  await expect(medical).toContainText('Has a latex allergy')
  await expect(medical).toContainText('I have an inhaler')
  await expect(other.getByRole('region', { name: 'Socials' })).toContainText('Telegram@fox')
  await expect(other.getByRole('link', { name: 'fox.example' })).toHaveAttribute(
    'href',
    'https://fox.example/',
  )
  const touch = other.getByRole('region', { name: 'Touch map' })
  for (const name of ['Throat', 'Neck'])
    await expect(touch.getByRole('listitem').getByText(name, { exact: true })).toBeVisible()

  // The side bar scrolls to a section. On a small screen, it is a dropdown list.
  const nav = other.getByRole('navigation', { name: 'Sections of this profile' })
  await nav.getByRole('button', { name: 'Safety' }).click()
  await expect(safety).toBeInViewport()
  await other.setViewportSize({ width: 390, height: 700 })
  await expect(nav).toBeHidden()
  const select = other.getByLabel('Go to section')
  await select.selectOption({ label: '🩺 Medical' })
  await expect(medical).toBeInViewport()
  await other.evaluate(() => scrollTo(0, 0))
  await expect(select).toHaveValue('section-touchMap')

  const key = share.split('#')[1]
  await other.goto(`/compare#${key}~${key}`)
  await expect(other.getByText('Has a latex allergy')).toHaveCount(2)
})

test('colors zones and draws on the body map', async ({ page }) => {
  await enter(page, '/new')
  await step(page, 'Touch map')
  await page.getByText('Absolutely do not touch', { exact: true }).first().click()
  await page.locator('.figure-front [data-segment=stomach]').click()
  await expect(page.locator('.figure-front [data-segment=stomach] title')).toContainText(
    'Absolutely do not touch',
  )

  await page.getByText('Draw', { exact: true }).click()
  let box = (await page.locator('.figure-back svg').boundingBox())!
  await page.mouse.move(box.x + box.width * 0.4, box.y + box.height * 0.3)
  await page.mouse.down()
  await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.4, { steps: 8 })
  await page.mouse.up()
  await expect(page.locator('.figure-back .stroke')).toHaveCount(1)

  await page.getByText('Erase drawing', { exact: true }).click()
  // The toolbar has a different height for each tool.
  box = (await page.locator('.figure-back svg').boundingBox())!
  await page.mouse.click(box.x + box.width * 0.4, box.y + box.height * 0.3)
  await expect(page.locator('.stroke')).toHaveCount(0)
  await page.getByRole('button', { name: 'Undo' }).click()
  await expect(page.locator('.stroke')).toHaveCount(1)

  await page.getByText('Use a list instead').click()
  await page.getByLabel('Knees (front)').selectOption('ask')
  const manage = await saveNew(page)
  await page.goto('/about')
  await page.goto(manage)
  await step(page, 'Touch map')
  await expect(page.locator('.figure-back .stroke')).toHaveCount(1)
  await expect(page.locator('.figure-front [data-segment=knees] title')).toContainText('Ask first')
  await expect(page.locator('.figure-back [data-segment=knees-back] title')).toContainText(
    'Not answered',
  )
})

const check = async (page: Page, name: string) => {
  const { violations } = await new AxeBuilder({ page }).analyze()
  expect(
    violations.map((v) => [v.id, v.nodes[0]?.html]),
    name,
  ).toEqual([])
}

for (const scheme of ['light', 'dark'] as const) {
  test(`has no accessibility problems in the editor (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await enter(page, '/new')
    await page.getByRole('button', { name: 'Add a point' }).click()
    await page.getByRole('button', { name: 'Add another point' }).click()
    await page.getByLabel('I use different names for these').check()
    await page.getByLabel('Other', { exact: true }).check()
    await step(page, 'Body parts')
    await page.getByRole('checkbox', { name: 'Penis' }).check()
    for (const name of ['You', 'Body parts', 'Who you like', 'Dominance', 'Touch map', 'Safety']) {
      await step(page, name)
      await check(page, name)
    }
    await step(page, 'Kinks')
    await page.getByText('What do the numbers mean?').click()
    // All rows are the same, and a check of the full list is slow.
    await page.getByRole('button', { name: 'List settings' }).click()
    await check(page, 'list settings')
    await page.getByRole('button', { name: 'Done' }).click()
    await setList(page, 'Show only the current category')
    await goToCategory(page, 'Role play')
    await page.getByRole('button', { name: 'All categories' }).click()
    await check(page, 'category menu')
    await page
      .getByRole('slider', { name: /^Giving/ })
      .first()
      .press('4')
    await page
      .getByRole('button', { name: /^Add notes/ })
      .first()
      .click()
    await page.getByRole('textbox', { name: 'Notes' }).fill('Silk only')
    await check(page, 'notes dialog')
    await page.getByRole('button', { name: 'Done' }).click()
    await page
      .getByRole('button', { name: /^Partners/ })
      .first()
      .click()
    await check(page, 'full list')
  })

  test(`has no accessibility problems on the other pages (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await page.goto('/new')
    await page.getByRole('button', { name: 'I am 18 or older' }).click()
    await page.getByLabel('Protect the list with a password').check()
    await check(page, 'save dialog')
    await page.getByLabel('Password for this list').fill('horse battery')
    await page.getByRole('button', { name: 'Save on this device' }).click()
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await page.getByLabel('Alias').fill('Fox')
    await step(page, 'Dominance')
    await page.getByLabel('Switchy Dom').check()
    await page.getByLabel('Feminine').uncheck()
    await step(page, 'Safety')
    await page.getByLabel('HPV vaccinated').check()
    await rate(page, 'Blindfolds', 4)
    await saveNew(page)
    const share = await makeShare(page, 'Sam')
    await check(page, 'links')
    await page.getByRole('link', { name: 'OurKinks.fyi' }).click()
    await expect(page.getByRole('link', { name: 'Welcome back' })).toBeVisible()
    await check(page, 'home with a saved list')
    await page.getByRole('link', { name: 'My Profiles', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Profiles you can edit' })).toBeVisible()
    await check(page, 'saved list')
    await page.reload()
    await expect(page.getByLabel('Password for your saved list')).toBeVisible()
    await check(page, 'locked list')
    page.on('dialog', (dialog) => dialog.accept())
    await page.getByRole('button', { name: 'I forgot this password' }).click()
    await page.getByRole('button', { name: 'Do not save' }).click()
    await expect(page.getByRole('heading', { name: 'There is nothing here yet' })).toBeVisible()
    await check(page, 'no saved list')
    await page.goto(share)
    await expect(page.getByRole('region', { name: 'Dominance' })).toBeVisible()
    await check(page, 'profile')
    for (const path of ['/', '/compare', '/about', '/contact', '/open']) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await check(page, path)
    }
  })
}
