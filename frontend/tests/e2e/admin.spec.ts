import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { enter, step } from './helpers'

const { version } = JSON.parse(readFileSync('src/domain/catalogue.snapshot.json', 'utf8'))

test('shows a published catalogue change in the editor', async ({ page }) => {
  await page.goto('/admin')
  await page.getByLabel('Email address').fill('admin@example.test')
  await page.getByLabel('Password', { exact: false }).first().fill('e2e-password')
  await page.getByRole('button', { name: 'Sign in' }).click()
  await page.getByRole('link', { name: 'Kinks', exact: true }).click()
  await page.getByRole('searchbox', { name: 'Search', exact: true }).fill('Wrestling')
  // The heading, the category and one kink.
  await expect(page.getByRole('row')).toHaveCount(3)
  await page.getByRole('button', { name: 'Edit' }).click()
  const label = page.getByRole('dialog').getByLabel('Label')
  await expect(label).toHaveValue('Wrestling')
  await label.fill('Play wrestling')
  await page.getByRole('button', { name: 'Save changes' }).click()
  await expect(page.getByText('Saved', { exact: true })).toBeVisible()

  const search = async () => {
    await enter(page, '/new')
    await step(page, 'Kinks')
    await page.locator('.segmented').getByText('Search', { exact: true }).click()
    await page.getByLabel('Search kinks').fill('wrestling')
    return page.getByRole('button', { name: /restling/ })
  }
  await expect(await search()).toHaveText(/^Wrestling/)

  await page.goto('/admin/kinks')
  await page
    .getByRole('button', { name: /Publish/ })
    .first()
    .click()
  await expect(page.getByText(`The current version is ${version}.`)).toBeVisible()
  await page.screenshot({ path: test.info().outputPath('publish.png') })
  await page
    .getByRole('alertdialog')
    .getByRole('button', { name: /Publish|Confirm/ })
    .click()
  await expect(page.getByText(`version ${version + 1}`).first()).toBeVisible()

  await page.evaluate(() => localStorage.clear())
  await expect(await search()).toHaveText(/^Play wrestling/)
})
