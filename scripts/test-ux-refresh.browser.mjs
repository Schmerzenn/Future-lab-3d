import assert from "node:assert/strict";
import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { createServer } from "node:net";
import nextEnv from "@next/env";
import pg from "pg";
import { chromium } from "playwright-core";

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
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], { cwd: process.cwd(), env: { ...process.env, NEXTAUTH_URL: base, PRINTMARGIN_INTEGRATION_MODE: "off" }, stdio: "pipe" });
let serverOutput = "";
for (const stream of [server.stdout, server.stderr]) stream.on("data", (chunk) => { serverOutput += chunk.toString(); });
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
let browser;
let fixtureUserId;
let fixtureOtherUserId;
let fixtureManagerUserId;
let fixtureOrderId;
const fixtureRequestIds = [];

async function checkPage(page, path, width, name) {
  const response = await page.goto(`${base}${path}`, { waitUntil: "networkidle", timeout: 30_000 });
  assert.equal(response?.status(), 200, `${name} status`);
  await page.evaluate(async () => {
    await document.fonts.ready;
    for (const image of document.images) image.loading = "eager";
    await Promise.race([Promise.all([...document.images].map((image) => image.decode().catch(() => undefined))), new Promise((resolve) => setTimeout(resolve, 10_000))]);
  });
  const layout = await page.evaluate(() => ({
    width: document.documentElement.scrollWidth,
    viewport: innerWidth,
    broken: [...document.images].filter((image) => !image.complete || !image.naturalWidth).map((image) => image.currentSrc),
    headerBottom: document.querySelector("header")?.getBoundingClientRect().bottom,
    hero: document.querySelector("main > section")?.getBoundingClientRect().toJSON()
  }));
  assert.ok(layout.width <= layout.viewport, `${name} overflow at ${width}: ${layout.width}`);
  assert.deepEqual(layout.broken, [], `${name} broken images`);
  if (name !== "product") {
    assert.ok(layout.hero && Math.abs(layout.hero.left) < 1 && Math.abs(layout.hero.right - width) < 1, `${name} full-width hero`);
    assert.ok(Math.abs(layout.hero.top - layout.headerBottom) < 2, `${name} hero directly below header`);
  }
  if (width === 375 || width === 1440) await page.screenshot({ path: `artifacts/ux-${name}-${width}.png`, fullPage: true });
  console.log(`${name} ${width}px passed`);
}

try {
  await db.connect();
  const deadline = Date.now() + 45_000;
  while (true) {
    if (server.exitCode !== null) throw new Error(`Next exited: ${serverOutput.slice(-1000)}`);
    try { if ((await fetch(base, { signal: AbortSignal.timeout(5000) })).ok) break; } catch { /* starting */ }
    if (Date.now() > deadline) throw new Error(`Next did not start: ${serverOutput.slice(-1000)}`);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--no-sandbox", "--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl"] });
  mkdirSync("artifacts", { recursive: true });
  const catalog = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  await catalog.goto(`${base}/catalog`, { waitUntil: "networkidle" });
  const productPath = await catalog.locator('article a[href^="/product/"]').first().getAttribute("href");
  assert.ok(productPath, "catalog contains a product");
  await catalog.close();
  for (const width of [375, 768, 1440]) {
    for (const [name, path] of [["catalog", "/catalog"], ["custom-order", "/custom-order"], ["delivery", "/delivery"], ["product", productPath]]) {
      const page = await browser.newPage({ viewport: { width, height: width < 768 ? 812 : 900 } });
      await checkPage(page, path, width, name);
      if (name === "custom-order") assert.ok(await page.getByRole("heading", { name: "Данные для расчета" }).isVisible());
      if (name === "product" && await page.getByRole("button", { name: "Показать изображение 2" }).count()) {
        await page.getByRole("button", { name: "Показать изображение 2" }).click();
        assert.equal(await page.getByRole("button", { name: "Показать изображение 2" }).getAttribute("aria-pressed"), "true");
      }
      await page.close();
    }
  }

  const guest = await browser.newContext();
  const guestPayload = { customerName: "UX Test Guest", customerPhone: "+79001234567", customerEmail: `ux-guest-${randomUUID().slice(0, 8)}@example.test`, material: "PLA", color: "Белый", infillPercent: "50", scalePercent: "150", quantity: "2", fileUrl: "https://example.test/fixture.stl" };
  const guestResponse = await guest.request.post(`${base}/api/custom-order`, { multipart: guestPayload });
  assert.equal(guestResponse.status(), 201, await guestResponse.text());
  const guestOrder = (await guestResponse.json()).customOrder;
  const fixtureRequestId = guestOrder.id;
  fixtureRequestIds.push(fixtureRequestId);
  assert.match(guestOrder.claimToken ?? "", /^[A-Za-z0-9_-]{43}$/);
  assert.equal((await guest.request.post(`${base}/api/account/custom-requests/claim`, { data: { token: guestOrder.claimToken } })).status(), 401);
  await guest.close();

  const email = `ux-account-${randomUUID().slice(0, 8)}@example.test`;
  const password = randomBytes(16).toString("hex");
  const salt = randomBytes(16).toString("hex");
  const hash = `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
  fixtureUserId = randomUUID();
  await db.query('INSERT INTO "User" (id,email,"passwordHash",role,"updatedAt") VALUES ($1,$2,$3,$4,now())', [fixtureUserId, email, hash, "CUSTOMER"]);
  const accountContext = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const account = await accountContext.newPage();
  await account.goto(`${base}/login`);
  await account.locator('input[name="email"]').fill(email);
  await account.locator('input[name="password"]').fill(password);
  await account.locator('form:has(input[name="password"]) button[type="submit"]').click();
  await account.waitForURL((url) => url.pathname === "/", { timeout: 20_000 });
  await account.waitForFunction(async (expected) => (await (await fetch("/api/auth/session")).json()).user?.email === expected, email);
  const productRow = (await db.query('SELECT id, "materialOptions", "colorOptions", "sizeOptions" FROM "Product" WHERE "isPublished"=true AND cardinality("materialOptions")>0 AND cardinality("colorOptions")>0 AND cardinality("sizeOptions")>0 LIMIT 1')).rows[0];
  assert.ok(productRow, "published product with order options exists");
  const catalogOrder = await account.evaluate(async ({ product, email }) => {
    const response = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ customerName: "UX Test Customer", customerEmail: email, customerPhone: "+79001234567", city: "Москва", address: "Тестовая улица, 1", deliveryMethod: "PICKUP", paymentMethod: "AGREEMENT_AFTER_REVIEW", items: [{ productId: product.id, quantity: 1, options: { material: product.materialOptions[0], color: product.colorOptions[0], size: product.sizeOptions[0] } }] }) });
    return { status: response.status, body: await response.json() };
  }, { product: productRow, email });
  assert.equal(catalogOrder.status, 201, JSON.stringify(catalogOrder.body));
  const orderRow = (await db.query('SELECT id, "userId" FROM "Order" WHERE "orderNumber"=$1', [catalogOrder.body.order.orderNumber])).rows[0];
  assert.equal(orderRow.userId, fixtureUserId);
  fixtureOrderId = orderRow.id;
  await account.goto(`${base}/account/orders`, { waitUntil: "networkidle" });
  await account.getByText(`Заказ № ${catalogOrder.body.order.orderNumber}`).waitFor();
  await account.goto(`${base}/account/orders/${fixtureOrderId}`, { waitUntil: "networkidle" });
  await account.getByText(`Заказ № ${catalogOrder.body.order.orderNumber}`).waitFor();
  await account.goto(`${base}${productPath}`, { waitUntil: "networkidle" });
  const heart = account.getByRole("button", { name: "Добавить в избранное" });
  await heart.click();
  await account.getByRole("button", { name: "Удалить из избранного" }).waitFor();
  assert.equal(await account.getByRole("button", { name: "Удалить из избранного" }).getAttribute("aria-pressed"), "true");
  await account.screenshot({ path: "artifacts/ui-product-heart-active-1440.png", fullPage: true });
  await account.getByRole("button", { name: "Удалить из избранного" }).click();
  await account.getByRole("button", { name: "Добавить в избранное" }).waitFor();
  assert.equal(await account.getByRole("button", { name: "Добавить в избранное" }).getAttribute("aria-pressed"), "false");
  const claimFromPage = () => account.evaluate(async (token) => {
    const response = await fetch("/api/account/custom-requests/claim", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ token }) });
    return { status: response.status, body: await response.text() };
  }, guestOrder.claimToken);
  const claimResult = await claimFromPage();
  assert.equal(claimResult.status, 200, claimResult.body);
  assert.equal((await claimFromPage()).status, 404);
  const signedInOrder = await account.evaluate(async (fields) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.set(key, value);
    const response = await fetch("/api/custom-order", { method: "POST", body: form });
    return { status: response.status, body: await response.json() };
  }, { ...guestPayload, customerEmail: email });
  assert.equal(signedInOrder.status, 201, JSON.stringify(signedInOrder.body));
  assert.equal(signedInOrder.body.customOrder.claimToken, undefined);
  fixtureRequestIds.push(signedInOrder.body.customOrder.id);
  const row = await db.query('SELECT "userId", "guestClaimTokenHash", "infillPercent", "scalePercent" FROM "CustomModelRequest" WHERE id=$1', [fixtureRequestId]);
  assert.equal(row.rows[0].userId, fixtureUserId);
  assert.equal(row.rows[0].guestClaimTokenHash, null);
  assert.equal(row.rows[0].infillPercent, 50);
  assert.equal(row.rows[0].scalePercent, 150);
  const signedInRow = await db.query('SELECT "userId", "guestClaimTokenHash" FROM "CustomModelRequest" WHERE id=$1', [signedInOrder.body.customOrder.id]);
  assert.equal(signedInRow.rows[0].userId, fixtureUserId);
  assert.equal(signedInRow.rows[0].guestClaimTokenHash, null);
  await account.goto(`${base}/account/requests`, { waitUntil: "networkidle" });
  await account.getByText(`Заявка № ${fixtureRequestId.slice(0, 8)}`).waitFor();
  await account.screenshot({ path: "artifacts/ux-account-requests-1440.png", fullPage: true });
  await account.goto(`${base}/account/requests/${fixtureRequestId}`, { waitUntil: "networkidle" });
  await account.getByText("150%").waitFor();
  await account.setViewportSize({ width: 375, height: 812 });
  await account.goto(`${base}/account/requests`, { waitUntil: "networkidle" });
  assert.ok(await account.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await account.screenshot({ path: "artifacts/ux-account-requests-375.png", fullPage: true });
  assert.equal((await fetch(`${base}/account/requests/${fixtureRequestId}`, { redirect: "manual" })).status, 307);
  await accountContext.close();
  fixtureOtherUserId = randomUUID();
  const otherEmail = `ux-other-${randomUUID().slice(0, 8)}@example.test`;
  await db.query('INSERT INTO "User" (id,email,"passwordHash",role,"updatedAt") VALUES ($1,$2,$3,$4,now())', [fixtureOtherUserId, otherEmail, hash, "CUSTOMER"]);
  const otherContext = await browser.newContext();
  const otherPage = await otherContext.newPage();
  await otherPage.goto(`${base}/login`);
  await otherPage.locator('input[name="email"]').fill(otherEmail);
  await otherPage.locator('input[name="password"]').fill(password);
  await otherPage.locator('form:has(input[name="password"]) button[type="submit"]').click();
  await otherPage.waitForURL((url) => url.pathname === "/", { timeout: 20_000 });
  assert.equal((await otherContext.request.get(`${base}/account/requests/${fixtureRequestId}`)).status(), 404);
  assert.equal((await otherContext.request.get(`${base}/account/orders/${fixtureOrderId}`)).status(), 404);
  await otherContext.close();
  fixtureManagerUserId = randomUUID();
  const managerEmail = `ux-manager-${randomUUID().slice(0, 8)}@example.test`;
  await db.query('INSERT INTO "User" (id,email,"passwordHash",role,"updatedAt") VALUES ($1,$2,$3,$4,now())', [fixtureManagerUserId, managerEmail, hash, "MANAGER"]);
  const managerContext = await browser.newContext();
  const managerPage = await managerContext.newPage();
  await managerPage.goto(`${base}/login`);
  await managerPage.locator('input[name="email"]').fill(managerEmail);
  await managerPage.locator('input[name="password"]').fill(password);
  await managerPage.locator('form:has(input[name="password"]) button[type="submit"]').click();
  await managerPage.waitForURL((url) => url.pathname === "/", { timeout: 20_000 });
  await managerPage.waitForFunction(async (expected) => (await (await fetch("/api/auth/session")).json()).user?.email === expected, managerEmail);
  const managerSession = await managerPage.evaluate(async () => (await (await fetch("/api/auth/session")).json()).user?.role);
  assert.equal(managerSession, "MANAGER", "manager session must contain the current role");
  const statusResult = await managerPage.evaluate(async (id) => {
    const response = await fetch(`/api/admin/orders/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: "CONFIRMED" }) });
    return { status: response.status, body: await response.text() };
  }, fixtureOrderId);
  assert.equal(statusResult.status, 200, statusResult.body);
  await managerContext.close();
  const customerAgain = await browser.newContext();
  const customerPage = await customerAgain.newPage();
  await customerPage.goto(`${base}/login`);
  await customerPage.locator('input[name="email"]').fill(email);
  await customerPage.locator('input[name="password"]').fill(password);
  await customerPage.locator('form:has(input[name="password"]) button[type="submit"]').click();
  await customerPage.waitForURL((url) => url.pathname === "/", { timeout: 20_000 });
  await customerPage.waitForFunction(async (expected) => (await (await fetch("/api/auth/session")).json()).user?.email === expected, email);
  await customerPage.goto(`${base}/account/orders`, { waitUntil: "networkidle" });
  await customerPage.getByText("Подтверждён").waitFor();
  await customerAgain.close();
  console.log("guest and signed-in submission, anonymous denial, one-time claim, account list/detail and cross-account denial passed");
} finally {
  await browser?.close();
  server.kill();
  for (const id of fixtureRequestIds) await db.query('DELETE FROM "CustomModelRequest" WHERE id=$1', [id]);
  if (fixtureOrderId) await db.query('DELETE FROM "Order" WHERE id=$1', [fixtureOrderId]);
  if (fixtureManagerUserId) await db.query('DELETE FROM "User" WHERE id=$1', [fixtureManagerUserId]);
  if (fixtureUserId) await db.query('DELETE FROM "User" WHERE id=$1', [fixtureUserId]);
  if (fixtureOtherUserId) await db.query('DELETE FROM "User" WHERE id=$1', [fixtureOtherUserId]);
  await db.end().catch(() => undefined);
}
