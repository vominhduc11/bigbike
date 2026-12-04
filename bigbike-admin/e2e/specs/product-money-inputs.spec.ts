import { test, expect, expectRuntimeClean, type Page } from '../fixtures/admin-test'
import type { Locator } from '@playwright/test'
import { navigateSpa, waitForScreenReady } from '../utils/quality'

const VIEWPORTS = [
  { width: 1440, height: 900 },
  { width: 768, height: 1024 },
  { width: 375, height: 812 },
]
const FALLBACK_VARIANT_PRODUCT_ID = 'wp-prod-41359'

async function findPublicProductWithVariants(page: Page) {
  return page.evaluate(async () => {
    const response = await fetch('/api/v1/products?page=1&size=100')
    if (!response.ok) return null
    const body = await response.json()
    const items = Array.isArray(body) ? body : (body.items ?? body.content ?? [])
    const item = items.find(
      (candidate: { id?: string; variants?: unknown[] }) =>
        candidate.id && Array.isArray(candidate.variants) && candidate.variants.length > 0,
    )
    return item?.id ?? null
  })
}

async function replaceWithoutSaving(input: Locator, value: string, formatted: string) {
  await input.click()
  await input.press('Control+A')
  await input.type(value)
  await input.blur()
  await expect(input).toHaveValue(formatted)
}

test('product money inputs stay local and clean at desktop/tablet/mobile viewports', async ({
  adminPage,
  collect,
}) => {
  // The list response intentionally omits full variants; keep the verified
  // fixture id as a read-only fallback so this test reaches the real detail screen.
  const productId = (await findPublicProductWithVariants(adminPage)) || FALLBACK_VARIANT_PRODUCT_ID

  const mutationRequests: string[] = []
  adminPage.on('request', (request) => {
    const method = request.method()
    if (method !== 'GET' && request.url().includes('/api/v1/admin/products')) {
      mutationRequests.push(`${method} ${request.url()}`)
    }
  })

  // The shared runtime currently serves this unrelated catalogue endpoint as
  // 404, while the product editor only needs an empty list for this audit.
  // Keep the money-input check focused and do not mutate product data.
  await adminPage.route('**/api/v1/admin/size-scales', (route) =>
    route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: '[]',
    }),
  )

  await navigateSpa(adminPage, `/admin/products/${productId}`)
  await waitForScreenReady(adminPage)

  // PRODUCT_RULE_013: with choices, prices live on the choices only.
  const section = (heading: RegExp) =>
    adminPage
      .locator('.detail-section')
      .filter({ has: adminPage.getByRole('heading', { name: heading }) })
  const choices = section(/^Lựa chọn sản phẩm/)
  await expect(section(/^Trạng thái/)).toBeVisible()
  await expect(section(/^Giá & trạng thái/)).toHaveCount(0)
  await choices.getByText('Điền giá cho tất cả lựa chọn', { exact: true }).click()
  const bulk = choices.locator('details').first()

  for (const viewport of VIEWPORTS) {
    await adminPage.setViewportSize(viewport)

    await replaceWithoutSaving(bulk.getByLabel(/^Giá niêm yết/), '2000000', '2.000.000')
    await replaceWithoutSaving(bulk.getByLabel(/^Giá khuyến mãi/), '0', '')
    await replaceWithoutSaving(
      choices.locator('input[aria-label^="Giá niêm yết"]:visible:not(details input)').first(),
      '2300000',
      '2.300.000',
    )
  }

  // Filling every choice asks first and only changes the in-memory form.
  await adminPage.setViewportSize({ width: 1440, height: 900 })
  await replaceWithoutSaving(bulk.getByLabel(/^Giá niêm yết/), '2400000', '2.400.000')
  await bulk.getByRole('button', { name: 'Áp dụng', exact: true }).click()
  await adminPage.getByRole('button', { name: 'Xác nhận', exact: true }).click()
  for (const input of await choices.locator('tbody input[aria-label^="Giá niêm yết"]').all()) {
    await expect(input).toHaveValue('2.400.000')
  }

  expect(
    mutationRequests,
    'Gõ/chọn giá không được gọi API mutation trước Lưu/Áp dụng nghiệp vụ',
  ).toEqual([])
  expectRuntimeClean(collect)
})

test('a product without choices keeps its own price inputs', async ({ adminPage, collect }) => {
  await navigateSpa(adminPage, '/admin/products/new')
  const pricingCard = adminPage
    .locator('.detail-section')
    .filter({ has: adminPage.getByRole('heading', { name: /^Giá & trạng thái/ }) })
  await replaceWithoutSaving(pricingCard.getByLabel(/^Giá niêm yết/), '2000000', '2.000.000')
  await replaceWithoutSaving(pricingCard.getByPlaceholder('vd: 5.500.000'), '0', '')
  expectRuntimeClean(collect)
})
