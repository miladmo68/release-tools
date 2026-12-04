import { chromium } from "playwright";
import { readFile, mkdir } from "node:fs/promises";
import { join, extname } from "node:path";
import assert from "node:assert/strict";

const base = "/axis-form-training";
const origin = "https://axis-form.test";
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".woff": "font/woff", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json" };
const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });

async function check(width, height, name) {
  const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true, reducedMotion: "reduce" });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await page.route(`${origin}/**`, async route => {
    let path = decodeURIComponent(new URL(route.request().url()).pathname);
    if (!path.startsWith(base + "/")) return route.fulfill({ status: 404 });
    path = path.slice(base.length);
    if (path === "/") path = "/index.html";
    if (path.endsWith("/")) path += "index.html";
    if (path.includes("..")) return route.fulfill({ status: 400 });
    try { await route.fulfill({ status: 200, contentType: mime[extname(path)] ?? "application/octet-stream", body: await readFile(join(process.cwd(), "out", path)) }); }
    catch { await route.fulfill({ status: 404, body: `Missing ${path}` }); }
  });

  assert.equal((await page.goto(`${origin}${base}/`, { waitUntil: "networkidle" }))?.status(), 200);
  await page.getByRole("heading", { name: /Build a week worth showing up for/i }).waitFor();
  await page.keyboard.press("Tab");
  assert.equal(await page.evaluate(() => document.activeElement?.textContent?.trim()), "Skip to planner");
  assert.deepEqual(await page.locator("main img").evaluateAll(images => images.map(image => image.complete && image.naturalWidth > 0)), [true, true]);
  assert.deepEqual(await page.evaluate(async () => { await document.fonts.ready; return [["Archivo Black", 400], ["DM Sans", 400], ["IBM Plex Mono", 400]].map(([family, weight]) => document.fonts.check(`${weight} 16px "${family}"`)); }), [true, true, true]);

  await page.getByRole("link", { name: /Shape my week/i }).click();
  assert.equal(new URL(page.url()).hash, "#planner");
  await page.getByRole("button", { name: "5 days" }).click();
  assert.equal(await page.getByRole("tab").count(), 5);
  await page.getByRole("button", { name: "Get stronger" }).click();
  await page.getByRole("button", { name: "Essentials" }).click();
  await page.getByRole("button", { name: "35 min" }).click();
  assert.equal(await page.locator(".exercise-row").count() > 0, true);

  const tabs = page.getByRole("tab");
  await tabs.first().focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await tabs.nth(1).getAttribute("aria-selected"), "true");
  await page.keyboard.press("Home");
  assert.equal(await tabs.first().getAttribute("aria-selected"), "true");
  const firstExercise = page.locator(".exercise-row").first();
  const initialName = await firstExercise.locator(".exercise-copy strong").textContent();
  await firstExercise.getByRole("button", { name: /details/i }).click();
  await page.getByRole("dialog").getByRole("heading", { name: initialName }).waitFor();
  await page.keyboard.press("Escape");
  await page.getByRole("dialog").waitFor({ state: "hidden" });
  const swap = firstExercise.getByRole("button", { name: /Swap/ });
  if (await swap.isEnabled()) {
    await swap.click();
    assert.notEqual(await firstExercise.locator(".exercise-copy strong").textContent(), initialName);
  }

  await page.getByRole("button", { name: /Log this session/ }).click();
  const ledger = page.locator("#session-ledger");
  await ledger.getByRole("spinbutton", { name: /Reps for .* set 1/ }).first().fill("8");
  await ledger.getByRole("spinbutton", { name: /Load in kilograms for .* set 1/ }).first().fill("20");
  await ledger.getByRole("checkbox", { name: /Complete .* set 1/ }).first().check();
  await ledger.getByRole("status").getByText(/1 of \d+ sets recorded/).waitFor();
  const [download] = await Promise.all([page.waitForEvent("download"), ledger.getByRole("button", { name: /Download session CSV/ }).click()]);
  assert.equal(download.suggestedFilename(), "axis-form-day-1.csv");
  assert.match(await readFile(await download.path(), "utf8"), /# Axis Form illustrative training log/);
  await page.reload({ waitUntil: "networkidle" });
  assert.equal(await page.getByRole("button", { name: "5 days" }).getAttribute("aria-pressed"), "true");
  await page.getByRole("button", { name: /Continue log/ }).click();
  assert.equal(await page.locator("#session-ledger").getByRole("checkbox", { name: /Complete .* set 1/ }).first().isChecked(), true);
  page.once("dialog", dialog => dialog.dismiss());
  await page.getByRole("button", { name: "3 days" }).click();
  assert.equal(await page.getByRole("tab").count(), 5);
  await page.getByRole("button", { name: /Close training log/ }).click();
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: /Reset my week/ }).click();
  assert.equal(await page.getByRole("tab").count(), 4);
  await page.getByRole("button", { name: /Log this session/ }).click();
  assert.equal(await page.locator("#session-ledger").getByRole("checkbox", { name: /Complete .* set 1/ }).first().isChecked(), false);

  await page.getByRole("link", { name: /Return to the planner/ }).click();
  assert.equal(new URL(page.url()).hash, "#planner");
  await page.getByRole("link", { name: /Back to top/ }).click();
  assert.equal(new URL(page.url()).hash, "#top");
  assert.equal(errors.length, 0, errors.join("; "));
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.ok(overflow <= 1, `${name}: ${overflow}px horizontal overflow`);
  if (name === "mobile") {
    const targets = await page.locator(".row-actions button:not(:disabled), .segmented button, .session-toolbar button").evaluateAll(buttons => buttons.map(button => Math.round(button.getBoundingClientRect().height)));
    assert.ok(targets.every(size => size >= 44), `Mobile touch target below 44px: ${targets.join(", ")}`);
  }

  await page.evaluate(() => localStorage.clear());
  await page.goto(`${origin}${base}/`, { waitUntil: "networkidle" });
  await mkdir(join(process.cwd(), "public", "screenshots"), { recursive: true });
  if (name === "desktop") await page.setViewportSize({ width, height: 1060 });
  await page.evaluate(target => document.querySelector(target)?.scrollIntoView({ block: "start", behavior: "instant" }), name === "desktop" ? "#planner" : ".week-board");
  await page.mouse.move(0, 0);
  await page.evaluate(() => document.activeElement?.blur());
  await page.screenshot({ path: join(process.cwd(), "public", "screenshots", `${name}.png`) });
  console.log(`${name} ${width}x${height}: navigation, options, keyboard tabs, movement details/swap, session logging, CSV, persistence, reset, images, fonts and overflow passed`);
  await context.close();
}

try { await check(1440, 900, "desktop"); await check(390, 844, "mobile"); }
finally { await browser.close(); }
