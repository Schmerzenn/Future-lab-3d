import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { createServer } from "node:net";
import { chromium } from "playwright-core";
import nextEnv from "@next/env";
import pg from "pg";

nextEnv.loadEnvConfig(process.cwd());
const chrome = [process.env.CHROME_PATH, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "/usr/bin/google-chrome"].find((candidate) => candidate && existsSync(candidate));
if (!chrome || !process.env.DATABASE_URL) throw new Error("Chrome and local DATABASE_URL are required");
const port = await new Promise((resolve, reject) => {
  const socket = createServer();
  socket.once("error", reject);
  socket.listen(0, "127.0.0.1", () => {
    const address = socket.address();
    if (!address || typeof address === "string") return reject(new Error("No free port"));
    socket.close(() => resolve(address.port));
  });
});
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], { cwd: process.cwd(), env: process.env, stdio: "pipe" });
let serverOutput = "";
for (const stream of [server.stdout, server.stderr]) stream.on("data", (chunk) => { serverOutput += chunk.toString(); });
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
let browser;

try {
  await db.connect();
  const deadline = Date.now() + 45_000;
  while (true) {
    if (server.exitCode !== null) throw new Error(`Next exited: ${serverOutput.slice(-1000)}`);
    try { if ((await fetch(base)).ok) break; } catch { /* starting */ }
    if (Date.now() > deadline) throw new Error(`Next did not start: ${serverOutput.slice(-1000)}`);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"] });
  mkdirSync("artifacts", { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await page.goto(`${base}/`, { waitUntil: "networkidle" });
  assert.equal(await page.getByText(/01 \/ Возможности|02 \/ Конфигуратор|03 \/ Каталог/).count(), 0);
  await page.screenshot({ path: "artifacts/ui-home-clean-1440.png", fullPage: true });

  await page.goto(`${base}/catalog?page=2`, { waitUntil: "networkidle" });
  await page.evaluate(() => { window.__catalogMarker = Math.random(); });
  const marker = await page.evaluate(() => window.__catalogMarker);
  const priceBounds = await db.query('SELECT MIN(price)::float AS min, MAX(price)::float AS max FROM "Product" WHERE "isPublished" = true');
  const { min, max } = priceBounds.rows[0];
  assert.equal(Number(await page.locator('input[name="minPrice"]').inputValue()), min);
  assert.equal(Number(await page.locator('input[name="maxPrice"]').inputValue()), max);
  assert.equal(await page.locator('aside[aria-label="Фильтры каталога"]').evaluate((element) => getComputedStyle(element).position), "static");
  for (const legend of ["Категории", "Материалы", "Цвета"]) {
    const group = page.locator(`fieldset:has(legend:text-is("${legend}"))`);
    const choices = group.locator('input[type="checkbox"]');
    if (await choices.count() > 5) {
      assert.equal(await choices.nth(5).isVisible(), false);
      await group.getByRole("button", { name: /Показать ещё/ }).click();
      assert.equal(await choices.nth(5).isVisible(), true);
      await group.getByRole("button", { name: "Свернуть" }).click();
      assert.equal(await choices.nth(5).isVisible(), false);
    }
  }
  const categories = page.locator('fieldset:has(legend:text-is("Категории")) input[type="checkbox"]');
  assert.ok(await categories.count() >= 2, "test database needs two categories");
  const firstCategory = await categories.nth(0).inputValue();
  const secondCategory = await categories.nth(1).inputValue();
  await categories.nth(0).check();
  await page.waitForURL((url) => url.searchParams.getAll("category").includes(firstCategory));
  assert.equal(new URL(page.url()).searchParams.has("page"), false, "filter change resets pagination");
  await page.locator(`input[name="category"][value="${secondCategory}"]`).check();
  await page.waitForURL((url) => url.searchParams.getAll("category").length === 2);
  assert.equal(await page.evaluate(() => window.__catalogMarker), marker, "filter navigation must preserve the document");
  const materials = page.locator('fieldset:has(legend:text-is("Материалы")) input[type="checkbox"]');
  if (await materials.count() >= 2) {
    await materials.nth(0).check();
    await page.waitForURL((url) => url.searchParams.getAll("material").length === 1);
    await materials.nth(1).check();
    await page.waitForURL((url) => url.searchParams.getAll("material").length === 2);
  }
  const colors = page.locator('fieldset:has(legend:text-is("Цвета")) input[type="checkbox"]');
  if (await colors.count() >= 2) {
    await colors.nth(0).check();
    await page.waitForURL((url) => url.searchParams.getAll("color").length === 1);
    await colors.nth(1).check();
    await page.waitForURL((url) => url.searchParams.getAll("color").length === 2);
  }
  const url = new URL(page.url());
  assert.equal(url.searchParams.getAll("category").length, 2);
  assert.equal(await page.evaluate(() => window.__catalogMarker), marker);
  await page.locator("#catalog-search").fill("ваза");
  await page.getByRole("button", { name: "Найти" }).click();
  await page.waitForURL((next) => next.searchParams.get("search") === "ваза");
  assert.equal(new URL(page.url()).searchParams.getAll("category").length, 2, "search retains multi-select filters");
  await page.getByRole("link", { name: "Дешевле" }).click();
  await page.waitForURL((next) => next.searchParams.get("sort") === "price-asc");
  assert.equal(new URL(page.url()).searchParams.get("search"), "ваза", "sort retains search");
  assert.equal(new URL(page.url()).searchParams.getAll("category").length, 2, "sort retains selected categories");
  await page.locator('input[name="minPrice"]').fill("-5");
  await page.locator('input[name="minPrice"]').blur();
  assert.equal(Number(await page.locator('input[name="minPrice"]').inputValue()), min);
  await page.locator('input[name="maxPrice"]').fill("1e9");
  await page.locator('input[name="maxPrice"]').blur();
  assert.equal(Number(await page.locator('input[name="maxPrice"]').inputValue()), max);
  await page.locator('input[name="minPrice"]').fill(String(max));
  await page.locator('input[name="maxPrice"]').fill(String(min));
  await page.getByRole("button", { name: "Применить" }).click();
  await page.locator('aside[aria-label="Фильтры каталога"] [role="alert"]').getByText(/не может быть больше/).waitFor();
  await page.locator('input[name="minPrice"]').fill(String(min));
  await page.locator('input[name="maxPrice"]').fill(String(max));
  await page.getByRole("button", { name: "Применить" }).click();
  await page.locator('aside[aria-label="Фильтры каталога"] [role="alert"]').waitFor({ state: "detached" });
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(100);
  await page.screenshot({ path: "artifacts/ui-catalog-multiselect-1440.png", fullPage: true });
  await page.getByRole("button", { name: "Сбросить" }).click();
  await page.waitForURL((next) => !next.searchParams.has("category") && !next.searchParams.has("material") && !next.searchParams.has("color"));
  assert.equal(Number(await page.locator('input[name="minPrice"]').inputValue()), min);
  assert.equal(Number(await page.locator('input[name="maxPrice"]').inputValue()), max);
  const badPrice = await fetch(`${base}/api/products?minPrice=-5`);
  assert.equal(badPrice.status, 400);
  const badRange = await fetch(`${base}/api/products?minPrice=200&maxPrice=100`);
  assert.equal(badRange.status, 400);
  assert.equal((await fetch(`${base}/api/products?minPrice=1e3`)).status, 400);
  const multiResponse = await fetch(`${base}/api/products?category=${encodeURIComponent(firstCategory)}&category=${encodeURIComponent(secondCategory)}`);
  assert.equal(multiResponse.status, 200);

  const mobile = await browser.newPage({ viewport: { width: 375, height: 812 }, isMobile: true, hasTouch: true });
  await mobile.goto(`${base}/catalog`, { waitUntil: "networkidle" });
  await mobile.getByRole("button", { name: "Фильтры" }).click();
  assert.equal(await mobile.locator('fieldset:has(legend:text-is("Категории")) input[type="checkbox"]').first().isVisible(), true);
  await mobile.screenshot({ path: "artifacts/ui-catalog-multiselect-375.png", fullPage: true });
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "mobile catalog has no horizontal overflow");
  await mobile.goto(`${base}/`, { waitUntil: "networkidle" });
  await mobile.screenshot({ path: "artifacts/ui-home-clean-375.png", fullPage: true });
  assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "mobile home has no horizontal overflow");
  console.log("Catalog multi-select, price validation, home and mobile browser checks passed");
} finally {
  await browser?.close();
  await db.end();
  server.kill();
}
