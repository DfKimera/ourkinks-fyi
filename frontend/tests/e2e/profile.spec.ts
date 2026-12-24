import AxeBuilder from '@axe-core/playwright'
import { readFileSync } from 'node:fs'
import { enter, expect, makeShare, rate, saveNew, step, test } from './helpers'

test('makes, shares, compares and revokes', async ({ page, context }) => {
  await enter(page, '/new')
  await page.getByLabel('Alias').fill('Fox')
  await rate(page, 'Blindfolds', 5)
  await rate(page, 'Tickling', 1, async (card) => card.getByLabel('Hard limit').check())
  await step(page, 'Medical')
  await page.getByRole('textbox', { name: 'Medical' }).fill('Allergic to latex')
  const manage = await saveNew(page)
  const shareA = await makeShare(page, 'Sam')

  await step(page, 'Medical')
  await expect(page.getByRole('textbox', { name: 'Medical' })).toHaveValue('Allergic to latex')

  // The share hides medical data.
  const other = await context.newPage()
  await other.goto(shareA)
  await expect(other.getByRole('heading', { name: 'Fox' })).toBeVisible()
  await expect(other.getByRole('heading', { name: 'Blindfolds' })).toBeVisible()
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

  // The management link opens the profile again.
  const again = await context.newPage()
  await again.goto(manage)
  await expect(again.getByLabel('Alias')).toHaveValue('Fox')

  // A removed link stops.
  await step(again, 'Links and files')
  again.on('dialog', (dialog) => dialog.accept())
  await again.getByRole('button', { name: 'Remove this link' }).click()
  await expect(again.getByText('The link is removed.')).toBeVisible()
  await other.goto('/')
  await other.goto(shareA)
  await expect(other.getByText(/does not exist, or the link is wrong or removed/)).toBeVisible()

  // The first tab has an old revision now.
  await page.getByRole('textbox', { name: 'Medical' }).fill('Changed')
  await page.getByRole('button', { name: 'Save', exact: true }).click()
  await expect(page.getByText(/Not saved. This profile was changed in another tab/)).toBeVisible()
})

test('keeps the genitals section optional and discreet', async ({ page, context }) => {
  const genitals = (target: typeof page) =>
    target.getByRole('heading', { name: 'Genitals', exact: true })
  const makeProfile = async (target: typeof page, alias: string) => {
    await target.getByLabel('Alias').fill(alias)
    await step(target, 'Genitals')
    await expect(target.getByText(/you absolutely do not have to answer/)).toBeVisible()
    await target.getByLabel('Vagina').check()
    await target.getByLabel('and I had surgery to get it').check()
    await target.getByLabel('and I’m unsure about it').check()
    await target.getByLabel('Anus').check()
    return saveNew(target)
  }
  await enter(page, '/new')
  const manage = await makeProfile(page, 'Fox')
  const hidden = await makeShare(page, 'Sam')
  await page
    .getByRole('group', { name: 'Sections in this link' })
    .last()
    .getByLabel('Genitals')
    .check()
  const shown = await makeShare(page, 'Alex')

  // A link that hides the section does not mention it.
  const other = await context.newPage()
  await other.goto(hidden)
  await expect(other.getByRole('heading', { name: 'Fox' })).toBeVisible()
  await expect(other.getByText(/This link does not show: Medical, Triggers/)).toBeVisible()
  await expect(other.getByText(/genitals/i)).toHaveCount(0)

  await other.goto('/about')
  await other.goto(shown)
  await expect(genitals(other)).toBeVisible()
  await expect(other.getByText('Vagina: had surgery to get it, unsure about it')).toBeVisible()
  await expect(other.getByText('Anus', { exact: true })).toBeVisible()

  // A comparison uses the section only if both links show it.
  const key = (url: string) => url.split('#')[1]
  await other.goto(`/compare#${key(shown)}~${key(hidden)}`)
  await expect(other.getByRole('heading', { name: 'Fox (1) and Fox (2)' })).toBeVisible()
  await expect(other.getByText(/genitals|vagina/i)).toHaveCount(0)
  await other.goto('/about')
  await other.goto(`/compare#${key(shown)}~${key(shown)}`)
  await expect(genitals(other)).toBeVisible()

  // The answers stay after a reload, and the owner can remove them.
  await other.goto('/about')
  await other.goto(manage)
  await step(other, 'Genitals')
  const origin = other.getByRole('group', { name: 'Vagina: How I got it' })
  await expect(origin.getByLabel('and I had surgery to get it')).toBeChecked()
  await other.getByLabel('Vagina').uncheck()
  await other.getByLabel('Anus').uncheck()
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
  await page.getByLabel('Knees').selectOption('ask')
  const manage = await saveNew(page)
  await page.goto('/about')
  await page.goto(manage)
  await step(page, 'Touch map')
  await expect(page.locator('.figure-back .stroke')).toHaveCount(1)
  await expect(page.locator('.figure-front [data-segment=knees] title')).toContainText('Ask first')
})

for (const scheme of ['light', 'dark'] as const) {
  test(`has no accessibility problems that axe can find (${scheme})`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme })
    await enter(page)
    const check = async (name: string) => {
      const { violations } = await new AxeBuilder({ page }).analyze()
      expect(
        violations.map((v) => [v.id, v.nodes[0]?.html]),
        name,
      ).toEqual([])
    }
    await check('home')
    await page.goto('/new')
    await page.getByRole('button', { name: 'Add a point' }).click()
    await step(page, 'Genitals')
    await page.getByLabel('Penis').check()
    for (const name of ['You', 'Genitals', 'Who you like', 'Dominance', 'Kinks', 'Touch map']) {
      await step(page, name)
      await check(name)
    }
    for (const path of ['/compare', '/about', '/open']) {
      await page.goto(path)
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await check(path)
    }
  })
}
