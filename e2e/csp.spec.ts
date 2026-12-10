import { expect, test } from '@playwright/test'

test('production build has no CSP violations and hydrates', async ({ page }) => {
  const violations: string[] = []
  page.on('console', (message) => {
    if (message.type() === 'error' && message.text().includes('Content Security Policy')) {
      violations.push(message.text())
    }
  })

  await page.goto('/login')
  await page.getByLabel('Password', { exact: true }).fill('rahasia')
  await page.getByRole('button', { name: 'Lihat password' }).click()
  await expect(page.locator('#password')).toHaveAttribute('type', 'text')
  expect(violations).toEqual([])
})
