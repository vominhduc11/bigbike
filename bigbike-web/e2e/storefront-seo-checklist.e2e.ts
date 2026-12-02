import { expect, test } from "@playwright/test";

test("catalog page 2 renders its own canonical and normalizes the legacy query", async ({
  page,
  request,
}) => {
  const redirect = await request.get("/sp/?paged=2&orderby=price", { maxRedirects: 0 });
  expect(redirect.status()).toBe(301);
  const location = new URL(redirect.headers().location, "https://bigbike.vn");
  expect(location.pathname).toBe("/sp/");
  expect(location.searchParams.get("page")).toBe("2");
  expect(location.searchParams.get("orderby")).toBe("price");
  expect(location.searchParams.has("paged")).toBe(false);

  await page.goto("/sp/?page=2");
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/sp\/\?page=2$/);
  await expect(page.getByRole("navigation").locator('a[href*="?paged="]')).toHaveCount(0);
});

test("the legacy sitemap leads to a navigable sitemap in both languages", async ({ page }) => {
  const landing = await page.goto("/sitemap.html");
  expect(landing?.status()).toBe(200);
  const alias = await landing?.request().redirectedFrom()?.response();
  expect(alias?.status()).toBe(301);
  await expect(page).toHaveURL(/\/so-do-trang-web\/$/);
  for (const [path, title] of [
    ["/so-do-trang-web/", /Sơ đồ trang BigBike/i],
    ["/en/sitemap/", /BigBike Website Sitemap/i],
  ] as const) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.locator('main a[href*="/product/"]').first()).toBeVisible();
  }
});

test("the audited article renders real content after a reload", async ({ page }) => {
  await page.goto("/tin-tuc/quan-ao-bao-ho-xe-may/");
  const heading = page.getByRole("heading", { level: 1, name: /7 loại quần áo bảo hộ xe máy/ });
  await expect(heading).toBeVisible();
  await page.reload();
  await expect(heading).toBeVisible();
  await expect(page.getByText(/This page couldn.t load/i)).toHaveCount(0);
});

test("article search shows the matching link on the first response", async ({ page, request }) => {
  const search = new URLSearchParams({ q: "Quần áo bảo hộ xe máy" });
  const listPath = `/tin-tuc/?${search}`;
  const articleHref = "/tin-tuc/quan-ao-bao-ho-xe-may/";
  const response = await request.get(listPath);
  expect(response.ok()).toBe(true);
  expect(await response.text()).toContain(`href="${articleHref}"`);

  await page.route(/\/api\/v1\/articles\?/, (route) => route.abort());
  await page.goto(listPath);
  await page.locator(`[data-article-card][href="${articleHref}"]`).click();
  await expect(
    page.getByRole("heading", { level: 1, name: /7 loại quần áo bảo hộ xe máy/ }),
  ).toBeVisible();
});

test("contact keeps a working browser email link", async ({ page }) => {
  for (const path of ["/", "/lien-he/"]) {
    await page.goto(path);
    await expect(page.locator('a[href^="mailto:"]').first()).toBeAttached();
    await expect(page.locator('a[href^="/cdn-cgi/l/email-protection"]')).toHaveCount(0);
  }
});

test("catalog filter logos and the certification badge have descriptive ALT text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/sp/");
  const logoRows = page.locator("[data-brand-filter-row]:has(img)");
  await expect(logoRows.first()).toBeVisible();
  for (const row of await logoRows.all()) {
    await expect(row.getByRole("checkbox")).toHaveAccessibleName(/\S/);
    await expect(row.locator("img")).toHaveAttribute("alt", /^Logo \S/);
  }
  const certification = page.locator('a[href^="https://online.gov.vn/"]');
  await expect(certification).toHaveAccessibleName(/Đã thông báo Bộ Công Thương/);
  await expect(certification.locator("img")).toHaveAttribute("alt", /Đã thông báo Bộ Công Thương/);
});

test("all eight homepage category images have ALT text in the page language", async ({ page }) => {
  const english = [
    "Motorcycle helmets",
    "Motorcycle riding suit",
    "Motorcycle riding gloves",
    "Motorcycle riding boots",
    "Motorcycle bags",
    "Protective accessories",
    "Bluetooth helmet intercom",
    "Motorcycle phone mounts - camera accessories",
  ];
  const vietnamese = [
    "MŨ BẢO HIỂM",
    "ÁO QUẦN MOTO PHƯỢT",
    "GĂNG TAY",
    "GIÀY",
    "BALÔ - TÚI ĐEO - TÚI TREO XE",
    "BẢO HỘ TAY CHÂN - PHỤ KIỆN BẢO HỘ",
    "TAI NGHE BLUETOOTH MŨ BẢO HIỂM",
    "GIÁ ĐỠ ĐIỆN THOẠI - PHỤ KIỆN CAMERA",
  ];
  for (const [path, expected] of [
    ["/", vietnamese],
    ["/en/", english],
  ] as const) {
    await page.goto(path);
    const images = page.locator("[data-home-category-grid] img");
    await expect(images).toHaveCount(8);
    expect(
      await images.evaluateAll((nodes) =>
        nodes.map((node) => node.getAttribute("alt")?.normalize("NFC")).sort(),
      ),
    ).toEqual(expected.toSorted());
  }
});

test("the protective clothing article shares the English cover and seven types", async ({
  page,
  request,
}) => {
  const slug = "quan-ao-bao-ho-xe-may";
  const vi = `/tin-tuc/${slug}/`;
  const en = `/en${vi}`;
  const cover = "quan-ao-bao-ho-xe-may-giup-tang-do-che-phu-va-ho-tro-bao-ve-khi-chay-xe.jpg";

  await page.goto(en);
  await expect(
    page.getByRole("heading", { level: 1, name: /7 Types and How to Choose/ }),
  ).toBeVisible();
  const article = page.locator("main article").first();
  await expect(article.getByRole("heading", { level: 3, name: /^[1-7]\./ })).toHaveCount(7);
  const coverImage = article.getByAltText(/Rider wearing a protective jacket/);
  await expect(coverImage).toHaveAttribute("src", new RegExp(cover));
  await expect
    .poll(() => coverImage.evaluate((node: HTMLImageElement) => node.naturalWidth))
    .toBeGreaterThan(0);
  const ogImage = page.locator('meta[property="og:image"]').first();
  await expect(ogImage).toHaveAttribute("content", new RegExp(cover));
  expect(
    (await request.get(new URL((await ogImage.getAttribute("content")) ?? "").pathname)).ok(),
  ).toBe(true);
  await expect(page.locator('link[hreflang="vi"]')).toHaveAttribute("href", new RegExp(`${vi}$`));
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", new RegExp(`${en}$`));
  await expect(page).toHaveTitle(/7 Types/);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute("content", /seven types/);

  for (const category of ["motorcycle-jackets-riding-pants", "summer-riding-gear"]) {
    const href = `/en/categories/${category}/`;
    await expect(article.locator(`a[href="${href}"]`)).toHaveCount(1);
    expect((await request.get(href, { maxRedirects: 0 })).status()).toBe(200);
  }

  await page.goto(vi);
  await expect(page.locator('link[hreflang="en"]')).toHaveAttribute("href", new RegExp(`${en}$`));
  await expect(page).toHaveTitle(/7 loại/);

  await page.goto("/en/tin-tuc/?q=Motorcycle+Protective+Clothing");
  const newsImage = page.locator(`[data-article-card][href="${en}"] img`);
  await expect(newsImage).toHaveAttribute("src", new RegExp(cover));
  await newsImage.scrollIntoViewIfNeeded();
  await expect
    .poll(() => newsImage.evaluate((node: HTMLImageElement) => node.naturalWidth))
    .toBeGreaterThan(0);
});

test("the mobile banner keeps its first image while arrows and autoplay advance", async ({
  page,
}) => {
  await page.setViewportSize({ width: 412, height: 823 });
  await page.goto("/en/");
  const banner = page.locator(".bb-main-banner");
  const firstImage = banner.locator(".bb-main-banner-img").first();
  await expect(firstImage).toHaveAttribute("fetchpriority", "high");
  const firstNode = await firstImage.elementHandle();
  const activeSlide = banner.locator("[data-product-code]:not([inert])");
  const firstCode = await activeSlide.getAttribute("data-product-code");

  await banner.getByRole("button", { name: /next/i }).click();
  await expect(activeSlide).not.toHaveAttribute("data-product-code", firstCode ?? "");
  await banner.getByRole("button", { name: /previous/i }).click();
  await expect(activeSlide).toHaveAttribute("data-product-code", firstCode ?? "");
  await expect(activeSlide).not.toHaveAttribute("data-product-code", firstCode ?? "", {
    timeout: 5000,
  });
  expect(await firstNode?.evaluate((node) => node.isConnected)).toBe(true);
});
