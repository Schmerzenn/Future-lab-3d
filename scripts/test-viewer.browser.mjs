import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import { createServer } from "node:net";
import { chromium } from "playwright-core";

const executablePath = [
  process.env.CHROME_PATH,
  "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium"
].find((path) => path && existsSync(path));
if (!executablePath) throw new Error("Chrome не найден. Укажите путь через CHROME_PATH.");

const port = await new Promise((resolve, reject) => {
  const socket = createServer();
  socket.once("error", reject);
  socket.listen(0, "127.0.0.1", () => {
    const address = socket.address();
    if (!address || typeof address === "string") return reject(new Error("Не удалось получить порт"));
    socket.close(() => resolve(address.port));
  });
});
const origin = `http://127.0.0.1:${port}/custom-order`;
const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port), "-H", "127.0.0.1"], {
  cwd: process.cwd(),
  env: process.env,
  stdio: "pipe"
});
let serverOutput = "";
for (const stream of [server.stdout, server.stderr]) {
  stream.on("data", (chunk) => { serverOutput += chunk.toString(); });
}

let browser;

function stlBuffer() {
  const bytes = Buffer.alloc(134);
  bytes.writeUInt32LE(1, 80);
  [0, 0, 1, 0, 0, 0, 2, 0, 0, 0, 3, 0].forEach((value, i) => bytes.writeFloatLE(value, 84 + i * 4));
  return bytes;
}

const objBuffer = Buffer.from("v 0 0 0\nv 2 0 0\nv 0 3 0\nf 1 2 3\n");
async function imageDifference(page, first, second) {
  return page.evaluate(async ([a, b]) => {
    const decode = (base64) => new Promise((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = `data:image/png;base64,${base64}`;
    });
    const [left, right] = await Promise.all([decode(a), decode(b)]);
    if (left.width !== right.width || left.height !== right.height) throw new Error("Screenshot dimensions differ");
    const canvas = document.createElement("canvas");
    canvas.width = left.width;
    canvas.height = left.height;
    const context = canvas.getContext("2d");
    context.drawImage(left, 0, 0);
    const leftPixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    context.clearRect(0, 0, canvas.width, canvas.height);
    context.drawImage(right, 0, 0);
    const rightPixels = context.getImageData(0, 0, canvas.width, canvas.height).data;
    let difference = 0;
    for (let i = 0; i < leftPixels.length; i += 4) {
      difference += Math.abs(leftPixels[i] - rightPixels[i]);
      difference += Math.abs(leftPixels[i + 1] - rightPixels[i + 1]);
      difference += Math.abs(leftPixels[i + 2] - rightPixels[i + 2]);
    }
    return difference;
  }, [first.toString("base64"), second.toString("base64")]);
}
try {
  const deadline = Date.now() + 30_000;
  while (true) {
    if (server.exitCode !== null) throw new Error(`Next.js exited early:\n${serverOutput}`);
    try {
      const response = await fetch(origin);
      if (response.ok) break;
    } catch { /* Server is still starting. */ }
    if (Date.now() > deadline) throw new Error(`Next.js did not start:\n${serverOutput}`);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  const unauthorizedDownload = await fetch(new URL("/api/admin/custom-orders/test-request/model", origin));
  assert.equal(unauthorizedDownload.status, 403, "private model download must require an admin session");
  const unsignedDownload = await fetch(new URL("/api/custom-order-files/test-request", origin));
  assert.equal(unsignedDownload.status, 403, "CRM download must require a signed link");
  browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--no-sandbox"]
  });
  mkdirSync("artifacts", { recursive: true });
  const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const pageErrors = [];
  page.on("pageerror", (error) => pageErrors.push(error.stack ?? error.message));
  await page.goto(origin, { waitUntil: "domcontentloaded" });
  await page.waitForFunction(() => {
    const input = document.getElementById("modelFile");
    return Boolean(input && Object.keys(input).some((key) => key.startsWith("__reactProps$")));
  });
  assert.equal(await page.getByRole("button", { name: /Сетка:/ }).count(), 0, "grid toggle is hidden without a model");
  await page.locator("#modelFile").setInputFiles({ name: "triangle.stl", mimeType: "model/stl", buffer: stlBuffer() });
  await page.getByText("Файл: triangle.stl (134 Б)").waitFor();
  try {
    await page.locator("canvas").waitFor({ timeout: 30_000 });
  } catch (error) {
    console.log("Current URL:", page.url());
    console.log("Body text:", (await page.locator("body").innerText()).slice(0, 2500));
    console.log("Page errors:", pageErrors);
    throw error;
  }
  assert.match(await page.locator("[aria-label='Предпросмотр 3D-модели']").innerText(), /по умолчанию предполагаются миллиметры/);
  const gridToggle = page.getByRole("button", { name: "Сетка: вкл" });
  await gridToggle.waitFor();
  assert.match(await page.getByLabel("Шаг сетки").innerText(), /мм.*X, Y, Z/);
  await page.evaluate(() => { window.__gridCanvas = document.querySelector("canvas"); });
  await page.waitForTimeout(200);
  const gridOn = await page.locator("canvas").screenshot();
  await gridToggle.click();
  assert.equal(await page.getByRole("button", { name: "Сетка: выкл" }).getAttribute("aria-pressed"), "false");
  assert.equal(await page.getByLabel("Шаг сетки").count(), 0, "grid marks and step are hidden together");
  await page.waitForTimeout(200);
  assert.notDeepEqual(await page.locator("canvas").screenshot(), gridOn, "grid toggle changes the preview");
  assert.equal(await page.evaluate(() => document.querySelector("canvas") === window.__gridCanvas), true, "grid toggle keeps the camera canvas");
  await page.getByRole("button", { name: "Сетка: выкл" }).click();
  assert.equal(await page.getByRole("button", { name: "Сетка: вкл" }).getAttribute("aria-pressed"), "true");
  await page.evaluate(() => window.scrollTo(0, 0));
  await page.waitForTimeout(100);
  await page.screenshot({ path: "artifacts/ui-custom-order-grid-1280.png", fullPage: true });
  await page.locator("canvas").scrollIntoViewIfNeeded();
  await page.screenshot({ path: "artifacts/ui-custom-order-grid-detail-1280.png" });
  await page.getByRole("button", { name: "Сетка: вкл" }).click();
  const pricing = page.getByLabel("Предварительная стоимость");
  const totalRub = async () => Number((await pricing.locator("dd").last().innerText()).replace(/\D/g, ""));
  assert.match(await pricing.locator("dd").last().innerText(), /—/);
  await page.locator('label:has(input[name="preview-material"][value="PLA"])').click();
  await page.getByRole("button", { name: "Белый", exact: true }).click();
  await page.waitForFunction(() => {
    const rows = document.querySelectorAll("[aria-label='Предварительная стоимость'] dd");
    return rows.length === 4 && !rows[3].textContent?.includes("—");
  });
  const initialTotal = await totalRub();
  assert.ok(initialTotal > 0);
  assert.equal(await page.getByLabel("Размер X").innerText(), "2 мм");
  assert.equal(await page.getByLabel("Размер Y").innerText(), "3 мм");
  await page.locator("#modelUnit").click();
  await page.getByRole("option", { name: "Сантиметры" }).click();
  assert.equal(await page.getByLabel("Размер X").innerText(), "20 мм");
  assert.ok(await totalRub() > initialTotal, "centimeters must change the price through physical dimensions");
  await page.locator("#modelUnit").click();
  await page.getByRole("option", { name: "Дюймы" }).click();
  assert.equal(await page.getByLabel("Размер X").innerText(), "50,8 мм");
  await page.locator("#modelUnit").click();
  await page.getByRole("option", { name: "Миллиметры" }).click();
  assert.equal(await totalRub(), initialTotal);
  const canvas = page.locator("canvas");
  const before = await canvas.screenshot();
  const box = await canvas.boundingBox();
  assert.ok(box);
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy);
  await page.mouse.down();
  await page.mouse.move(cx + 100, cy + 50, { steps: 12 });
  await page.mouse.up();
  await page.waitForTimeout(800);
  const rotated = await canvas.screenshot();
  assert.notDeepEqual(rotated, before, "mouse drag should change the rendered view");
  assert.equal(await totalRub(), initialTotal, "rotating the model must not change settings or price");
  await page.setViewportSize({ width: 900, height: 900 });
  await page.waitForTimeout(200);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.waitForTimeout(400);
  const afterResize = await canvas.screenshot();
  const distanceToRotated = await imageDifference(page, afterResize, rotated);
  const distanceToInitial = await imageDifference(page, afterResize, before);
  assert.ok(distanceToRotated < distanceToInitial / 2, `resize should preserve camera orientation (${distanceToRotated} vs ${distanceToInitial})`);
  await page.mouse.wheel(0, 400);
  await page.waitForTimeout(500);
  const zoomed = await canvas.screenshot();
  assert.notDeepEqual(zoomed, rotated, "wheel should change the rendered view");
  await page.getByRole("button", { name: "Сбросить камеру" }).click();
  await page.waitForTimeout(300);
  const reset = await canvas.screenshot();
  assert.notDeepEqual(reset, zoomed, "reset should restore the view");
  await page.getByRole("button", { name: "Красный", exact: true }).click();
  await page.waitForTimeout(300);
  const recolored = await canvas.screenshot();
  assert.notDeepEqual(recolored, reset, "selected print color should change the rendered model");
  assert.equal(await totalRub(), initialTotal, "color should not change the demonstration price");
  assert.equal(await page.locator('input[role="combobox"]').nth(1).inputValue(), "Красный");

  const scale = page.locator("#print-scale");
  await scale.focus();
  await scale.press("End");
  await page.waitForFunction(() => document.querySelector('[aria-label="Размер X"]')?.textContent?.trim() === "4 мм");
  await page.getByRole("button", { name: "Сетка: выкл" }).click();
  assert.match(await page.getByLabel("Шаг сетки").innerText(), /Шаг сетки:/);
  assert.equal(await page.getByLabel("Размер Y").innerText(), "6 мм");
  const doubleScaleTotal = await totalRub();
  assert.ok(doubleScaleTotal > initialTotal);
  assert.notDeepEqual(await canvas.screenshot(), recolored, "scale should change visible model size");
  await scale.press("Home");
  await page.waitForFunction(() => document.querySelector('[aria-label="Размер X"]')?.textContent?.trim() === "1 мм");
  assert.ok(await totalRub() < doubleScaleTotal);
  const oneItemTotal = await totalRub();
  await page.getByRole("button", { name: "Увеличить количество" }).click();
  const quantityInput = page.locator('input[name="quantity"]');
  assert.equal(await quantityInput.inputValue(), "2");
  for (const invalid of ["-1", "1.5", "100"]) {
    await quantityInput.fill(invalid);
    assert.equal(await quantityInput.inputValue(), "2", `quantity must reject ${invalid}`);
  }
  assert.ok(await totalRub() > oneItemTotal);
  const twoItemsTotal = await totalRub();
  await page.locator('label:has(input[name="preview-infill"][value="100"])').click();
  assert.ok(await totalRub() > twoItemsTotal);
  const plaTotal = await totalRub();
  await page.locator('label:has(input[name="preview-material"][value="PETG"])').click();
  assert.ok(await totalRub() > plaTotal);
  assert.equal(await page.locator('input[role="combobox"]').first().inputValue(), "PETG");

  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: "Заменить файл" }).click();
  await (await chooser).setFiles({ name: "triangle.obj", mimeType: "text/plain", buffer: objBuffer });
  await page.getByText(/Файл: triangle\.obj \(.* Б\)/).waitFor();
  await page.locator("canvas").waitFor();
  await page.getByRole("button", { name: "Удалить модель" }).click();
  await page.locator("canvas").waitFor({ state: "detached" });
  assert.match(await pricing.locator("dd").last().innerText(), /—/);

  await page.locator("#modelFile").setInputFiles({ name: "broken.obj", mimeType: "text/plain", buffer: Buffer.from("garbage") });
  await page.getByText("OBJ не содержит распознаваемой геометрии.").waitFor();
  await page.locator("#modelFile").setInputFiles({ name: "broken.stl", mimeType: "model/stl", buffer: Buffer.from("garbage") });
  await page.locator("[aria-label='Предпросмотр 3D-модели'] .text-red-600").waitFor();
  await page.locator("canvas").waitFor({ state: "detached" });
  await page.locator("#modelFile").setInputFiles({ name: "empty.obj", mimeType: "text/plain", buffer: Buffer.alloc(0) });
  await page.getByText(/Файл пустой/).waitFor();
  await page.locator("#modelFile").setInputFiles({ name: "huge.stl", mimeType: "model/stl", buffer: Buffer.alloc(25 * 1024 * 1024 + 1) });
  await page.getByText(/не больше 25 МБ/).first().waitFor();
  await page.locator("#modelFile").setInputFiles({ name: "picture.png", mimeType: "image/png", buffer: Buffer.from("fake") });
  await page.getByText(/Поддерживаются STL, OBJ и 3MF/).waitFor();
  const complexObj = Buffer.from("v 0 0 0\nv 2 0 0\nv 0 3 0\n" + "f 1 2 3\n".repeat(750_001));
  await page.locator("#modelFile").setInputFiles({ name: "complex.obj", mimeType: "text/plain", buffer: complexObj });
  await page.getByText(/Модель слишком сложная для предпросмотра/).waitFor({ timeout: 30_000 });
  assert.equal(await page.locator("canvas").count(), 0);
  await page.locator("#modelFile").setInputFiles({ name: "triangle.3mf", mimeType: "application/octet-stream", buffer: Buffer.from("3MF") });
  await page.getByText(/3MF можно отправить на расчёт/).waitFor();
  await page.getByText("Файл: triangle.3mf (3 Б)").waitFor();
  assert.equal(await page.locator("canvas").count(), 0);
  assert.match(await pricing.locator("dd").last().innerText(), /—/);

  let submitted3mf = false;
  let submittedPrice = false;
  let successfulSubmitCount = 0;
  await page.route("**/api/custom-order", async (route) => route.fulfill({
    status: 500,
    contentType: "application/json",
    body: JSON.stringify({ error: { message: "Сервис временно недоступен" } })
  }));
  await page.locator('input[name="customerName"]').fill("Иван Иванов");
  await page.locator('input[name="customerPhone"]').fill("+7 900 123-45-67");
  await page.locator('input[name="customerEmail"]').fill("viewer@example.test");
  await page.getByRole("button", { name: "Отправить заявку" }).click();
  await page.getByText("Сервис временно недоступен").waitFor();
  assert.equal(await page.getByRole("dialog").count(), 0, "failed order must not show confirmation");
  assert.equal(await page.locator('input[name="customerName"]').inputValue(), "Иван Иванов");
  assert.equal(await page.getByText("Файл: triangle.3mf (3 Б)").count(), 1);
  await page.unroute("**/api/custom-order");
  await page.route("**/api/custom-order", async (route) => {
    successfulSubmitCount += 1;
    const body = route.request().postDataBuffer();
    submitted3mf = Boolean(body?.includes(Buffer.from('filename="triangle.3mf"')));
    submittedPrice = Boolean(body?.includes(Buffer.from('name="totalRub"')) || body?.includes(Buffer.from('name="unitRub"')));
    await new Promise((resolve) => setTimeout(resolve, 300));
    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ customOrder: { id: "test-request-1234", status: "NEW" } })
    });
  });
  await page.getByRole("button", { name: "Отправить заявку" }).click();
  assert.equal(await page.getByRole("button", { name: "Отправка..." }).isDisabled(), true);
  const successDialog = page.getByRole("dialog", { name: "Заявка отправлена!" });
  await successDialog.waitFor();
  assert.match(await successDialog.innerText(), /Мы получили вашу модель и параметры печати/);
  assert.match(await successDialog.innerText(), /test-req/);
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("aria-label")), "Закрыть окно");
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement?.getAttribute("aria-label")), "Закрыть окно", "focus stays inside the dialog");
  assert.equal(successfulSubmitCount, 1, "only one order request is sent");
  await page.screenshot({ path: "artifacts/ui-custom-order-success-1280.png" });
  assert.ok(submitted3mf, "existing order form should include selected 3MF");
  assert.equal(submittedPrice, false, "client estimate must not be submitted as an order price");
  await page.unroute("**/api/custom-order");
  await page.keyboard.press("Escape");
  await successDialog.waitFor({ state: "detached" });

  const drop = page.locator("[aria-label='Предпросмотр 3D-модели'] > div").first();
  await drop.dispatchEvent("drop", {
    dataTransfer: await page.evaluateHandle(() => {
      const transfer = new DataTransfer();
      transfer.items.add(new File(["v 0 0 0\nv 2 0 0\nv 0 3 0\nf 1 2 3\n"], "drop.obj", { type: "text/plain" }));
      return transfer;
    })
  });
  await page.getByText(/Файл: drop\.obj \(.* Б\)/).waitFor();
  await page.locator("canvas").waitFor();
  assert.deepEqual(pageErrors, []);

  const mobileContext = await browser.newContext({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true
  });
  const mobile = await mobileContext.newPage();
  await mobile.goto(origin, { waitUntil: "domcontentloaded" });
  await mobile.waitForFunction(() => {
    const input = document.getElementById("modelFile");
    return Boolean(input && Object.keys(input).some((key) => key.startsWith("__reactProps$")));
  });
  await mobile.locator("#modelFile").setInputFiles({ name: "mobile.obj", mimeType: "text/plain", buffer: objBuffer });
  const mobileCanvas = mobile.locator("canvas");
  await mobileCanvas.waitFor();
  await mobile.evaluate(() => window.scrollTo(0, 0));
  await mobile.waitForTimeout(100);
  await mobile.screenshot({ path: "artifacts/ui-custom-order-grid-390.png", fullPage: true });
  await mobileCanvas.scrollIntoViewIfNeeded();
  await mobile.screenshot({ path: "artifacts/ui-custom-order-grid-detail-390.png" });
  const mobileBox = await mobileCanvas.boundingBox();
  assert.ok(mobileBox && mobileBox.width <= 390);
  const mx = Math.round(mobileBox.x + mobileBox.width / 2);
  const my = Math.round(mobileBox.y + mobileBox.height / 2);
  const mobileBefore = await mobileCanvas.screenshot();
  const cdp = await mobileContext.newCDPSession(mobile);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: mx, y: my, id: 1 }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: mx + 70, y: my + 35, id: 1 }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await mobile.waitForTimeout(500);
  const mobileRotated = await mobileCanvas.screenshot();
  assert.notDeepEqual(mobileRotated, mobileBefore, "touch drag should rotate the rendered model");
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x: mx - 30, y: my, id: 1 }, { x: mx + 30, y: my, id: 2 }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x: mx - 65, y: my, id: 1 }, { x: mx + 65, y: my, id: 2 }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  await mobile.waitForTimeout(500);
  assert.notDeepEqual(await mobileCanvas.screenshot(), mobileRotated, "pinch should change zoom");
  await mobileContext.close();
  const noWebGL = await browser.newContext();
  await noWebGL.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      if (type === "webgl" || type === "webgl2" || type === "experimental-webgl") return null;
      return getContext.call(this, type, ...args);
    };
  });
  const noWebGLPage = await noWebGL.newPage();
  await noWebGLPage.goto(origin, { waitUntil: "domcontentloaded" });
  await noWebGLPage.locator("#modelFile").setInputFiles({ name: "triangle.stl", mimeType: "model/stl", buffer: stlBuffer() });
  await noWebGLPage.getByText(/Не удалось запустить 3D-графику/).waitFor();
  assert.equal(await noWebGLPage.locator("canvas").count(), 0);
  await noWebGL.close();

  const orderPage = await browser.newPage();
  await orderPage.goto(origin, { waitUntil: "domcontentloaded" });
  await orderPage.locator("#modelFile").setInputFiles({ name: "order.stl", mimeType: "model/stl", buffer: stlBuffer() });
  await orderPage.locator("canvas").waitFor();
  await orderPage.locator('label:has(input[name="preview-material"][value="PLA"])').click();
  await orderPage.getByRole("button", { name: "Белый", exact: true }).click();
  await orderPage.locator('label:has(input[name="preview-infill"][value="50"])').click();
  const orderScale = orderPage.locator("#print-scale");
  await orderScale.focus();
  await orderScale.press("End");
  for (let index = 0; index < 3; index += 1) await orderScale.press("PageDown");
  for (let index = 0; index < 5; index += 1) await orderScale.press("ArrowLeft");
  assert.equal(await orderScale.inputValue(), "150");
  await orderPage.getByRole("button", { name: "Увеличить количество" }).click();
  await orderPage.waitForFunction(() => {
    const rows = document.querySelectorAll("[aria-label='Предварительная стоимость'] dd");
    return rows.length === 4 && !rows[3].textContent?.includes("—");
  });
  let submittedSettings = false;
  await orderPage.route("**/api/custom-order", async (route) => {
    const body = route.request().postDataBuffer()?.toString("latin1") ?? "";
    submittedSettings = [
      'name="infillPercent"\r\n\r\n50',
      'name="scalePercent"\r\n\r\n150',
      'name="quantity"\r\n\r\n2',
      'name="preliminaryEstimateRub"',
      'filename="order.stl"'
    ].every((part) => body.includes(part));
    await route.fulfill({ status: 201, contentType: "application/json", body: JSON.stringify({ customOrder: { id: "stage-d-request", status: "NEW" } }) });
  });
  await orderPage.locator('input[name="customerName"]').fill("Иван Иванов");
  await orderPage.locator('input[name="customerPhone"]').fill("+7 900 123-45-67");
  await orderPage.locator('input[name="customerEmail"]').fill("stage-d@example.test");
  await orderPage.getByRole("button", { name: "Отправить заявку" }).click();
  await orderPage.getByRole("dialog", { name: "Заявка отправлена!" }).waitFor();
  assert.match(await orderPage.getByRole("dialog").innerText(), /stage-d-/);
  assert.ok(submittedSettings, "browser form should submit selected Stage D settings and advisory estimate");
  await orderPage.close();
  console.log("Browser checks passed: STL/OBJ, pricing controls, scaled dimensions, form settings submission (mock API), camera, touch, drag and drop, file validation, no WebGL, 3MF submission (mock API).");
} finally {
  await browser?.close();
  server.kill();
}
