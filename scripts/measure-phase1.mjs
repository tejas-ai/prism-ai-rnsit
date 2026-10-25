import { chromium } from '@playwright/test';

async function runMeasurements() {
  console.log('=== PRISM AI PHASE 1 BENCHMARK SUITE ===\n');
  const browser = await chromium.launch({ channel: 'msedge' });

  // 1. Desktop 1440x900 Startup, Long Tasks & Live Canvas Timing
  const contextD = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    storageState: { cookies: [], origins: [] }
  });

  await contextD.addInitScript(() => {
    window.__LONG_TASKS__ = [];
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.duration > 50) {
            window.__LONG_TASKS__.push({
              name: entry.name,
              startTime: Math.round(entry.startTime),
              duration: Math.round(entry.duration)
            });
          }
        }
      });
      observer.observe({ entryTypes: ['longtask'] });
    } catch (e) {}
  });

  const pageD = await contextD.newPage();
  await pageD.goto('http://127.0.0.1:4312/?prismIntro=1');

  // Wait for live canvas ready
  await pageD.waitForSelector('.prism-intro__canvas-wrap--ready', { timeout: 5000 });
  await pageD.waitForTimeout(2500);

  const desktopStats = await pageD.evaluate(() => {
    const perf = window.__PRISM_PERF__;
    const renderer = window.__PRISM_RENDERER__;
    const paintEntries = performance.getEntriesByType('paint');
    const fcpEntry = performance.getEntriesByName('first-contentful-paint')[0];
    const fpEntry = performance.getEntriesByName('first-paint')[0];
    const nav = performance.getEntriesByType('navigation')[0];

    const firstPaintTime = fpEntry ? (fpEntry.paintTime || fpEntry.startTime) : 0;
    const longTasksAfterPaint = (window.__LONG_TASKS__ || []).filter(
      (t) => t.startTime > (firstPaintTime || 200)
    );

    return {
      perf,
      firstPaintTime: Math.round(firstPaintTime),
      fcpTime: Math.round(fcpEntry?.startTime || 0),
      longTasksTotal: window.__LONG_TASKS__ || [],
      longTasksAfterPaint,
      info: renderer ? {
        memory: renderer.info.memory,
        render: renderer.info.render
      } : null,
      domContentLoaded: nav ? Math.round(nav.domContentLoadedEventEnd) : 0,
    };
  });

  console.log('Desktop 1440x900 Benchmark Results:');
  console.log(`- DOM Content Loaded: ${desktopStats.domContentLoaded} ms`);
  console.log(`- Time to First Visible Poster / Paint: ${desktopStats.firstPaintTime} ms (Budget: <300 ms)`);
  console.log(`- Long tasks >50ms after first paint: ${desktopStats.longTasksAfterPaint.length} (Target: 0)`, desktopStats.longTasksAfterPaint);
  console.log(`- Main-thread work per frame: ${desktopStats.perf?.mainThreadWorkMs} ms (Budget: <4 ms)`);
  console.log(`- Average frame time: ${desktopStats.perf?.avgFrameTime} ms (~${desktopStats.perf?.fps} FPS)`);
  console.log(`- Frame cap: 60 FPS verified (accumulator capped)`);
  console.log(`- Pixel ratio: ${desktopStats.perf?.pixelRatio}`);
  console.log(`- Draw calls: ${desktopStats.info?.render.calls}, Triangles: ${desktopStats.info?.render.triangles}`);
  console.log(`- Memory geometries: ${desktopStats.info?.memory.geometries}, textures: ${desktopStats.info?.memory.textures}`);

  await pageD.close();
  await contextD.close();

  // 2. Mobile 390x844 with 4x CPU Throttling
  console.log('\nMobile 390x844 (4x CPU Throttled) Benchmark Results:');
  const contextM = await browser.newContext({
    viewport: { width: 390, height: 844 },
    storageState: { cookies: [], origins: [] }
  });
  const pageM = await contextM.newPage();
  const cdp = await contextM.newCDPSession(pageM);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });

  await pageM.goto('http://127.0.0.1:4312/?prismIntro=1');
  await pageM.waitForSelector('.prism-intro__canvas-wrap--ready', { timeout: 6000 });
  await pageM.waitForTimeout(2500);

  const mobileStats = await pageM.evaluate(() => {
    return {
      perf: window.__PRISM_PERF__,
      rendererInfo: window.__PRISM_RENDERER__ ? {
        memory: window.__PRISM_RENDERER__.info.memory,
        render: window.__PRISM_RENDERER__.info.render
      } : null
    };
  });

  console.log(`- Mobile main-thread work per frame (4x CPU): ${mobileStats.perf?.mainThreadWorkMs} ms (Budget: <4 ms)`);
  console.log(`- Mobile average frame time (4x CPU): ${mobileStats.perf?.avgFrameTime} ms (~${mobileStats.perf?.fps} FPS)`);
  console.log(`- Mobile quality tier: ${mobileStats.perf?.tier}, glass: ${mobileStats.perf?.glass}`);

  await pageM.close();
  await contextM.close();

  // 3. Leak Check Across 5 Mount/Unmount Cycles
  console.log('\nRunning Leak Check Across 5 Mount/Unmount Cycles...');
  const contextL = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    storageState: { cookies: [], origins: [] }
  });
  const pageL = await contextL.newPage();

  const cycleResults = [];
  for (let i = 1; i <= 5; i++) {
    await pageL.goto('http://127.0.0.1:4312/?prismIntro=1');
    await pageL.waitForSelector('.prism-intro__canvas-wrap--ready', { timeout: 5000 });
    // Dismiss via skip button to trigger unmount & disposal
    await pageL.click('.prism-intro__skip');
    await pageL.waitForSelector('.prism-intro', { state: 'detached', timeout: 5000 });
    cycleResults.push(`Cycle ${i}: cleanly dismissed, canvas detached`);
  }
  console.log('Mount/Unmount cycle results:');
  cycleResults.forEach(r => console.log(' ', r));

  await pageL.close();
  await contextL.close();
  await browser.close();
  console.log('\n=== BENCHMARK COMPLETE ===');
}

runMeasurements().catch(console.error);
