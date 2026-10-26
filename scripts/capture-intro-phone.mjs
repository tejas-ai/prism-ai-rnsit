import { chromium } from '@playwright/test';
import { createApp } from '../server/app.mjs';
import { mkdir, writeFile } from 'node:fs/promises';

const phase = process.argv.includes('--before') ? 'before' : 'after';
const out = `artifacts/intro-phone/${phase}`;
await mkdir(out, { recursive: true });
const app = createApp({ databasePath: ':memory:', rateLimit: 100000 });
const server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const records = [];
try {
  for (const [width, height] of [[390, 844], [360, 680], [320, 568], [844, 390]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
    await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(`http://127.0.0.1:${server.address().port}/?prismIntro=1&glass=fake`);
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
    await page.getByRole('button', { name: 'Enter the PRISM AI', exact: true }).waitFor();
    await page.waitForTimeout(600);
    await page.screenshot({ path: `${out}/${width}x${height}.png` });
    const state = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth > innerWidth,
      glError: window.__PRISM_RENDERER__?.getContext().getError(),
      performance: window.__PRISM_PERF__,
      controls: [...document.querySelectorAll('.prism-intro button')].map(e => ({ label: e.getAttribute('aria-label'), ...e.getBoundingClientRect().toJSON() }))
    }));
    records.push({ width, height, errors, ...state });
    await page.close();
  }
  await writeFile(`${out}/checks.json`, JSON.stringify(records, null, 2));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
  app.locals.close();
}
