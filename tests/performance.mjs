// Run after npm run build with node tests/performance.mjs.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';

const url = new URL('../index.html#100', import.meta.url).href;
const output = new URL('../output/playwright/', import.meta.url);
const viewport = { width: 1920, height: 1080 };
const duration = 28000; // one complete signal cycle in addition to warmup

// Optional, device-wide samples. A low-power clock can make the lighter
// workload take longer per frame even though the refresh rate stays steady.
function monitor() {
  if (process.env.LOT_GPU !== 'nvidia') return () => null;
  const rows = [];
  const child = spawn(
    'nvidia-smi',
    [
      '--id=0',
      '--query-gpu=clocks.current.graphics,utilization.gpu,power.draw',
      '--format=csv,noheader,nounits',
      '-lms',
      '500',
    ],
    { windowsHide: true },
  );
  child.on('error', () => {});
  let pending = '';
  child.stdout.on('data', (chunk) => {
    const lines = (pending + chunk).split('\n');
    pending = lines.pop();
    for (const l of lines) {
      const values = l.split(',').map(Number);
      if (values.length === 3 && values.every(Number.isFinite)) rows.push(values);
    }
  });
  return () => {
    child.kill();
    // Ignore warmup and the first utilization sample, which spans earlier work.
    const data = rows.slice(4, Math.floor((duration + 1200) / 500));
    if (!data.length) return null;
    const mean = (i) => +(data.reduce((sum, r) => sum + r[i], 0) / data.length).toFixed(1);
    return {
      samples: data.length,
      meanClockMHz: mean(0),
      meanUtilizationPct: mean(1),
      meanPowerW: mean(2),
    };
  };
}

// Install before Three.js caches WebGL methods. Track framebuffer bindings
// locally to avoid a synchronous GPU state query on every draw.
function instrument() {
  const proto = WebGL2RenderingContext.prototype;
  const contexts = new Map();
  let gl, timer, frames, frame, batches;
  function state(context) {
    if (!contexts.has(context)) contexts.set(context, { offscreen: false, calls: 0 });
    return contexts.get(context);
  }
  const bind = proto.bindFramebuffer;
  proto.bindFramebuffer = function (target, fb) {
    if (target !== this.READ_FRAMEBUFFER) state(this).offscreen = !!fb;
    return bind.call(this, target, fb);
  };
  for (const method of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
    const original = proto[method];
    const countAt = method.includes('Elements') ? 1 : 2;
    const instanced = method.endsWith('Instanced');
    proto[method] = function (mode) {
      const info = state(this);
      info.calls++;
      // Include offscreen-only passes and any instanced work outside rAF.
      if (frames && this === gl && method === 'drawElementsInstanced') {
        const [, count, type, offset, instances] = arguments;
        const id = [mode, count, type, offset, instances, info.offscreen].join('/');
        let batch = batches.get(id);
        if (!batch) {
          batch = { mode, count, type, offset, instances, offscreen: info.offscreen, calls: 0 };
          batches.set(id, batch);
        }
        batch.calls++;
      }
      if (frame && this === gl) {
        const count = arguments[countAt];
        const instances = instanced ? arguments[arguments.length - 1] : 1;
        const triangles =
          mode === this.TRIANGLES
            ? Math.floor(count / 3)
            : mode === this.TRIANGLE_FAN || mode === this.TRIANGLE_STRIP
              ? Math.max(0, count - 2)
              : 0;
        frame[method]++;
        frame.calls++;
        frame.tris += triangles * instances;
        if (!info.offscreen) {
          frame.mainCalls++;
          frame.mainTris += triangles * instances;
        }
        if (instanced) {
          frame.instances += instances;
          frame.instancedTris += triangles * instances;
        }
      }
      return original.apply(this, arguments);
    };
  }

  // Group callbacks sharing a presentation timestamp. Only count timestamps
  // with an actual draw to the default framebuffer toward the frame rate.
  const raf = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = (callback) =>
    raf((t) => {
      if (!frames) return callback(t);
      if (frames.at(-1)?.t !== t) {
        frames.push({
          t,
          calls: 0,
          tris: 0,
          mainCalls: 0,
          mainTris: 0,
          instances: 0,
          instancedTris: 0,
          drawElements: 0,
          drawArrays: 0,
          drawElementsInstanced: 0,
          drawArraysInstanced: 0,
          queries: [],
        });
      }
      frame = frames.at(-1);
      const query = timer && gl.createQuery();
      if (query) {
        frame.queries.push(query);
        gl.beginQuery(timer.TIME_ELAPSED_EXT, query);
      }
      try {
        callback(t);
      } finally {
        if (query) gl.endQuery(timer.TIME_ELAPSED_EXT);
        frame = null;
      }
    });
  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
  const nextFrame = () => new Promise(raf);

  async function readTimers(samples) {
    if (!timer) return { disjoint: null, gpuMs: [] };
    const pending = samples.flatMap((s) => s.queries);
    const deadline = performance.now() + 2500;
    const available = (q) => gl.getQueryParameter(q, gl.QUERY_RESULT_AVAILABLE);
    try {
      // Wait outside the timed interval. A disjoint invalidates the whole batch.
      while (pending.length && !available(pending.at(-1)) && performance.now() < deadline) {
        await sleep(25);
      }
      const gpuMs = [];
      for (const s of samples) {
        if (!s.mainCalls || !s.queries.length || !s.queries.every(available)) continue;
        const ns = s.queries.reduce((sum, q) => sum + gl.getQueryParameter(q, gl.QUERY_RESULT), 0);
        if (ns > 0 && Number.isFinite(ns)) gpuMs.push(ns / 1e6);
      }
      const disjoint = gl.getParameter(timer.GPU_DISJOINT_EXT);
      return { disjoint, gpuMs: disjoint ? [] : gpuMs };
    } finally {
      for (const q of pending) gl.deleteQuery(q);
    }
  }
  window.lotBenchmark = {
    async setup() {
      await sleep(1200);
      const area = (context) => context.canvas.clientWidth * context.canvas.clientHeight;
      gl = [...contexts.keys()]
        .filter((c) => state(c).calls && area(c) > 0)
        .sort((a, b) => area(b) - area(a))[0];
      if (!gl || gl.isContextLost()) throw Error('No visible WebGL2 renderer');
      timer = gl.getExtension('EXT_disjoint_timer_query_webgl2');
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      return {
        canvasId: gl.canvas.id,
        canvas: [gl.drawingBufferWidth, gl.drawingBufferHeight],
        renderer: gl.getParameter(debug ? debug.UNMASKED_RENDERER_WEBGL : gl.RENDERER),
        timerAvailable: !!timer,
        lotStats: document.getElementById('lotStats').textContent.trim(),
      };
    },
    async idle() {
      const before = state(gl).calls;
      const start = performance.now();
      await sleep(1100);
      return { idleMs: performance.now() - start, idleDrawCalls: state(gl).calls - before };
    },
    async measure(ms) {
      await sleep(1200); // warm shaders, buffers and moving vehicles
      if (timer) gl.getParameter(timer.GPU_DISJOINT_EXT); // clear previous interval
      batches = new Map();
      frames = [];
      const start = performance.now();
      await sleep(ms);
      const elapsedMs = performance.now() - start;
      const samples = frames;
      frames = null;
      const { disjoint, gpuMs } = await readTimers(samples);
      if (gl.isContextLost()) throw Error('WebGL2 context lost during benchmark');
      return {
        elapsedMs,
        disjoint,
        gpuMs,
        indexedBatches: [...batches.values()],
        rendered: samples.filter((s) => s.mainCalls).map(({ queries, ...s }) => s),
      };
    },
    async settle() {
      await nextFrame();
      await nextFrame();
      await sleep(1200);
    },
  };
}

function percentile(values, p) {
  if (!values.length) return null;
  const sorted = values.slice().sort((a, b) => a - b);
  return +sorted[Math.ceil(sorted.length * p) - 1].toFixed(3);
}
function summary({ elapsedMs, rendered, disjoint, gpuMs, indexedBatches }) {
  assert.ok(rendered.length, 'No onscreen WebGL2 frames in traffic');
  const intervals = rendered.slice(1).map((s, i) => s.t - rendered[i].t);
  const counters = {};
  for (const key of Object.keys(rendered[0])) {
    if (key === 't') continue;
    const values = rendered.map((s) => s[key]);
    counters[key] = {
      total: values.reduce((sum, n) => sum + n, 0),
      min: Math.min(...values),
      median: percentile(values, 0.5),
      max: Math.max(...values),
    };
  }
  return {
    elapsedMs: +elapsedMs.toFixed(1),
    frames: rendered.length,
    fps: +((rendered.length * 1000) / elapsedMs).toFixed(2),
    frameMs: percentile(intervals, 0.5),
    p95ms: percentile(intervals, 0.95),
    drawCalls: counters.calls.median,
    triangles: counters.tris.median,
    drawElementsInstanced: counters.drawElementsInstanced.median,
    totalDrawElementsInstanced: indexedBatches.reduce((sum, b) => sum + b.calls, 0),
    gpuSamples: gpuMs.length,
    gpuMs: percentile(gpuMs, 0.5),
    gpu95ms: percentile(gpuMs, 0.95),
    disjoint,
    counters,
    indexedBatches,
  };
}

await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL || 'chrome' });
const report = { url, browser: browser.version(), viewport, offline: true, duration, rows: [], errors: [] };
try {
  const page = await browser.newPage({ viewport, deviceScaleFactor: 1, offline: true });
  page.setDefaultTimeout(120000);
  page.on('pageerror', (e) => report.errors.push(e.message));
  await page.addInitScript(instrument);
  await page.goto(url);
  const ready = () => page.locator('#lotStats[data-ready="true"]').waitFor({ state: 'attached' });
  const select = page.locator('#quality');
  const stress = page.locator('#stress');
  const testing = async () => (await stress.getAttribute('aria-pressed')) === 'true';
  async function runTraffic(on) {
    if ((await testing()) !== on) await stress.click();
    await page.locator('#stress[aria-pressed="' + on + '"]').waitFor({ state: 'attached' });
  }
  await ready();
  for (const [quality, altitude] of [
    ['auto', 92],
    ['auto', 42],
    ['auto', 6],
    ['full', 92],
  ]) {
    await runTraffic(false);
    if ((await select.inputValue()) !== quality) await select.selectOption(quality);
    await ready();
    await page.locator('#altitude').evaluate((el, v) => {
      el.value = v;
      el.dispatchEvent(new Event('input'));
    }, altitude);
    const info = await page.evaluate(() => window.lotBenchmark.setup());
    await ready();
    assert.equal(await select.inputValue(), quality);
    await runTraffic(true);
    const stopMonitor = monitor();
    let sample, device;
    try {
      sample = await page.evaluate((ms) => window.lotBenchmark.measure(ms), duration);
    } finally {
      device = stopMonitor();
    }
    assert.ok(await testing(), 'Traffic test stopped before the sample completed');
    await runTraffic(false);
    await page.evaluate(() => window.lotBenchmark.settle());
    const idle = await page.evaluate(() => window.lotBenchmark.idle());
    const view = await page.evaluate(() => {
      const val = (id) => Number(document.getElementById(id).innerText);
      return { inView: val('inView'), lod: [val('lod0'), val('lod1'), val('lod2')] };
    });
    assert.equal(
      view.lod.reduce((a, b) => a + b, 0),
      100,
    );
    if (altitude === 92) assert.equal(view.inView, 100);
    const through = Number(await page.locator('#through').innerText());
    assert.ok(through >= 100, 'Expected all approaches to run for one cycle');
    const row = { quality, altitude, through, view, device, ...info, ...summary(sample), ...idle };
    report.rows.push(row);
    const { indexedBatches, counters, ...headline } = row;
    console.log(JSON.stringify(headline));
    assert.equal(row.idleDrawCalls, 0, quality + ' continued drawing while parked');
    assert.ok(
      sample.rendered.every((frame) => frame.instancedTris > 0 && frame.instances > 0),
      quality + ' rendered a traffic frame without instanced triangles',
    );
    if (quality === 'auto' && altitude === 6) {
      await page.mouse.move(4, 4);
      await page.screenshot({ path: fileURLToPath(new URL('lod-road.png', output)) });
    }
    if (quality === 'auto' && altitude === 92) {
      await page.mouse.move(4, 4);
      await page.screenshot({ path: fileURLToPath(new URL('overview.png', output)) });
      await page.locator('#detail').click();
      await page.mouse.move(4, 4);
      await page.waitForTimeout(200);
      await page.screenshot({ path: fileURLToPath(new URL('intersection.png', output)) });
      await page.locator('#lotHome').click();
    }
  }
  assert.deepEqual(report.errors, []);
} finally {
  await browser.close();
  await writeFile(new URL('performance.json', output), JSON.stringify(report, null, 2) + '\n');
}
