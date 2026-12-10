import { expect, test } from '@playwright/test'

test('wrong password is rejected', async ({ page }) => {
  await page.goto('/login')
  await page.getByLabel('Username').fill('admin')
  await page.getByLabel('Password', { exact: true }).fill('password-salah')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page.getByText('Username atau password salah')).toBeVisible()
})

test('organizer creates a static event and a participant checks in', async ({ page, browser }) => {
  const title = `E2E Seminar ${Date.now()}`

  await page.goto('/login')
  await page.getByLabel('Username').fill('admin')
  await page.getByLabel('Password', { exact: true }).fill('admin12345')
  await page.getByRole('button', { name: 'Masuk' }).click()
  await expect(page.getByRole('heading', { name: 'Dashboard' })).toBeVisible()

  await page.getByRole('link', { name: '+ Buat event' }).first().click()
  await page.getByLabel('Nama event').fill(title)
  await page.getByLabel('Lokasi').fill('Aula E2E')
  await page.getByLabel('Mode QR').selectOption('static')
  await page.getByRole('button', { name: 'Buat event' }).click()
  await expect(page.getByRole('heading', { name: title })).toBeVisible({ timeout: 30_000 })

  await page.getByRole('link', { name: 'Edit' }).click()
  await page.getByLabel('Nama event').fill(`${title} revisi`)
  await page.getByRole('button', { name: 'Simpan perubahan' }).click()
  await expect(page.getByRole('heading', { name: `${title} revisi` })).toBeVisible({
    timeout: 30_000,
  })

  const screenHref = await page.getByRole('link', { name: 'Layar QR' }).getAttribute('href')
  const eventId = screenHref!.split('/')[2]

  const participant = await browser.newPage()
  await participant.goto(`/a/${eventId}`)
  await expect(participant.locator('.sticky-cta')).toBeVisible()
  await participant.getByLabel('Nama', { exact: false }).first().fill('Peserta E2E')
  await participant.getByLabel('NIM', { exact: false }).fill('2210517777')
  await participant.getByLabel('Prodi', { exact: false }).fill('Informatika')
  await participant.getByRole('button', { name: 'Absen Sekarang' }).click()
  await expect(participant.getByRole('heading', { name: 'Berhasil!' })).toBeVisible({
    timeout: 30_000,
  })
  await expect(participant.getByRole('link', { name: /Download bukti/ })).toBeVisible()

  await participant.goto(`/a/${eventId}`)
  await participant.getByLabel('Nama', { exact: false }).first().fill('Peserta E2E')
  await participant.getByLabel('NIM', { exact: false }).fill('2210517777')
  await participant.getByRole('button', { name: 'Absen Sekarang' }).click()
  await expect(participant.getByRole('heading', { name: 'Sudah tercatat' })).toBeVisible({ timeout: 30_000 })

  await page.reload()
  await page.getByRole('tab', { name: 'Daftar hadir' }).click()
  await expect(page.getByText('Peserta E2E').first()).toBeVisible()
})

