// Optional offline smoke check. Uses an installed Chrome, or BROWSER_CHANNEL=msedge.
import { chromium } from 'playwright-core';
import { pathToFileURL } from 'node:url';
import { mkdir } from 'node:fs/promises';
import { readFile } from 'node:fs/promises';
import assert from 'node:assert/strict';
import { models, reference } from '../src/fleet.js';

const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });
const path = 'output/playwright/';
await mkdir(path, { recursive: true });
const errors = [],
  requests = [];
try {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 }, offline: true });
  p.on('pageerror', (e) => errors.push(e.message));
  p.on('console', (e) => {
    if (e.type() === 'error') errors.push(e.text());
  });
  p.on('request', (r) => requests.push(r.url()));
  const url = pathToFileURL('index.html').href;
  const original = pathToFileURL('src/index.html').href;
  assert.ok((await readFile('index.html')).equals(await readFile('dist/index.html')));
  const button = (name) => p.getByRole('button', { name, exact: true });
  const ready = () =>
    p.waitForFunction(
      () => {
        const thumbnails = [...document.querySelectorAll('.thumb canvas')];
        return (
          thumbnails.length === 7 &&
          thumbnails.every((c) => c.getContext('2d').getImageData(184, 82, 1, 1).data[3])
        );
      },
      null,
      { timeout: 20000 },
    );
  const painted = () =>
    p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  const shot = async (name) => {
    await painted();
    await p.screenshot({ path: path + name + '.png' });
  };
  const checkWidths = async (scene) => {
    for (const width of [320, 375, 768, 1024, 1440]) {
      await p.setViewportSize({ width, height: 800 });
      await painted();
      assert.ok(
        await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
        scene + ' overflow ' + width,
      );
    }
  };
  await p.goto(original, { waitUntil: 'commit' });
  await p.waitForURL(url);
  const lotReady = async () => {
    await p.locator('#lotStats[data-ready="true"]').waitFor({ state: 'attached', timeout: 90000 });
    await painted();
  };
  await lotReady();
  const stress = p.locator('#stress');
  assert.equal(await stress.getAttribute('aria-pressed'), 'false');
  assert.equal(await p.locator('#quality').inputValue(), 'auto');

  assert.equal(await p.locator('#totalCars').innerText(), '100');
  const play = p.locator('#play');
  const passes = () => p.locator('#through').innerText();
  await p.waitForFunction(() => +document.querySelector('#through').textContent > 2);
  await play.click();
  const stopped = await passes();
  await p.waitForTimeout(350);
  assert.equal(await passes(), stopped);
  assert.equal(await play.getAttribute('aria-pressed'), 'false');
  await p.locator('#detail').click();
  await p.locator('[data-mode=night]').click();
  await shot('night-intersection');
  await p.locator('[data-mode=studio]').click();
  await p.locator('#lotHome').click();
  await play.click();
  await p.waitForFunction((n) => +document.querySelector('#through').textContent > n, +stopped);
  // Sample the cars, excluding the toolbar, timer and traffic statistics.
  // A WebGL canvas may discard its drawing buffer between renders.
  const clip = await p.evaluate(() => {
    const area = (r) => r.width * r.height;
    const rect = [...document.querySelectorAll('canvas')]
      .map((c) => c.getBoundingClientRect())
      .sort((a, b) => area(b) - area(a))[0];
    return {
      x: Math.round(rect.left + rect.width / 4),
      y: Math.round(rect.top + rect.height / 4),
      width: Math.round(rect.width / 2),
      height: Math.round(rect.height / 2),
    };
  });
  const parked = await p.screenshot({ clip });
  await p.locator('#regenerate').click();
  await lotReady();
  assert.ok(!parked.equals(await p.screenshot({ clip })), 'Regenerate left the parked cars unchanged');
  await stress.click();
  await painted();
  assert.equal(await stress.getAttribute('aria-pressed'), 'true');
  await p.waitForFunction(() => document.querySelector('#fpsLabel').textContent === '实时 FPS');
  await stress.click();
  await painted();
  assert.equal(await stress.getAttribute('aria-pressed'), 'false');
  assert.equal(await play.getAttribute('aria-pressed'), 'false');
  assert.equal(await p.locator('#fpsLabel').innerText(), '平均 FPS');
  await p.setViewportSize({ width: 390, height: 844 });
  await shot('lot-mobile');
  await checkWidths('lot');
  await p.setViewportSize({ width: 1440, height: 900 });
  await p.locator('#studioMode').click();
  await p.waitForURL(url + '#studio');
  await ready();
  assert.ok(await p.locator('#loading').isHidden());
  assert.equal(await p.locator('#name').textContent(), 'GR Supra RZ');
  assert.equal(await p.locator('body').evaluate((el) => getComputedStyle(el).display), 'grid');
  await shot('studio');
  // Exercise the real links and their camera changes, keeping this test offline.
  await p.evaluate(() =>
    document.addEventListener('click', (e) => {
      if (e.target.closest('.references a')) e.preventDefault();
    }),
  );
  await p.setViewportSize({ width: 1140, height: 818 });
  for (const [type, model] of Object.entries(models)) {
    await button(model.name).click();
    assert.equal(await p.locator('#name').textContent(), model.name);
    for (const rear of [false, true]) {
      const link = p.locator(rear ? '#rearRef' : '#reference');
      assert.equal(await link.getAttribute('href'), reference(type, rear));
      await link.click();
      assert.equal(
        await p.locator('body').getAttribute('data-light'),
        type === 'porsche' && !rear ? 'day' : 'studio',
      );
      await p.keyboard.press('h');
      await shot(type + (rear ? '-rear' : '-front'));
      await p.keyboard.press('Escape');
    }
  }
  await p.goto(url + '#headlight');
  await ready();
  assert.equal(await p.locator('#name').textContent(), '911 Turbo S');
  await p.keyboard.press('h');
  await p.setViewportSize({ width: 960, height: 660 });
  const views = new Set();
  for (const key of ['9', '0', '1', '2', '3', '4', '5', '6', '7', '8']) {
    await p.keyboard.press(key);
    await painted();
    const shot = await p.screenshot({ path: path + '911-camera-' + key + '.png' });
    views.add(shot.toString('base64'));
    if (key === '1') {
      // Silver body, daylight, 960 x 660. Estimate the horizontal midpoints
      // from the dark seal on both sides of each lamp, ignoring glints inside.
      const spacing = await p.evaluate(async (png) => {
        const img = new Image();
        img.src = 'data:image/png;base64,' + png;
        await img.decode();
        const ctx = new OffscreenCanvas(960, 660).getContext('2d');
        ctx.drawImage(img, 0, 0, 960, 660);
        const pixels = ctx.getImageData(0, 0, 960, 660).data;
        const green = (x, y) => pixels[(960 * y + x) * 4 + 1];
        const median = (a) => a.sort((a, b) => a - b)[Math.floor(a.length / 2)];
        const rows = (y, fn) => median(Array.from({ length: 9 }, (_, i) => fn(y + i)));
        const edge = (x, y, sign, paint) => {
          // The far fender reflects a darker wall than the inner face of the hood.
          const inside = paint ? (v) => v > 105 : (v) => v < 145;
          for (let i = 0; i < 65; i++, x += sign)
            if (inside(green(x, y)) && inside(green(x + sign, y))) return x;
          throw new Error('Missing 911 front silhouette or lamp edge');
        };
        const center = (x) => rows(336, (y) => (edge(x - 55, y, 1, false) + edge(x + 55, y, -1, false)) / 2);
        const width = rows(369, (y) => edge(829, y, -1, true) - edge(131, y, 1, true) + 1);
        return (center(716) - center(244)) / width;
      }, shot.toString('base64'));
      // Approximate photographic reference, with room for rasterization and body edge estimates.
      console.log('911 lamp separation / apparent body width', spacing.toFixed(3));
      assert.ok(Math.abs(spacing - 528 / 684) < 0.02, '911 front lamp spacing ' + spacing);
    }
  }
  assert.equal(views.size, 10, 'Each camera shortcut must change the rendered view');
  await p.keyboard.press('9');
  await p.keyboard.press('Escape');
  await button('GR Supra RZ').click();
  await button('恢复视角').click();
  await p.setViewportSize({ width: 1130, height: 670 });
  await p.keyboard.press('h');
  await shot('red');
  await p.keyboard.press('Escape');
  await button('调整造型').click();
  const gloss = p.locator('#gloss');
  await gloss.focus();
  await p.keyboard.press('Home');
  assert.equal(await gloss.inputValue(), '0');
  await button('原厂参数').click();
  assert.equal(await gloss.inputValue(), '0.9');
  await button('五辐').click();
  await button('双圆').click();
  await button('米白').click();
  await button('关闭').click();
  for (const family of ['classic', 'sport', 'wild', 'mix']) {
    await p.locator('#family').selectOption(family);
    await ready();
  }
  await button('调整造型').click();
  await button('原厂参数').click();
  assert.ok(await p.locator('#factory').isHidden());
  await button('还原这辆车').click();
  assert.ok(await p.locator('#factory').isVisible());
  await button('关闭').click();
  await p.locator('#family').selectOption('stock');
  await ready();
  assert.equal(await p.locator('#name').textContent(), 'GR Supra RZ');
  await button('换一批').click();
  await ready();
  await p.keyboard.press('ArrowRight');
  assert.equal(await p.locator('#count').textContent(), '02 / 07');
  await p.goto(original + '#silver', { waitUntil: 'commit' });
  await p.waitForURL(url + '#silver');
  await ready();
  assert.equal(await p.locator('body').getAttribute('data-light'), 'day');
  await p.reload();
  await ready();
  assert.equal(await p.locator('body').getAttribute('data-light'), 'day');
  assert.equal(await p.locator('#name').textContent(), '911 Turbo S');
  assert.equal(await button('金属银').getAttribute('aria-pressed'), 'true');
  await p.keyboard.press('h');
  await shot('silver');
  await p.keyboard.press('h');
  await p.setViewportSize({ width: 390, height: 844 });
  await button('暗棚').click();
  await button('竞速红').click();
  await button('恢复视角').click();
  await shot('mobile');
  await button('调整造型').click();
  await shot('mobile-tune');
  await p.locator('#height').focus();
  await p.keyboard.press('Home');
  await p.locator('#radius').focus();
  await p.keyboard.press('End');
  await p.keyboard.press('Escape');
  await p.keyboard.press('h');
  assert.ok(await p.locator('body.immersive').count());
  await p.keyboard.press('Escape');
  await button('调整造型').click();
  await checkWidths('studio');
  assert.deepEqual(errors, []);
  assert.ok(requests.every((r) => [url, original].includes(r.split('#')[0])));
  console.log('Verified offline in Chrome. Requests:', requests);
} finally {
  await browser.close();
}
