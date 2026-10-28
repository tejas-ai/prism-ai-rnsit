// Audit harness only: never changes application source, readiness or bypass logic.
// node scripts/capture-intro.mjs --quality=medium --glass=fake --cpu=1
// Add --headless for CI (not a physical-display or hardware-GPU benchmark).
import { chromium } from '@playwright/test';
import { mkdir, writeFile, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { createApp } from '../server/app.mjs';

const args = Object.fromEntries(process.argv.slice(2).map(arg => {
  const [key, ...value] = arg.replace(/^--/, '').split('=');
  return [key, value.join('=') || true];
}));
const quality = args.quality || 'medium';
const glass = args.glass || 'fake';
if (!['low', 'medium', 'high'].includes(quality) || !['real', 'fake'].includes(glass))
  throw new Error('Expected --quality=low|medium|high and --glass=real|fake.');
const cpu = Number(args.cpu || 1);
if (![1, 4].includes(cpu)) throw new Error('Expected --cpu=1|4.');
const output = resolve(args.out || `artifacts/intro-step0/${quality}-${glass}-${cpu}x`);
await mkdir(output, { recursive: true });

function installAudit({ freezeProgress }) {
  // Exercise the ordinary visitor path; production has a webdriver fast path.
  Object.defineProperty(navigator, 'webdriver', { get: () => false });
  const audit = window.__INTRO_AUDIT__ = {
    renderers: [], frames: [], callbacks: [], cadence: [], longTasks: [], gpu: [],
    errors: [], posterAt: null, posterPaintAt: null, canvasAt: null, frozenAt: null, frozen: false,
  };
  new PerformanceObserver(list => {
    for (const entry of list.getEntries()) audit.longTasks.push({ start: entry.startTime, duration: entry.duration });
  }).observe({ type: 'longtask', buffered: true });
  if (PerformanceObserver.supportedEntryTypes.includes('element')) {
    new PerformanceObserver(list => {
      for (const entry of list.getEntries()) if (entry.identifier === 'prism-poster' && !audit.posterPaintAt) audit.posterPaintAt = entry.renderTime || entry.loadTime;
    }).observe({type:'element',buffered:true});
  }
  const sampleDom = () => {
    if (audit.posterAt === null && document.querySelector('.prism-intro__poster')) audit.posterAt = performance.now();
    if (audit.canvasAt === null && document.querySelector('.prism-intro__canvas-wrap--ready')) audit.canvasAt = performance.now();
  };
  new MutationObserver(sampleDom).observe(document, { childList: true, subtree: true, attributes: true, attributeFilter: ['class'] });
  const nativeRaf = window.requestAnimationFrame.bind(window);
  let previousTimestamp;
  const cadence = timestamp => {
    if (previousTimestamp !== undefined) audit.cadence.push(timestamp - previousTimestamp);
    previousTimestamp = timestamp;
    nativeRaf(cadence);
  };
  nativeRaf(cadence);
  window.requestAnimationFrame = callback => nativeRaf(timestamp => {
    if (audit.frozen) return;
    const count = audit.frames.length;
    const start = performance.now();
    callback(timestamp);
    const duration = performance.now() - start;
    if (audit.frames.length !== count) audit.callbacks.push({ start, duration });
    const progress = Number(document.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow'));
    if (freezeProgress && progress >= freezeProgress && progress < 90) {
      audit.frozen = true;
      audit.frozenAt = { time: performance.now(), progress };
    }
  });
  let rendererValue;
  Object.defineProperty(window, '__PRISM_RENDERER__', {
    configurable: true, get: () => rendererValue,
    set(renderer) {
      rendererValue = renderer;
      if (!renderer) return;
      const gl = renderer.getContext();
      const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
      const debug = gl.getExtension('WEBGL_debug_renderer_info');
      const record = {
        createdAt: performance.now(), disposedAt: null, drawsAfterDispose: 0,
        gpuTimerSupported: Boolean(ext),
        renderer: debug ? gl.getParameter(debug.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER),
        attributes: gl.getContextAttributes(), pendingQueries: [],
      };
      const id = audit.renderers.push(record) - 1;
      const render = renderer.render;
      const dispose = renderer.dispose;
      let insideRender = false;
      renderer.render = function (...params) {
        // Three's environment preparation can re-enter renderer.render.
        // GPU time-elapsed queries cannot nest; the outer query includes this work.
        if (insideRender) return render.apply(this, params);
        if (record.disposedAt !== null) record.drawsAfterDispose++;
        for (let i = record.pendingQueries.length - 1; i >= 0; i--) {
          const pending = record.pendingQueries[i];
          if (gl.getQueryParameter(pending.query, gl.QUERY_RESULT_AVAILABLE)) {
            if (!gl.getParameter(ext.GPU_DISJOINT_EXT)) audit.gpu.push({ start: pending.start, ms: gl.getQueryParameter(pending.query, gl.QUERY_RESULT) / 1e6, rendererId: id });
            gl.deleteQuery(pending.query);
            record.pendingQueries.splice(i, 1);
          }
        }
        const query = ext && record.pendingQueries.length < 8 ? gl.createQuery() : null;
        if (query) gl.beginQuery(ext.TIME_ELAPSED_EXT, query);
        const start = performance.now();
        let result;
        insideRender = true;
        try { result = render.apply(this, params); }
        finally {
          insideRender = false;
          if (query) gl.endQuery(ext.TIME_ELAPSED_EXT);
        }
        const duration = performance.now() - start;
        if (query) {
          record.pendingQueries.push({ query, start });
        }
        const error = gl.getError();
        if (error) audit.errors.push({ time: performance.now(), code: error, rendererId: id });
        audit.frames.push({ start, duration, rendererId: id, calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, dpr: renderer.getPixelRatio(), memory: { ...renderer.info.memory } });
        return result;
      };
      renderer.dispose = function (...params) {
        record.disposedAt = performance.now();
        record.memoryBeforeDispose = { ...renderer.info.memory };
        for (const pending of record.pendingQueries) gl.deleteQuery(pending.query);
        record.pendingQueries.length = 0;
        const result = dispose.apply(this, params);
        record.memoryAfterDispose = { ...renderer.info.memory };
        return result;
      };
    },
  });
}

function stats(values) {
  const sorted = values.filter(Number.isFinite).sort((a, b) => a - b);
  const percentile = p => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] ?? null;
  return { samples: sorted.length, mean: sorted.length ? sorted.reduce((sum, x) => sum + x, 0) / sorted.length : null, p50: percentile(.5), p95: percentile(.95), max: sorted.at(-1) ?? null };
}

async function stopTrace(cdp, path) {
  const completion = new Promise(resolveDone => cdp.once('Tracing.tracingComplete', resolveDone));
  await cdp.send('Tracing.end');
  const { stream } = await completion;
  const chunks = [];
  while (true) {
    const part = await cdp.send('IO.read', { handle: stream });
    chunks.push(Buffer.from(part.data, part.base64Encoded ? 'base64' : 'utf8'));
    if (part.eof) break;
  }
  await cdp.send('IO.close', { handle: stream });
  await writeFile(path, Buffer.concat(chunks));
}

// In-memory server, no .env loading, no account provisioning, no live database.
const app = createApp({ databasePath: ':memory:', rateLimit: 100000 });
const server = await new Promise(done => { const instance = app.listen(0, '127.0.0.1', () => done(instance)); });
const base = `http://127.0.0.1:${server.address().port}`;
let browser;
try {
  // This requests the low-power adapter; verify the actual adapter in summary.json.
  // It does not change Windows preferences and does not guarantee an iGPU selection.
  browser = await chromium.launch({ channel: args.channel || 'chrome', headless: Boolean(args.headless), args: args.integrated ? ['--force-low-power-gpu'] : [] });
  const browserCdp = await browser.newBrowserCDPSession();
  const system = await browserCdp.send('SystemInfo.getInfo');
  // Avoid persisting command lines/profile locations; GPU metadata is sufficient.
  const results = { createdAt: new Date().toISOString(), quality, glass, cpuThrottle: cpu, headless: Boolean(args.headless), requestedLowPowerGpu: Boolean(args.integrated), browser: browser.version(), gpu: system.gpu, buildSha256: createHash('sha256').update(await readFile('dist/index.html')).digest('hex'), runs: [] };
  const viewports = [
    { name: 'desktop', width: 1440, height: 900 },
    { name: 'tablet', width: 768, height: 1024 },
    { name: 'mobile', width: 390, height: 844 },
  ].filter(viewport => !args.viewport || viewport.name === args.viewport);
  for (const viewport of viewports) {
    const context = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1, isMobile: viewport.name !== 'desktop', hasTouch: viewport.name !== 'desktop' });
    await context.addInitScript(installAudit, { freezeProgress: null });
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    const errors = [];
    let consoleErrorCount = 0;
    page.on('console', message => { if (message.type() === 'error' || message.type() === 'warning') { consoleErrorCount++; if (errors.length < 25) errors.push(message.text()); } });
    page.on('pageerror', error => errors.push(error.message));
    await cdp.send('Tracing.start', { categories: 'devtools.timeline,v8,blink.user_timing,gpu,disabled-by-default-gpu.service,disabled-by-default-devtools.timeline.frame', transferMode: 'ReturnAsStream' });
    const processBefore = await browserCdp.send('SystemInfo.getProcessInfo');
    await page.goto(`${base}/?prismIntro=1&quality=${quality}&glass=${glass}`, { waitUntil: 'domcontentloaded' });
    await page.waitForTimeout(6000);
    await page.screenshot({ path: resolve(output, `${viewport.name}-ready.png`) });
    const beforeExit = await page.evaluate(() => {
      const a = window.__INTRO_AUDIT__;
      return { ...a, renderers: a.renderers.map(({ pendingQueries, ...record }) => record), reported: window.__PRISM_PERF__, progress: document.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow'), readyVisible: document.querySelector('.prism-intro__cta--ready') !== null };
    });
    const processAfter = await browserCdp.send('SystemInfo.getProcessInfo');
    await page.getByRole('button', { name: /Skip intro/i }).click();
    await page.waitForTimeout(1200);
    const afterExit = await page.evaluate(() => ({ dialogPresent: Boolean(document.querySelector('.prism-intro')), renderers: window.__INTRO_AUDIT__.renderers.map(({ pendingQueries, ...record }) => record), frameCount: window.__INTRO_AUDIT__.frames.length }));
    await stopTrace(cdp, resolve(output, `${viewport.name}-performance.trace.json`));
    const gpuProcesses = processAfter.processInfo.filter(p => p.type === 'GPU').map(p => ({ id: p.id, cpuSeconds: p.cpuTime - (processBefore.processInfo.find(b => b.id === p.id)?.cpuTime || p.cpuTime) }));
    const paint = await page.evaluate(() => performance.getEntriesByType('paint').map(e => ({ name: e.name, start: e.startTime })));
    const steadyFrames = beforeExit.frames.filter(frame => frame.start > 1500 && frame.start < 5500);
    const summary = {
      viewport, posterDomAtMs: beforeExit.posterAt, posterPaintAtMs: beforeExit.posterPaintAt, liveCanvasClassAtMs: beforeExit.canvasAt,
      paint,
      rendererCreations: beforeExit.renderers.length,
      renderCpuMs: stats(beforeExit.frames.map(f => f.duration)),
      sceneRafWorkMs: stats(beforeExit.callbacks.map(f => f.duration)),
      steadySceneRafWorkMs: stats(beforeExit.callbacks.filter(f => f.start > 3000).map(f => f.duration)),
      gpuMs: stats(beforeExit.gpu.map(f => f.ms)),
      displayCadenceMs: stats(beforeExit.cadence),
      longTasksFirst3s: beforeExit.longTasks.filter(t => t.start < 3000),
      longTasksAfterFirstPaint: beforeExit.longTasks.filter(t => t.start > (paint.find(entry => entry.name === 'first-paint')?.start || 0)),
      measuredSteadyRendersPerSecond: steadyFrames.length > 1 ? 1000 * (steadyFrames.length - 1) / (steadyFrames.at(-1).start - steadyFrames[0].start) : null,
      rendererInfoLast: beforeExit.frames.at(-1), gpuProcessesCpuTime: gpuProcesses,
      consoleErrorCount, errors, webglErrors: beforeExit.errors, afterExit,
    };
    await writeFile(resolve(output, `${viewport.name}-raw.json`), JSON.stringify({ beforeExit, summary }, null, 2));
    results.runs.push(summary);
    await context.close();

    // Separate deterministic loading-state capture; never included in timing metrics.
    if (!args['skip-progress']) {
      const stillContext = await browser.newContext({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1, isMobile: viewport.name !== 'desktop', hasTouch: viewport.name !== 'desktop' });
      await stillContext.addInitScript(installAudit, { freezeProgress: 35 });
      const still = await stillContext.newPage();
      await still.goto(`${base}/?prismIntro=1&quality=${quality}&glass=${glass}`);
      try { await still.waitForFunction(() => window.__INTRO_AUDIT__.frozen, null, { timeout: 15000, polling: 50 }); } catch { /* Record actual state instead of inventing 37%. */ }
      await still.screenshot({ path: resolve(output, `${viewport.name}-loading.png`) });
      summary.loadingCapture = await still.evaluate(() => ({ requestedProgress: 37, actualProgress: document.querySelector('[role="progressbar"]')?.getAttribute('aria-valuenow'), frozenAt: window.__INTRO_AUDIT__.frozenAt, canvasReady: Boolean(document.querySelector('.prism-intro__canvas-wrap--ready')) }));
      await stillContext.close();
    }
    await writeFile(resolve(output, 'summary.json'), JSON.stringify(results, null, 2));
    console.log(JSON.stringify({ viewport: viewport.name, renderers: summary.rendererCreations, sceneCpu: summary.sceneRafWorkMs, gpu: summary.gpuMs, longTasks: summary.longTasksFirst3s.length, errors: summary.consoleErrorCount }));
  }
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
  app.locals.close();
}
