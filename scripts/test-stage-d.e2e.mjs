import assert from "node:assert/strict";
import { createHmac, randomBytes, randomUUID, scryptSync } from "node:crypto";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { unlink } from "node:fs/promises";
import { createServer } from "node:net";
import path from "node:path";
import nextEnv from "@next/env";
import pg from "pg";
import { chromium } from "playwright-core";

nextEnv.loadEnvConfig(process.cwd());
const chrome = [process.env.CHROME_PATH, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "/usr/bin/google-chrome"].find((path) => path && existsSync(path));
if (!chrome) throw new Error("Chrome is required for Stage D E2E");
if (!process.env.DATABASE_URL || !process.env.NEXTAUTH_SECRET) throw new Error("Local DATABASE_URL and NEXTAUTH_SECRET are required");
const secret = randomBytes(48).toString("hex");
const password = randomBytes(24).toString("hex");
const suffix = randomUUID().slice(0, 8);
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
const accounts = {};
for (const role of ["CUSTOMER", "MANAGER", "ADMIN"]) {
  const email = `stage-d1-${role.toLowerCase()}-${suffix}@example.test`;
  const salt = randomBytes(16).toString("hex");
  const passwordHash = `scrypt:${salt}:${scryptSync(password, salt, 64).toString("hex")}`;
  const result = await db.query('INSERT INTO "User" (id,email,"passwordHash",role,"updatedAt") VALUES ($1,$2,$3,$4,now()) RETURNING id', [randomUUID(), email, passwordHash, role]);
  accounts[role] = { email, id: result.rows[0].id };
}
const port = await new Promise((resolve, reject) => {
  const socket = createServer();
  socket.once("error", reject);
  socket.listen(0, "127.0.0.1", () => {
    const address = socket.address();
    if (!address || typeof address === "string") return reject(new Error("No port"));
    socket.close(() => resolve(address.port));
  });
});
const base = `http://127.0.0.1:${port}`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], {
  cwd: process.cwd(),
  env: { ...process.env, NEXTAUTH_URL: base, MODEL_DOWNLOAD_SECRET: secret, PRINTMARGIN_INTEGRATION_MODE: "off" },
  stdio: "pipe"
});
let output = "";
for (const stream of [server.stdout, server.stderr]) stream.on("data", (chunk) => { output += chunk.toString(); });
let browser;
let createdRequestId;
let createdStorageKey;
function stlBuffer() {
  const bytes = Buffer.alloc(134);
  bytes.writeUInt32LE(1, 80);
  [0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 3, 0].forEach((value, i) => bytes.writeFloatLE(value, 84 + i * 4));
  return bytes;
}
async function login(role) {
  const context = await browser.newContext();
  const page = await context.newPage();
  await page.goto(`${base}/login`);
  await page.locator('input[name="email"]').fill(accounts[role].email);
  await page.locator('input[name="password"]').fill(password);
  await page.locator('form:has(input[name="password"]) button[type="submit"]').click();
  await page.waitForFunction(async (email) => {
    const response = await fetch("/api/auth/session");
    const session = await response.json();
    return session.user?.email === email;
  }, accounts[role].email);
  return context;
}
try {
  const deadline = Date.now() + 40_000;
  while (true) {
    if (server.exitCode !== null) throw new Error(`Next.js exited early: ${output.slice(-1000)}`);
    try { if ((await fetch(`${base}/custom-order`)).ok) break; } catch { /* starting */ }
    if (Date.now() > deadline) throw new Error(`Next.js did not start: ${output.slice(-1000)}`);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--no-sandbox"] });
  const page = await browser.newPage();
  await page.goto(`${base}/custom-order`);
  const model = stlBuffer();
  await page.locator("#modelFile").setInputFiles({ name: "stage-d1.stl", mimeType: "model/stl", buffer: model });
  await page.locator("canvas").waitFor();
  await page.locator('label:has(input[name="preview-material"][value="PLA"])').click();
  await page.getByRole("button", { name: "Белый", exact: true }).click();
  await page.locator('label:has(input[name="preview-infill"][value="50"])').click();
  const scale = page.locator("#print-scale");
  await scale.focus();
  await scale.press("End");
  for (let index = 0; index < 3; index += 1) await scale.press("PageDown");
  for (let index = 0; index < 5; index += 1) await scale.press("ArrowLeft");
  assert.equal(await scale.inputValue(), "150");
  await page.getByLabel("Единицы исходной модели").selectOption("cm");
  assert.match(await page.getByLabel("Размер X").innerText(), /30 мм/);
  const clientEstimate = Number((await page.getByLabel("Предварительная стоимость").locator("dd").last().innerText()).replace(/\D/g, ""));
  assert.ok(clientEstimate > 0);
  await page.locator('input[name="customerName"]').fill("Stage D Test");
  await page.locator('input[name="customerPhone"]').fill("+7 900 123-45-67");
  await page.locator('input[name="customerEmail"]').fill(`stage-d1-order-${suffix}@example.test`);
  const responsePromise = page.waitForResponse((response) => response.url().endsWith("/api/custom-order") && response.request().method() === "POST");
  await page.locator('button[type="submit"]').last().click();
  const response = await responsePromise;
  assert.equal(response.status(), 201, await response.text());
  const { customOrder } = await response.json();
  const id = customOrder.id;
  createdRequestId = id;
  const row = await db.query('SELECT material,"infillPercent","scalePercent","modelUnit","fileStorageKey","preliminaryEstimateRub","preliminaryEstimateStatus","crmSyncStatus" FROM "CustomModelRequest" WHERE id=$1', [id]);
  assert.equal(row.rowCount, 1);
  assert.equal(row.rows[0].material, "PLA");
  assert.equal(row.rows[0].infillPercent, 50);
  assert.equal(row.rows[0].scalePercent, 150);
  assert.equal(row.rows[0].modelUnit, "cm");
  assert.match(row.rows[0].fileStorageKey, /\.stl$/);
  createdStorageKey = row.rows[0].fileStorageKey;
  assert.equal(row.rows[0].preliminaryEstimateStatus, "UNCONFIRMED");
  assert.ok(Number(row.rows[0].preliminaryEstimateRub) > 0);
  assert.equal(Number(row.rows[0].preliminaryEstimateRub), clientEstimate);
  const adminPath = `/api/admin/custom-orders/${id}/model`;
  assert.equal((await fetch(`${base}${adminPath}`)).status, 403);
  const signedPath = `/api/custom-order-files/${id}`;
  assert.equal((await fetch(`${base}${signedPath}`)).status, 403);
  const now = Math.floor(Date.now() / 1000);
  const signature = (expires) => createHmac("sha256", secret).update(`${id}:${expires}`).digest("hex");
  assert.equal((await fetch(`${base}${signedPath}?expires=${now + 3600}&signature=${"0".repeat(64)}`)).status, 403);
  assert.equal((await fetch(`${base}${signedPath}?expires=${now - 1}&signature=${signature(now - 1)}`)).status, 403);
  const signedResponse = await fetch(`${base}${signedPath}?expires=${now + 3600}&signature=${signature(now + 3600)}`);
  assert.equal(signedResponse.status, 200);
  assert.deepEqual(Buffer.from(await signedResponse.arrayBuffer()), model);
  const customer = await login("CUSTOMER");
  assert.equal((await customer.request.get(`${base}${adminPath}`)).status(), 403);
  await customer.close();
  for (const role of ["MANAGER", "ADMIN"]) {
    const context = await login(role);
    const detail = await context.request.get(`${base}/admin/custom-orders/${id}`);
    assert.equal(detail.status(), 200);
    const download = await context.request.get(`${base}${adminPath}`);
    assert.equal(download.status(), 200);
    assert.deepEqual(Buffer.from(await download.body()), model);
    await context.close();
  }
  console.log("Stage D E2E passed: real STL form, PLA/50%/150%, database, signed URL denials and download, anonymous/customer denial, manager/admin detail and download.");
} finally {
  await browser?.close();
  server.kill();
  if (createdRequestId) await db.query('DELETE FROM "CustomModelRequest" WHERE id=$1 AND "customerEmail"=$2', [createdRequestId, `stage-d1-order-${suffix}@example.test`]);
  for (const account of Object.values(accounts)) await db.query('DELETE FROM "User" WHERE id=$1 AND email=$2', [account.id, account.email]);
  if (createdStorageKey && /^[0-9a-f-]{36}\.stl$/.test(createdStorageKey)) {
    const directory = path.resolve(process.env.MODEL_STORAGE_DIR || path.join(process.cwd(), "private-uploads", "custom-models"));
    await unlink(path.join(directory, createdStorageKey));
  }
  await db.end();
}
