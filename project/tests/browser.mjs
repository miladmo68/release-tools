import { chromium } from "playwright";
import { readFile, mkdir } from "node:fs/promises";
import { join, extname } from "node:path";
import assert from "node:assert/strict";

const base = "/fieldnote-pet-care";
const origin = "https://fieldnote.test";
const mime = { ".html": "text/html", ".js": "text/javascript", ".css": "text/css", ".woff2": "font/woff2", ".woff": "font/woff", ".png": "image/png", ".jpg": "image/jpeg", ".svg": "image/svg+xml", ".json": "application/json" };
const browser = await chromium.launch({ headless: true, ...(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {}) });

async function checkTouchTargets(page, section) {
  const small = await page.locator("button, a, input, select, textarea, .import-action").evaluateAll(elements => elements.filter(element => {
    const style = getComputedStyle(element);
    const bounds = element.getBoundingClientRect();
    return style.visibility !== "hidden" && style.display !== "none" && style.opacity !== "0" && bounds.width > 0 && bounds.height > 0 && !element.closest("dialog:not([open])");
  }).filter(element => element.getBoundingClientRect().height < 44).map(element => `${element.tagName.toLowerCase()} ${element.getAttribute("aria-label") || element.textContent?.trim().slice(0, 30) || element.getAttribute("type")}: ${Math.round(element.getBoundingClientRect().height)}px`));
  assert.deepEqual(small, [], `${section} has touch targets below 44px`);
}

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
  try {
    assert.equal((await page.goto(`${origin}${base}/`, { waitUntil: "networkidle" }))?.status(), 200);
    await page.getByRole("heading", { name: /Good days are made of little things/i }).waitFor();
    await page.getByRole("button", { name: "Plan this day" }).click();
    await page.locator(".moment-card").first().waitFor();
    assert.deepEqual(await page.locator("img").evaluateAll(images => images.map(image => image.complete && image.naturalWidth > 0)), [true, true, true]);
    assert.deepEqual(await page.evaluate(async () => { await document.fonts.ready; return ["DM Serif Display", "Plus Jakarta Sans"].map(family => document.fonts.check(`16px "${family}"`)); }), [true, true]);

    const date = page.getByRole("textbox", { name: "Care plan date" });
    await date.fill("2026-12-14");
    assert.equal(await page.locator(".moment-card").count(), 5);
    assert.equal(await page.locator(".week-days button").count(), 7);
    await page.locator(".week-days button").nth(2).click();
    assert.equal(await date.inputValue(), "2026-12-16");
    await page.locator(".week-days button").first().click();
    assert.equal(await date.inputValue(), "2026-12-14");
    await page.getByRole("button", { name: "Next day" }).click();
    assert.equal(await date.inputValue(), "2026-12-15");
    await page.getByRole("button", { name: "Previous day" }).click();
    assert.equal(await date.inputValue(), "2026-12-14");

    await page.getByRole("button", { name: "Notebook", exact: true }).click();
    await page.getByText("Your saved days will appear here.").waitFor();
    await page.getByRole("button", { name: "Playful" }).click();
    assert.equal(await page.getByRole("button", { name: "Playful" }).getAttribute("aria-pressed"), "true");
    await page.getByRole("textbox", { name: /A note for Juniper/ }).fill("A calmer afternoon with a long rest.");
    await page.getByRole("button", { name: "Save note" }).click();
    await page.getByText(/characters · Saved/).waitFor();
    await page.reload({ waitUntil: "networkidle" });
    await page.getByRole("textbox", { name: "Care plan date" }).fill("2026-12-14");
    await page.getByRole("button", { name: "Notebook", exact: true }).click();
    assert.equal(await page.getByRole("button", { name: "Playful" }).getAttribute("aria-pressed"), "true");
    assert.equal(await page.getByRole("textbox", { name: /A note for Juniper/ }).inputValue(), "A calmer afternoon with a long rest.");
    await page.locator(".recent-pages").getByRole("button", { name: "2026-12-14" }).click();
    await page.getByRole("button", { name: "Care library" }).click();
    await page.getByRole("button", { name: "Add this idea" }).first().click();
    await page.waitForFunction(() => document.activeElement?.id === "care-idea");
    await page.getByRole("button", { name: "Find an open time" }).click();
    await page.getByRole("button", { name: "Add to day" }).click();
    assert.equal(await page.locator(".moment-card").count(), 6);
    await page.getByRole("button", { name: /Mark complete: Breakfast/ }).first().click();
    assert.equal(await page.getByRole("button", { name: /Mark incomplete: Breakfast/ }).count(), 1);
    await page.locator(".moment-card").first().getByRole("button", { name: "Edit", exact: true }).click();
    const editor = page.getByRole("dialog", { name: "Make it yours." });
    await editor.getByRole("spinbutton", { name: "Minutes" }).fill("180");
    await editor.getByRole("button", { name: "Save moment" }).click();
    await editor.getByRole("alert").getByText(/overlaps another/).waitFor();
    await editor.getByRole("spinbutton", { name: "Minutes" }).fill("15");
    await editor.getByRole("textbox", { name: "Moment name" }).fill("Breakfast ritual");
    await editor.getByRole("button", { name: "Save moment" }).click();
    await editor.waitFor({ state: "hidden" });
    await page.locator(".moment-card").first().getByRole("button", { name: "Edit", exact: true }).click();
    await page.keyboard.press("Escape");
    await editor.waitFor({ state: "hidden" });
    await page.getByRole("button", { name: "Copy to tomorrow" }).click();
    await page.locator(".toast").getByText(/copied to 2026-12-15/).waitFor();
    await page.getByRole("button", { name: "Next day" }).click();
    assert.equal(await page.locator(".moment-card").count(), 6);
    assert.equal(await page.getByRole("button", { name: /Mark complete/ }).count(), 6);
    await page.getByRole("button", { name: "Notebook", exact: true }).click();
    assert.equal(await page.getByRole("button", { name: "Playful" }).getAttribute("aria-pressed"), "false");
    assert.equal(await page.getByRole("textbox", { name: /A note for Juniper/ }).inputValue(), "");
    await page.getByRole("button", { name: "The day", exact: true }).click();

    const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download day" }).click()]);
    assert.equal(download.suggestedFilename(), "fieldnote-juniper-2026-12-15.json");
    assert.match(await readFile(await download.path(), "utf8"), /Fictional demonstration data/);
    await page.getByRole("button", { name: "Restore example day" }).click();
    await page.getByRole("dialog", { name: "Restore the example day?" }).getByRole("button", { name: "Restore example" }).click();
    assert.equal(await page.locator(".moment-card").count(), 5);
    await page.locator(".import-action input").setInputFiles(await download.path());
    await page.locator(".moment-card").nth(5).waitFor();
    assert.equal(await page.locator(".moment-card").count(), 6);
    await page.reload({ waitUntil: "networkidle" });
    await page.getByRole("textbox", { name: "Care plan date" }).fill("2026-12-15");
    assert.equal(await page.locator(".moment-card").count(), 6);
    await page.getByRole("button", { name: /Fig A curious cat/ }).click();
    assert.equal(await page.locator(".moment-card").count(), 5);
    await page.locator(".import-action input").setInputFiles(await download.path());
    await page.locator(".toast").getByText(/not a valid care day for the selected date and companion/).waitFor();
    for (let remaining = 5; remaining > 0; remaining--) {
      await page.locator(".moment-card").first().getByRole("button", { name: "Edit", exact: true }).click();
      await page.getByRole("dialog", { name: "Make it yours." }).getByRole("button", { name: "Remove" }).click();
      assert.equal(await page.locator(".moment-card").count(), remaining);
      if (name === "mobile") await checkTouchTargets(page, "editor");
      await page.getByRole("dialog", { name: "Make it yours." }).getByRole("button", { name: "Confirm removal" }).click();
      assert.equal(await page.locator(".moment-card").count(), remaining - 1);
    }
    await page.getByRole("heading", { name: "A clear page." }).waitFor();
    await page.getByRole("button", { name: "Restore example day" }).click();
    await page.getByRole("dialog", { name: "Restore the example day?" }).getByRole("button", { name: "Restore example" }).click();
    assert.equal(await page.locator(".moment-card").count(), 5);
    await page.evaluate(() => localStorage.setItem("fieldnote:v1:fig:2026-12-15", "{broken"));
    await page.reload({ waitUntil: "networkidle" });
    await page.getByRole("textbox", { name: "Care plan date" }).fill("2026-12-15");
    await page.getByRole("button", { name: /Fig A curious cat/ }).click();
    await page.locator(".toast").getByText(/saved day could not be read/).waitFor();
    if (name === "mobile") {
      await checkTouchTargets(page, "day");
      await page.getByRole("button", { name: "Notebook", exact: true }).click();
      await checkTouchTargets(page, "notebook");
      await page.getByRole("button", { name: "Care library" }).click();
      await checkTouchTargets(page, "library");
    }
    await page.getByRole("button", { name: "Back to the day" }).click();
    await page.locator("footer").getByRole("link", { name: "Back to top" }).click();
    assert.equal(errors.length, 0, errors.join("; "));
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert.ok(overflow <= 1, `${name}: ${overflow}px horizontal overflow`);

    await page.evaluate(() => localStorage.clear());
    await page.goto(`${origin}${base}/`, { waitUntil: "networkidle" });
    await page.locator(".moment-card").first().waitFor();
    await mkdir(join(process.cwd(), "public", "screenshots"), { recursive: true });
    await page.evaluate(target => document.querySelector(target)?.scrollIntoView({ block: "start", behavior: "instant" }), name === "desktop" ? "#studio" : ".workspace-main");
    await page.mouse.move(0, 0);
    await page.evaluate(() => document.activeElement?.blur());
    await page.screenshot({ path: join(process.cwd(), "public", "screenshots", `${name}.png`) });
    if (name === "desktop") {
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
      await page.screenshot({ path: join(process.cwd(), "public", "screenshots", "cover.png") });
    }
    console.log(`${name} ${width}x${height}: navigation, care moments, editor validation, notebook, library, copy, export/import, reset, persistence, empty/error recovery, images, fonts and overflow passed`);
  } finally { await context.close(); }
}

try { await check(1440, 1060, "desktop"); await check(390, 844, "mobile"); }
finally { await browser.close(); }
