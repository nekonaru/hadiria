import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'

test('key pages have no accessibility violations', async ({ page }) => {
  await page.goto('/login')
  await expect(page.getByRole('heading', { name: 'Masuk sebagai panitia' })).toBeVisible()
  let results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])

  await page.getByLabel('Username').fill('admin')
  await page.getByLabel('Password', { exact: true }).fill('admin12345')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])

  await page.getByRole('link', { name: 'Buat Event', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Buat event' })).toBeVisible()
  results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])

  await page.goto('/events/00000000-0000-0000-0000-000000000000')
  await expect(page.getByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeVisible()
  results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
})

test('dark mode has no accessibility violations', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Username').fill('admin')
  await page.getByLabel('Password', { exact: true }).fill('admin12345')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()
  await page.getByRole('button', { name: 'Ganti ke tema gelap' }).click()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  const results = await new AxeBuilder({ page }).analyze()
  expect(results.violations).toEqual([])
})
