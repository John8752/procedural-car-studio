// Offline automatic detail check. Run node tests/lod.mjs after building the page.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const url = new URL('../index.html#100', import.meta.url).href;
const output = new URL('../output/playwright/', import.meta.url);
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });
try {
  const page = await browser.newPage({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    offline: true,
    serviceWorkers: 'block',
  });
  const errors = [],
    external = [];
  page.on('pageerror', (error) => errors.push(error.message));
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  await page.route(/^https?:/i, (route) => {
    external.push(route.request().url());
    return route.abort();
  });
  await page.goto(url);
  await page.locator('#lotStats[data-ready="true"]').waitFor({ state: 'attached', timeout: 90000 });
  const quality = page.locator('#quality');
  const play = page.locator('#play');
  const slider = page.locator('#altitude');
  const through = () => page.locator('#through').evaluate((el) => Number(el.innerText));
  assert.equal(await quality.inputValue(), 'auto');
  assert.equal(await play.getAttribute('aria-pressed'), 'true');
  await play.click();
  assert.equal(await play.getAttribute('aria-pressed'), 'false');
  const paused = await through();
  assert.ok(Number.isInteger(paused) && paused >= 0);
  await page.locator('#lotStats[data-lod-ready="true"]').waitFor({ state: 'attached', timeout: 30000 });
  assert.equal(await slider.getAttribute('min'), '6');
  assert.equal(await slider.getAttribute('max'), '180');

  async function atHeight(metres, shot) {
    await slider.evaluate((el, height) => {
      el.value = String(height);
      el.dispatchEvent(new Event('input', { bubbles: true }));
    }, metres);
    // Camera updates while paused may be queued for the next animation frame.
    // Read all counts in one callback so the total belongs to a single frame.
    const row = await page.evaluate(async () => {
      await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
      const value = (id) => {
        const text = document.getElementById(id).innerText.trim();
        return text ? Number(text) : NaN;
      };
      return {
        altitude: document.getElementById('altitude').valueAsNumber,
        high: value('lod0'),
        medium: value('lod1'),
        low: value('lod2'),
        tris: value('tris'),
      };
    });
    assert.equal(row.altitude, metres);
    assert.ok([row.high, row.medium, row.low].every((n) => Number.isInteger(n) && n >= 0));
    assert.equal(row.high + row.medium + row.low, 100, 'Missing cars at ' + metres + ' m');
    assert.ok(Number.isFinite(row.tris) && row.tris > 0, 'Missing triangle count at ' + metres + ' m');
    assert.equal(await quality.inputValue(), 'auto');
    assert.equal(await play.getAttribute('aria-pressed'), 'false');
    assert.equal(await through(), paused, 'Traffic advanced while moving the paused camera');
    if (shot) await page.screenshot({ path: fileURLToPath(new URL(shot, output)) });
    return row;
  }

  const high = await atHeight(180, 'lod-high.png');
  assert.equal(high.low, 100);
  const middle = await atHeight(45);
  const near = await atHeight(6, 'lod-near.png');
  assert.ok(near.high > 0, 'Approaching the road did not enable high detail');
  assert.ok(near.tris > high.tris, 'Approaching the road did not increase triangle count');
  console.table([high, middle, near]);
  // Reverse the move as well to catch a stale high-detail batch.
  const back = await atHeight(180);
  assert.equal(back.low, 100);
  assert.equal(back.tris, high.tris);
  await play.click();
  assert.equal(await play.getAttribute('aria-pressed'), 'true');
  await page.waitForFunction((n) => Number(document.getElementById('through').innerText) > n, paused);
  assert.deepEqual(external, []);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
