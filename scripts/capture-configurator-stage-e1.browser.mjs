import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { createServer } from "node:net";
import { chromium } from "playwright-core";

const chrome = [process.env.CHROME_PATH, "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe", "/usr/bin/google-chrome"].find((candidate) => candidate && existsSync(candidate));
if (!chrome) throw new Error("Chrome is required to capture the configurator");

function demoObj() {
  const segments = 24;
  const rings = 10;
  const lines = ["# Synthetic vase used only for a local screenshot"];
  for (let ring = 0; ring < rings; ring += 1) {
    const t = ring / (rings - 1);
    const radius = 15 + 7 * Math.sin(Math.PI * t) + 3 * Math.cos(4 * Math.PI * t);
    for (let segment = 0; segment < segments; segment += 1) {
      const angle = segment * 2 * Math.PI / segments + t * 0.2;
      lines.push(`v ${(Math.cos(angle) * radius).toFixed(4)} ${(t * 65).toFixed(4)} ${(Math.sin(angle) * radius).toFixed(4)}`);
    }
  }
  for (let ring = 0; ring < rings - 1; ring += 1) {
    for (let segment = 0; segment < segments; segment += 1) {
      const next = (segment + 1) % segments;
      const a = ring * segments + segment + 1;
      const b = ring * segments + next + 1;
      const c = (ring + 1) * segments + segment + 1;
      const d = (ring + 1) * segments + next + 1;
      lines.push(`f ${a} ${b} ${c}`, `f ${b} ${d} ${c}`);
    }
  }
  return Buffer.from(lines.join("\n"));
}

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
try {
  const deadline = Date.now() + 40_000;
  while (true) {
    if (server.exitCode !== null) throw new Error(`Next exited: ${serverOutput.slice(-1000)}`);
    try { if ((await fetch(`${base}/custom-order`)).ok) break; } catch { /* starting */ }
    if (Date.now() > deadline) throw new Error(`Next did not start: ${serverOutput.slice(-1000)}`);
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  browser = await chromium.launch({ executablePath: chrome, headless: true, args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--no-sandbox"] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
  await page.goto(`${base}/custom-order`, { waitUntil: "networkidle" });
  await page.locator("#modelFile").setInputFiles({ name: "studio-vase.obj", mimeType: "text/plain", buffer: demoObj() });
  await page.locator('section[aria-label="Предпросмотр 3D-модели"] canvas').waitFor();
  await page.locator('label:has(input[name="preview-material"][value="PLA"])').click();
  await page.getByRole("button", { name: "Красный", exact: true }).click();
  await page.locator('label:has(input[name="preview-infill"][value="50"])').click();
  await page.locator('section[aria-label="Предпросмотр 3D-модели"] canvas').hover();
  await page.mouse.wheel(0, -1800);
  await page.waitForTimeout(500);
  await page.locator('section[aria-label="Предпросмотр 3D-модели"] > div.grid').screenshot({ path: "public/images/studio/configurator-preview.png" });
  console.log("Saved a screenshot of the real configurator to public/images/studio/configurator-preview.png");
} finally {
  await browser?.close();
  server.kill();
}
