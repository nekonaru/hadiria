import { expect, test } from '@playwright/test'

test('kiosk records a participant and resets for the next one', async ({ page }) => {
  const title = `E2E Kiosk ${Date.now()}`

  await page.goto('/login')
  await page.getByLabel('Username').fill('admin')
  await page.getByLabel('Password', { exact: true }).fill('admin12345')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()

  await page.getByRole('link', { name: '+ Buat event' }).first().click()
  await page.getByLabel('Nama event').fill(title)
  await page.getByLabel('Mode QR').selectOption('static')
  await page.getByRole('button', { name: 'Buat event' }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible({ timeout: 30_000 })

  const screenHref = await page.getByRole('link', { name: 'Layar QR' }).getAttribute('href')
  const eventId = screenHref!.split('/')[2]

  await page.goto(`/events/${eventId}/kiosk`)
  await page.getByLabel('Nama', { exact: false }).first().fill('Kiosk Satu')
  await page.getByLabel('NIM', { exact: false }).fill('2210519001')
  await page.getByRole('button', { name: 'Absen Sekarang' }).click()
  await expect(page.getByRole('heading', { name: 'Terima kasih!' })).toBeVisible({
    timeout: 30_000,
  })

  await page.getByRole('link', { name: 'Peserta berikutnya' }).click()
  await expect(page.getByLabel('Nama', { exact: false }).first()).toHaveValue('')
  await expect(page.getByLabel('NIM', { exact: false })).toHaveValue('')
})
