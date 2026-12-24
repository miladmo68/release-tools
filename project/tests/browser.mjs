import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir, readFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';

const port = 4173;
const server = spawn('npm', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', String(port)], { stdio: 'ignore' });
const base = `http://127.0.0.1:${port}/sonora-listening-studio/`;
const checkWidth = async (page, label) => assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `${label} horizontal overflow`);

try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try { if ((await fetch(base)).ok) { ready = true; break; } } catch { /* wait for Vite */ }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  assert.ok(ready, 'Vite did not start');
  const systemChromium = ['/usr/bin/chromium', '/usr/bin/google-chrome'].find(existsSync);
  const browser = await chromium.launch({ headless: true, ...(!existsSync(chromium.executablePath()) && systemChromium ? { executablePath: systemChromium } : {}) });
  await mkdir('public/screenshots', { recursive: true });
  for (const device of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport: { width: device.width, height: device.height }, deviceScaleFactor: 1, reducedMotion: 'reduce', acceptDownloads: true });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(base);
    await page.getByRole('heading', { name: /find your frequency/i }).waitFor();
    await checkWidth(page, `${device.name} studio`);
    assert.equal(await page.getByText('READY TO PLAY').count(), 1, 'audio must not autoplay');
    const heroUrl = await page.locator('.hero-image').evaluate(element => getComputedStyle(element).backgroundImage.match(/url\("?([^")]+)/)?.[1]);
    assert.ok(heroUrl, 'hero photograph should have a source');
    assert.equal((await page.request.get(new URL(heroUrl, base).toString())).status(), 200);
    assert.equal((await page.request.get(`${base}images/console.webp`)).status(), 200);
    await page.screenshot({ path: `public/screenshots/${device.name}.png`, fullPage: true });

    await page.getByRole('button', { name: /load first light preset/i }).click();
    await page.getByRole('heading', { name: 'First Light' }).waitFor();
    await page.getByLabel('Tone').count();
    await page.getByLabel('Level 50%').first().focus();
    await page.keyboard.press('ArrowRight');
    assert.equal(await page.locator('#level-tone').inputValue(), '51');
    await page.locator('#voice-texture').selectOption('tape');
    assert.equal(await page.locator('#voice-texture').inputValue(), 'tape');
    await page.locator('#output').fill('45');
    assert.equal(await page.locator('#output').inputValue(), '45');
    const solo = page.getByRole('button', { name: 'Solo pulse channel' });
    await solo.click();
    assert.equal(await page.getByRole('button', { name: 'Stop soloing pulse channel' }).getAttribute('aria-pressed'), 'true');
    await page.getByRole('button', { name: 'Stop soloing pulse channel' }).click();
    assert.equal(await solo.getAttribute('aria-pressed'), 'false');
    await page.locator('#duration').selectOption('5');
    await page.getByRole('button', { name: /start listening/i }).click();
    await page.getByText('SOUND ON').waitFor();
    await page.waitForTimeout(1200);
    assert.ok(Number(await page.getByRole('progressbar', { name: 'Session elapsed' }).getAttribute('aria-valuenow')) > 0);
    await page.getByRole('button', { name: /pause sound/i }).click();
    await page.getByText('READY TO PLAY').waitFor();

    const saveButton = page.getByRole('button', { name: /save this mix/i });
    await saveButton.click();
    await page.getByRole('dialog').waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await page.getByRole('dialog').count(), 0);
    assert.equal(await saveButton.evaluate(node => node === document.activeElement), true, 'dialog focus should return to launcher');
    await saveButton.click();
    await page.getByRole('textbox', { name: 'Mix name' }).fill('Blue Hour');
    await page.getByRole('textbox', { name: /a note for later/i }).fill('A quiet moment after work.');
    await page.getByRole('button', { name: /save to your shelf/i }).click();
    await page.getByText('Mix saved on this device.').waitFor();

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: /export settings/i }).click();
    const download = await downloadPromise;
    assert.equal(download.suggestedFilename(), 'blue-hour.json');
    const exported = JSON.parse(await readFile(await download.path(), 'utf8'));
    assert.equal(exported.name, 'Blue Hour');
    assert.equal(exported.description, 'A quiet moment after work.');

    await page.getByRole('button', { name: 'Your mixes' }).click();
    await page.getByRole('heading', { name: /saved for another day/i }).waitFor();
    assert.equal(await page.locator('#library-title').evaluate(node => node === document.activeElement), true, 'library heading should receive navigation focus');
    await checkWidth(page, `${device.name} library`);
    await page.getByRole('heading', { name: 'Blue Hour' }).waitFor();
    await page.getByText('A quiet moment after work.').waitFor();
    await page.getByRole('searchbox', { name: 'Find a saved mix' }).fill('quiet moment');
    await page.getByRole('heading', { name: 'Blue Hour' }).waitFor();
    await page.getByRole('searchbox', { name: 'Find a saved mix' }).fill('no such mix');
    await page.getByRole('heading', { name: 'No mixes match that search.' }).waitFor();
    await page.getByRole('button', { name: /clear search/i }).click();
    await page.getByRole('heading', { name: 'Blue Hour' }).waitFor();
    await page.reload();
    await page.getByRole('button', { name: 'Your mixes' }).click();
    await page.getByRole('heading', { name: 'Blue Hour' }).waitFor();
    await page.getByRole('button', { name: 'Delete Blue Hour' }).click();
    await page.getByRole('heading', { name: /nothing on the shelf yet/i }).waitFor();
    await page.getByRole('button', { name: 'Undo' }).click();
    await page.getByRole('heading', { name: 'Blue Hour' }).waitFor();
    await page.getByRole('button', { name: 'Delete Blue Hour' }).click();
    await page.getByRole('heading', { name: /nothing on the shelf yet/i }).waitFor();
    await page.getByRole('button', { name: /open the studio/i }).click();
    assert.equal(await page.locator('#hero-title').evaluate(node => node === document.activeElement), true, 'studio heading should receive navigation focus');

    const fileChooserPromise = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: /import settings/i }).click();
    const chooser = await fileChooserPromise;
    await chooser.setFiles({ name: 'broken.json', mimeType: 'application/json', buffer: Buffer.from('{') });
    await page.getByRole('status').getByText(/valid Sonora JSON settings file/i).waitFor();
    const validChooserPromise = page.waitForEvent('filechooser');
    await page.getByRole('button', { name: /import settings/i }).click();
    const validChooser = await validChooserPromise;
    await validChooser.setFiles({ name: 'blue-hour.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ ...exported, duration: 37 })) });
    await page.getByRole('heading', { name: 'Blue Hour' }).waitFor();
    assert.equal(await page.locator('#duration').inputValue(), '37');
    await page.getByRole('button', { name: /reset console/i }).click();
    await page.getByRole('heading', { name: 'After Hours' }).waitFor();
    await page.getByRole('button', { name: 'The idea' }).first().click();
    await page.getByRole('heading', { name: /listening is an act of making/i }).waitFor();
    assert.equal(await page.locator('#story-title').evaluate(node => node === document.activeElement), true, 'story heading should receive navigation focus');
    await checkWidth(page, `${device.name} story`);
    assert.equal((await page.request.get(`${base}images/piano.webp`)).status(), 200);
    await page.getByRole('button', { name: /return to the studio/i }).click();
    await page.getByRole('heading', { name: /find your frequency/i }).waitFor();
    await page.evaluate(mix => {
      const fullShelf = Array.from({ length: 30 }, (_, index) => ({ ...mix, id: crypto.randomUUID(), createdAt: new Date().toISOString(), name: `Saved ${index + 1}` }));
      localStorage.setItem('sonora.saved-mixes.v1', JSON.stringify(fullShelf));
    }, exported);
    await page.reload();
    await page.getByRole('button', { name: /save this mix/i }).click();
    await page.getByRole('textbox', { name: 'Mix name' }).fill('One too many');
    await page.getByRole('button', { name: /save to your shelf/i }).click();
    await page.getByRole('alert').getByText(/shelf is full/i).waitFor();
    assert.equal(await page.getByRole('dialog').count(), 1);
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('sonora.saved-mixes.v1')).length), 30);
    await page.getByRole('button', { name: 'Close save dialog' }).click();
    await page.evaluate(() => localStorage.setItem('sonora.saved-mixes.v1', '{'));
    await page.reload();
    await page.getByRole('button', { name: 'Your mixes' }).click();
    await page.getByRole('alert').getByText(/could not be read/i).waitFor();
    await page.getByRole('button', { name: 'Reset saved mixes' }).click();
    await page.getByRole('heading', { name: /nothing on the shelf yet/i }).waitFor();
    assert.deepEqual(errors, [], `${device.name} browser errors`);
    await page.close();
  }
  await browser.close();
  console.log('Desktop and mobile studio, audio, keyboard, save, reload, delete, import, export and navigation checks passed.');
} finally { server.kill('SIGTERM'); }
