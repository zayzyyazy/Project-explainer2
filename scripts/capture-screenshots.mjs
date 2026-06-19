#!/usr/bin/env node
/**
 * Capture README screenshots. Requires dev server on :3456.
 * Usage: node scripts/capture-screenshots.mjs
 */
import { chromium } from "playwright";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(__dirname, "..", "docs", "screenshots");
const BASE = "http://localhost:3456";

fs.mkdirSync(OUT, { recursive: true });

async function shot(page, name, opts = {}) {
  const file = path.join(OUT, name);
  await page.screenshot({ path: file, type: "png", ...opts });
  console.log("  ✓", name);
}

async function main() {
  const browser = await chromium.launch({ channel: "chrome" });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

  console.log("Capturing screenshots…");

  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  await shot(page, "01-welcome.png", { fullPage: false });

  await page.getByRole("button", { name: /open the desk/i }).click();
  await page.waitForTimeout(600);
  await shot(page, "02-workspace.png", { fullPage: false });

  // Settings panel (from welcome)
  await page.goto(BASE, { waitUntil: "networkidle" });
  await page.getByRole("button", { name: /ai settings/i }).click();
  await page.waitForTimeout(400);
  await shot(page, "03-settings.png", { fullPage: false });
  await page.locator(".card").filter({ hasText: "AI settings" }).locator("..").click({ position: { x: 10, y: 10 } }).catch(() => {});
  await page.keyboard.press("Escape");
  await page.waitForTimeout(300);

  await page.getByRole("button", { name: /open the desk/i }).click();
  await page.waitForTimeout(600);

  // Analyzing state (quick capture after starting sample)
  try {
    await page.getByText("Webhook Worker").first().click({ force: true });
    await page.waitForTimeout(1200);
    await shot(page, "04-analyzing.png", { fullPage: false });
  } catch (e) {
    console.warn("  Analyzing screenshot skipped:", e.message);
  }

  // Report + Expand via demo fixture (stable for README)
  try {
    console.log("  Loading demo report fixture…");
    const fixture = JSON.parse(
      fs.readFileSync(path.join(__dirname, "..", "docs", "fixtures", "demo-report.json"), "utf8"),
    );
    await page.goto(BASE, { waitUntil: "networkidle" });
    await page.evaluate((entry) => {
      localStorage.setItem("pe-saved-projects", JSON.stringify([entry]));
    }, fixture);
    await page.reload({ waitUntil: "networkidle" });
    await page.getByRole("button", { name: /open the desk/i }).click();
    await page.waitForTimeout(600);
    await page.locator(".card-interactive").filter({ hasText: "Webhook Worker" }).last().click();
    await page.waitForSelector("text=What it is", { timeout: 15_000 });
    await page.waitForTimeout(1000);
    await shot(page, "05-report.png", { fullPage: true });

    const expandBtn = page.getByRole("button", { name: /^expand$/i }).nth(2);
    if (await expandBtn.isVisible()) {
      await expandBtn.click();
      await page.waitForTimeout(800);
      await shot(page, "06-expand.png", { fullPage: true });
    }
  } catch (e) {
    console.warn("  Report capture skipped:", e.message);
  }

  await browser.close();
  console.log("\nDone → docs/screenshots/");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
