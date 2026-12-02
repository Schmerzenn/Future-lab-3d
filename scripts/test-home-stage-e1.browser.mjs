import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { createServer } from "node:net";
import { chromium } from "playwright-core";

const chrome = [process.env.CHROME_PATH, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "/usr/bin/google-chrome"].find((candidate) => candidate && existsSync(candidate));
if (!chrome) throw new Error("Chrome is required for storefront browser checks");

const port = await new Promise((resolve, reject) => {
  const socket = createServer();
  socket.once("error", reject);
  socket.listen(0, "127.0.0.1", () => {
    const address = socket.address();
    if (!address || typeof address === "string") return reject(new Error("Port unavailable"));
    socket.close(() => resolve(address.port));
  });
});

const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], { cwd: process.cwd(), env: process.env, stdio: "pipe" });
let serverOutput = "";
for (const stream of [server.stdout, server.stderr]) stream.on("data", (chunk) => { serverOutput += chunk.toString(); });
let browser;

async function inspectPage(page, width, path) {
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const response = await page.goto(`${base}${path}`, { waitUntil: "networkidle", timeout: 30_000 });
  assert.equal(response?.status(), 200, `${path} HTTP status at ${width}px`);
  await page.evaluate(async () => {
    await document.fonts.ready;
    const images = [...document.images];
    for (const image of images) image.loading = "eager";
    await Promise.race([
      Promise.all(images.map((image) => image.decode().catch(() => undefined))),
      new Promise((resolve) => setTimeout(resolve, 15_000))
    ]);
  });
  const state = await page.evaluate(() => ({
    documentWidth: document.documentElement.scrollWidth,
    viewportWidth: window.innerWidth,
    brokenImages: [...document.images].filter((image) => !image.complete || image.naturalWidth === 0).map((image) => image.currentSrc),
    headerHeight: document.querySelector("header")?.getBoundingClientRect().height,
    hero: document.querySelector("main > section")?.getBoundingClientRect().toJSON(),
    headerSearches: document.querySelectorAll('header input[type="search"]').length,
    logoCount: [...document.querySelectorAll("header img, footer img")].filter((image) => image.currentSrc.includes("favikon.svg")).length
  }));
  assert.ok(state.documentWidth <= state.viewportWidth, `horizontal overflow at ${width}px on ${path}: ${state.documentWidth}`);
  assert.deepEqual(state.brokenImages, [], `broken images at ${width}px on ${path}`);
  assert.deepEqual(errors, [], `browser errors at ${width}px on ${path}`);
  assert.equal(state.headerSearches, 0, `no header search at ${width}px`);
  assert.equal(state.logoCount, 2, `original logo in header and footer at ${width}px`);
  assert.match(await page.title(), /Лаборатория будущего/, `SEO title at ${width}px on ${path}`);
  assert.ok(state.hero && Math.abs(state.hero.left) < 1 && Math.abs(state.hero.right - width) < 1, `full-width hero at ${width}px on ${path}`);
  assert.ok(state.headerHeight >= 70, `header at ${width}px`);
  return state;
}

try {
  const deadline = Date.now() + 45_000;
  while (true) {
    if (server.exitCode !== null) throw new Error(`Next exited: ${serverOutput.slice(-1000)}`);
    try { if ((await fetch(base, { signal: AbortSignal.timeout(5000) })).ok) break; } catch { /* starting */ }
    if (Date.now() > deadline) throw new Error(`Next did not start: ${serverOutput.slice(-1000)}`);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }

  console.log("storefront server ready");
  browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox"], timeout: 20_000 });
  console.log("Chrome ready");
  mkdirSync("artifacts", { recursive: true });

  for (const width of [320, 375, 768, 1024, 1440]) {
    console.log(`checking home ${width}px`);
    const page = await browser.newPage({ viewport: { width, height: width < 768 ? 812 : 900 }, deviceScaleFactor: 1 });
    await inspectPage(page, width, "/");
    const headings = await page.locator("main h2").allTextContents();
    assert.ok(!headings.some((title) => /Три шага от модели|Где применяется 3D-печать/.test(title)));
    assert.equal(await page.locator('a[href*="#how-it-works"]').count(), 0);
    await page.getByRole("heading", { level: 1, name: /От цифровой модели/ }).waitFor();
    for (const title of ["От файла до заявки", "Настройки печати", "Готовые изделия", "Коротко о главном", "Есть 3D-модель"]) {
      await page.getByRole("heading", { level: 2, name: new RegExp(title) }).waitFor();
    }
    if (width === 1440) {
      const imageWidths = await page.locator('section[aria-labelledby="featured-title"] a[href^="/product/"] > div.relative').evaluateAll((items) => items.map((item) => Math.round(item.getBoundingClientRect().width)));
      assert.ok(imageWidths.length > 0 && imageWidths.every((size) => Math.abs(size - imageWidths[0]) <= 1), "featured product image frames use equal widths");
    }
    if (width === 375) {
      await page.locator('header summary[aria-label="Открыть меню"]').click();
      await page.locator('header details nav a[href="/catalog"]').click();
      assert.equal(await page.locator("header details").getAttribute("open"), null, "mobile menu closes after navigation");
      await page.goto(base, { waitUntil: "networkidle" });
    }
    if (width === 375 || width === 1440) await page.screenshot({ path: `artifacts/storefront-home-${width}.png`, fullPage: true });
    await page.close();
    console.log(`home ${width}px: layout, brand, sections, menu, images passed`);
  }

  for (const width of [320, 375, 768, 1024, 1440]) {
    console.log(`checking catalog ${width}px`);
    const page = await browser.newPage({ viewport: { width, height: width < 768 ? 812 : 900 }, deviceScaleFactor: 1 });
    const state = await inspectPage(page, width, "/catalog");
    if (width >= 1024) assert.ok(state.hero.height >= 300 && state.hero.height <= 420, `compact catalog hero at ${width}px: ${state.hero.height}`);
    await page.getByRole("searchbox", { name: "Поиск по названию товара" }).waitFor();
    await page.getByRole("searchbox", { name: "Поиск по названию товара" }).focus();
    await page.keyboard.press("Tab");
    assert.equal(await page.getByRole("button", { name: "Найти" }).evaluate((button) => button === document.activeElement && button.matches(":focus-visible")), true, `keyboard focus on search action at ${width}px`);
    assert.equal(await page.locator("main > section").getByText(/Найдено товаров/).count(), 0);
    await page.getByText(/Найдено товаров:/).waitFor();
    if (width >= 1024) {
      const sidebar = page.getByRole("complementary", { name: "Фильтры каталога" });
      assert.ok(await sidebar.isVisible(), "desktop filter sidebar is visible");
      await page.waitForFunction(() => {
        const side = document.querySelector('aside[aria-label="Фильтры каталога"]');
        const results = document.querySelector("#catalog-results");
        return Boolean(side && results && side.getBoundingClientRect().right < results.getBoundingClientRect().left);
      }, null, { timeout: 10_000 });
    }
    if (width === 375) {
      await page.getByRole("button", { name: "Фильтры" }).click();
      assert.ok(await page.locator("#catalog-filter-panel").isVisible(), "mobile filters open");
      await page.screenshot({ path: "artifacts/ui-catalog-filters-open-375.png", fullPage: true });
      await page.getByRole("button", { name: "Фильтры" }).click();
      assert.equal(await page.locator("#catalog-filter-panel").isVisible(), false, "mobile filters close");
    }
    if (width === 375 || width === 1440) await page.screenshot({ path: `artifacts/storefront-catalog-${width}.png`, fullPage: true });
    await page.close();
    console.log(`catalog ${width}px: layout, search controls, images passed`);
  }

  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/catalog`, { waitUntil: "networkidle" });
  const firstCard = page.locator("main article").first();
  const title = (await firstCard.locator("h2").innerText()).trim();
  const categoryHref = await firstCard.locator('a[href^="/catalog/"]').first().getAttribute("href");
  assert.ok(title && categoryHref, "catalog has a product for search checks");
  const category = categoryHref.split("/").at(-1);
  await page.goto(`${base}${categoryHref}`, { waitUntil: "networkidle" });
  await page.getByRole("complementary", { name: "Фильтры каталога" }).waitFor();
  await page.getByRole("link", { name: "Дешевле" }).click();
  await page.waitForURL((url) => url.pathname === categoryHref && url.searchParams.get("sort") === "price-asc");
  await page.locator("aside #inStock").click();
  await page.getByRole("option", { name: "В наличии" }).click();
  await page.waitForURL((url) => url.pathname === "/catalog" && url.searchParams.get("category") === category && url.searchParams.get("inStock") === "true");
  await page.goto(`${base}/catalog?category=${encodeURIComponent(category)}&page=2&sort=price-desc`, { waitUntil: "networkidle" });
  await page.evaluate(() => { window.__catalogNavigationMarker = "kept"; });
  let delayedCatalogRequest = false;
  await page.route("**/catalog?*", async (route) => {
    if (!delayedCatalogRequest && route.request().url().includes("_rsc=")) {
      delayedCatalogRequest = true;
      await new Promise((resolve) => setTimeout(resolve, 700));
    }
    await route.continue();
  });
  await page.getByRole("searchbox", { name: "Поиск по названию товара" }).fill(title);
  await page.getByRole("button", { name: "Найти" }).click();
  await page.getByRole("status", { name: "Обновление товаров" }).waitFor();
  await page.waitForURL((url) => url.searchParams.get("search") === title);
  assert.equal(delayedCatalogRequest, true, "catalog server navigation was delayed for loading-state check");
  let params = new URL(page.url()).searchParams;
  assert.equal(params.get("category"), category, "search preserves category");
  assert.equal(params.get("sort"), "price-desc", "search preserves sort");
  assert.equal(params.has("page"), false, "new search resets pagination");
  assert.equal(await page.evaluate(() => window.__catalogNavigationMarker), "kept", "search keeps the document mounted");
  await firstCard.locator("h2").getByText(title).waitFor();
  await page.getByRole("link", { name: "Дешевле" }).click();
  await page.waitForURL((url) => url.searchParams.get("sort") === "price-asc");
  params = new URL(page.url()).searchParams;
  assert.equal(params.get("search"), title, "sort preserves search");
  assert.equal(params.get("category"), category, "sort preserves category");
  assert.equal(await page.evaluate(() => window.__catalogNavigationMarker), "kept", "sorting keeps the document mounted");
  await page.locator('aside form button[type="submit"]').click();
  await page.waitForLoadState("networkidle");
  assert.equal(new URL(page.url()).searchParams.get("search"), title, "filters preserve search");
  await page.getByRole("button", { name: "Очистить", exact: true }).click();
  await page.waitForURL((url) => !url.searchParams.has("search"));
  assert.equal(new URL(page.url()).searchParams.get("category"), category, "clear preserves category");
  assert.equal(await page.evaluate(() => window.__catalogNavigationMarker), "kept", "filter and clear keep the document mounted");
  await page.locator("aside #inStock").click();
  await page.getByRole("option", { name: "В наличии" }).click();
  await page.waitForURL((url) => url.searchParams.get("inStock") === "true");
  assert.equal(new URL(page.url()).searchParams.get("category"), category, "availability filter preserves category");
  assert.equal(await page.evaluate(() => window.__catalogNavigationMarker), "kept", "selecting a filter keeps the document mounted");

  await page.goto(`${base}/catalog?search=${encodeURIComponent("zzzz-no-such-product-zzzz")}`, { waitUntil: "networkidle" });
  await page.getByText(/По запросу «zzzz-no-such-product-zzzz» ничего не найдено/).waitFor();
  const pagination = page.getByRole("navigation", { name: "Пагинация каталога" });
  await page.goto(`${base}/catalog`, { waitUntil: "networkidle" });
  if (await pagination.count()) {
    await pagination.getByRole("link", { name: "2", exact: true }).click();
    await page.waitForURL((url) => url.searchParams.get("page") === "2");
    console.log("pagination: second page navigation passed");
  } else {
    console.log("pagination: no second page in local catalog; reset and query preservation checked");
  }
  await page.goto(`${base}/catalog?search=${encodeURIComponent("а")}&material=PLA`, { waitUntil: "networkidle" });
  if (await pagination.count()) {
    await pagination.getByRole("link", { name: "2", exact: true }).click();
    await page.waitForURL((url) => url.searchParams.get("page") === "2");
    params = new URL(page.url()).searchParams;
    assert.equal(params.get("search"), "а", "pagination preserves search");
    assert.equal(params.get("material"), "PLA", "pagination preserves material filter");
    console.log("pagination with search and material filter passed");
  } else {
    console.log("pagination with search and material: no second page for this data set");
  }
  await page.close();
  console.log("catalog search, filters, sort, page reset, clear and empty state passed");
} finally {
  await browser?.close();
  server.kill();
}
