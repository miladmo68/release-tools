import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';

const server = spawn('node', ['node_modules/vite/bin/vite.js', 'preview', '--host', '127.0.0.1', '--port', '4173'], { stdio: 'inherit' });
const base = 'http://127.0.0.1:4173/driftline-journeys/';
let browser;

try {
  let ready = false;
  for (let attempt = 0; attempt < 60; attempt++) {
    try { if ((await fetch(base)).ok) { ready = true; break; } }
    catch { /* Wait for the preview server. */ }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  assert.ok(ready, 'preview server started');
  browser = await chromium.launch();
  await mkdir('public/screenshots', { recursive: true });

  for (const [name, width, height] of [['desktop', 1440, 900], ['mobile', 390, 844]]) {
    const context = await browser.newContext({ viewport: { width, height }, acceptDownloads: true, reducedMotion: 'reduce' });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await page.goto(base, { waitUntil: 'networkidle' });
    await page.getByRole('heading', { name: /Go where the road feels different/ }).waitFor();
    assert.equal(await page.locator('.route-item').count(), 4);

    await page.keyboard.press('Tab');
    assert.equal(await page.locator('.skip-link').evaluate((element) => element === document.activeElement), true, 'skip link receives keyboard focus');
    await page.keyboard.press('Enter');
    assert.equal(new URL(page.url()).hash, '#main');
    await page.getByRole('link', { name: /Explore the places/ }).click();
    assert.equal(new URL(page.url()).hash, '#discover');
    if (name === 'desktop') {
      await page.getByRole('navigation', { name: 'Primary' }).getByRole('link', { name: 'Our approach' }).click();
      assert.equal(new URL(page.url()).hash, '#about');
    }
    await page.getByRole('link', { name: /Shape your journey/ }).click();
    assert.equal(new URL(page.url()).hash, '#journey');
    assert.equal(await page.locator('.destination-card img').first().evaluate((element) => getComputedStyle(element).transitionDuration), '0s', 'reduced motion disables image transitions');

    await page.getByText('PACE CHECK').waitFor();
    await page.getByLabel('Nights').nth(1).selectOption('3');
    await page.getByText('stay changed to 3 nights', { exact: false }).waitFor();
    await page.getByRole('button', { name: 'Add to your route' }).first().click();
    assert.equal(await page.locator('.route-item').count(), 5);
    await page.getByRole('button', { name: 'Add to your route' }).first().click();
    await page.getByText('already in your route', { exact: false }).waitFor();
    await page.getByRole('button', { name: 'Remove Skaftafell' }).click();
    assert.equal(await page.locator('.route-item').count(), 4);
    await page.getByLabel('ADD A LANDSCAPE').fill('Skaftafell');
    await page.getByRole('button', { name: /Skaftafell/ }).last().click();
    assert.equal(await page.locator('.route-item').count(), 5);
    await page.getByRole('button', { name: 'Move Skaftafell earlier' }).click();
    await page.getByRole('button', { name: 'Remove Skaftafell' }).click();
    assert.equal(await page.locator('.route-item').count(), 4);
    await page.getByLabel('ADD A LANDSCAPE').fill('nowhere in this catalog');
    await page.getByText('No matching places.').waitFor();
    await page.getByLabel('ADD A LANDSCAPE').fill('');
    await page.getByLabel('ADD A LANDSCAPE').fill('Jökulsárlón');
    await page.getByRole('button', { name: /Jökulsárlón/ }).last().click();
    await page.getByLabel('ADD A LANDSCAPE').fill('Vestrahorn');
    await page.getByRole('button', { name: /Vestrahorn/ }).last().click();
    assert.equal(await page.locator('.route-item').count(), 6);
    await page.getByText('route has reached six stops', { exact: false }).waitFor();
    await page.getByRole('button', { name: 'Move Vestrahorn earlier' }).click();
    await page.getByRole('button', { name: 'Remove Vestrahorn' }).click();
    await page.getByRole('button', { name: 'Remove Jökulsárlón' }).click();
    assert.equal(await page.locator('.route-item').count(), 4);
    await page.getByLabel('ADD A LANDSCAPE').fill('');

    await page.getByLabel(/Arrival date/).fill('2028-02-28');
    await page.getByText('2028-02-28', { exact: false }).first().waitFor();

    const brief = page.waitForEvent('download');
    await page.getByRole('button', { name: /Download trip brief/ }).click();
    const briefFile = await brief;
    assert.equal(briefFile.suggestedFilename(), 'driftline-trip-brief.txt');
    assert.match(await readFile(await briefFile.path(), 'utf8'), /Arrival: 2028-02-28/);
    assert.match(await readFile(await briefFile.path(), 'utf8'), /PACE NOTES/);
    assert.match(await readFile(await briefFile.path(), 'utf8'), /Days 1–/);
    const editable = page.waitForEvent('download');
    await page.getByRole('button', { name: /Save editable route/ }).click();
    const savedFile = await editable;
    assert.equal(savedFile.suggestedFilename(), 'driftline-route.json');
    const savedJourney = await readFile(await savedFile.path());
    assert.equal(JSON.parse(savedJourney.toString()).arrivalDate, '2028-02-28');
    await page.locator('#route-file').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{') });
    await page.getByRole('alert').getByText(/not valid JSON/).waitFor();
    await page.getByLabel(/Arrival date/).fill('2028-03-20');
    await page.locator('#route-file').setInputFiles({ name: 'saved.json', mimeType: 'application/json', buffer: savedJourney });
    await page.getByText('Your saved route was restored', { exact: false }).waitFor();
    assert.equal(await page.getByLabel(/Arrival date/).inputValue(), '2028-02-28');
    await page.locator('#route-file').setInputFiles({ name: 'good.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ format: 'driftline-route', version: 1, route: [{ id: 'reykjavik', nights: 1 }, { id: 'vik', nights: 2 }] })) });
    await page.getByText('Your saved route was restored', { exact: false }).waitFor();
    assert.equal(await page.locator('.route-item').count(), 2);
    assert.equal(await page.getByLabel(/Arrival date/).inputValue(), '');
    page.once('dialog', (dialog) => dialog.accept());
    await page.getByRole('button', { name: 'Restore route' }).click();
    assert.equal(await page.locator('.route-item').count(), 4);
    await page.reload({ waitUntil: 'networkidle' });
    assert.equal(await page.locator('.route-item').count(), 4);
    await page.getByRole('link', { name: /Back to top/ }).click();
    assert.equal(new URL(page.url()).hash, '#top');
    for (const image of await page.locator('img').all()) {
      await image.scrollIntoViewIfNeeded();
      await image.evaluate((element) => element.decode());
    }
    assert.equal(await page.locator('img').evaluateAll((images) => images.every((image) => image.complete && image.naturalWidth > 0)), true, 'landscape photographs render');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'no page overflow');
    assert.ok(await page.evaluate(() => document.fonts.check('16px "Space Grotesk"') && document.fonts.check('16px Fraunces')), 'fonts loaded');
    assert.deepEqual(errors, [], 'no browser errors');
    await page.screenshot({ path: `public/screenshots/${name}.png`, fullPage: true });
    await context.close();
  }
} finally {
  await browser?.close();
  server.kill();
}
