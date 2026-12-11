import { expect, test } from '@playwright/test'

test('a conditional field follows the trigger answer', async ({ page }) => {
  const title = `E2E Kondisional ${Date.now()}`

  await page.goto('/login')
  await page.getByLabel('Username').fill('admin')
  await page.getByLabel('Password', { exact: true }).fill('admin12345')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()

  await page.getByRole('link', { name: '+ Buat event' }).first().click()
  await page.getByLabel('Nama event').fill(title)
  await page.getByLabel('Mode QR').selectOption('static')
  await page.getByLabel('Tampil jika untuk Prodi').selectOption({ label: 'Tampil jika Nama' })
  await page.getByLabel('Nilai pemicu untuk Prodi').fill('Tamu')
  await page.getByRole('button', { name: 'Buat event' }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible({ timeout: 30_000 })

  const screenHref = await page.getByRole('link', { name: 'Layar QR' }).getAttribute('href')
  const eventId = screenHref!.split('/')[2]

  const participant = await browserPage(page)
  await participant.goto(`/a/${eventId}`)
  const prodi = participant.getByLabel('Prodi', { exact: false })
  await expect(prodi).toBeHidden()

  await participant.getByLabel('Nama', { exact: false }).first().fill('Tamu')
  await expect(prodi).toBeVisible()

  await participant.getByLabel('Nama', { exact: false }).first().fill('Mahasiswa')
  await expect(prodi).toBeHidden()
})

async function browserPage(page: import('@playwright/test').Page) {
  return page.context().newPage()
}
