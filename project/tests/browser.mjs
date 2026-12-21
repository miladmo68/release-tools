import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdir } from 'node:fs/promises';
import assert from 'node:assert/strict';

const port = 4173;
const server = spawn('npm', ['run', 'dev', '--', '--host', '127.0.0.1', '--port', String(port)], { stdio: 'ignore' });
const base = `http://127.0.0.1:${port}/sonora-listening-studio/`;
try {
  let ready = false;
  for (let attempt = 0; attempt < 80; attempt += 1) {
    try { const response = await fetch(base); if (response.ok) { ready = true; break; } } catch { /* wait for Vite */ }
    await new Promise(resolve => setTimeout(resolve, 250));
  }
  assert.ok(ready, 'Vite did not start');
  const browser = await chromium.launch({ headless: true });
  await mkdir('public/screenshots', { recursive: true });
  for (const device of [{ name: 'desktop', width: 1440, height: 900 }, { name: 'mobile', width: 390, height: 844 }]) {
    const page = await browser.newPage({ viewport: { width: device.width, height: device.height }, deviceScaleFactor: 1, reducedMotion: 'reduce' });
    await page.goto(base);
    await page.getByRole('heading', { name: /find your frequency/i }).waitFor();
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true, `${device.name} horizontal overflow`);
    await page.screenshot({ path: `public/screenshots/${device.name}.png`, fullPage: true });
    await page.getByRole('button', { name: /load first light preset/i }).click();
    assert.equal(await page.getByRole('heading', { name: 'First Light' }).count(), 1);
    await page.getByRole('button', { name: /start listening/i }).click();
    await page.getByText('SOUND ON').waitFor();
    await page.getByRole('button', { name: /pause sound/i }).click();
    await page.getByRole('button', { name: /your mixes/i }).click();
    await page.getByRole('heading', { name: /saved for another day/i }).waitFor();
    await page.getByRole('button', { name: /the idea/i }).first().click();
    await page.getByRole('heading', { name: /listening is an act of making/i }).waitFor();
    await page.close();
  }
  await browser.close();
  console.log('Desktop and mobile studio, playback, preset and navigation checks passed.');
} finally { server.kill('SIGTERM'); }
