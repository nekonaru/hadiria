import { expect, test } from '@playwright/test'

test('offline check-in queues and sends when back online', async ({ page, browser }) => {
  const title = `E2E Offline ${Date.now()}`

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

  const participant = await browser.newPage()
  await participant.goto(`/a/${eventId}`)
  await participant.getByLabel('Nama', { exact: false }).first().fill('Peserta Offline')
  await participant.getByLabel('NIM', { exact: false }).fill('2210518888')
  await participant.context().setOffline(true)
  await participant.getByRole('button', { name: 'Absen Sekarang' }).click()
  await expect(participant.getByText(/tersimpan di perangkat/)).toBeVisible()
  await participant.context().setOffline(false)
  await expect(participant.getByRole('heading', { name: 'Berhasil!' })).toBeVisible({
    timeout: 30_000,
  })
})
