import { expect, test } from '@playwright/test'

function toLocalInput(ms: number): string {
  return new Date(ms)
    .toLocaleString('sv-SE', { timeZone: 'Asia/Jakarta' })
    .slice(0, 16)
    .replace(' ', 'T')
}

test('a session scopes the participant check-in', async ({ page, browser }) => {
  const title = `E2E Sesi ${Date.now()}`
  const sessionName = 'Pagi'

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

  await page.goto(`/events/${eventId}?tab=pengaturan`)
  await page.getByLabel('Nama sesi').fill(sessionName)
  await page.getByLabel('Dibuka').fill(toLocalInput(Date.now() - 60 * 60_000))
  await page.getByLabel('Ditutup').fill(toLocalInput(Date.now() + 2 * 60 * 60_000))
  await page.getByRole('button', { name: 'Tambah sesi' }).click()
  await expect(page.getByText(sessionName).first()).toBeVisible({ timeout: 30_000 })

  const participant = await browser.newPage()
  await participant.goto(`/a/${eventId}`)
  await expect(participant.getByText(`Sesi ${sessionName}`)).toBeVisible()
  await participant.getByLabel('Nama', { exact: false }).first().fill('Peserta Sesi')
  await participant.getByLabel('NIM', { exact: false }).fill('2210517002')
  await participant.getByRole('button', { name: 'Absen Sekarang' }).click()
  await expect(participant.getByRole('heading', { name: 'Berhasil!' })).toBeVisible({
    timeout: 30_000,
  })

  await page.goto(`/events/${eventId}`)
  await expect(page.getByRole('heading', { name: 'Kehadiran per sesi' })).toBeVisible()
})
