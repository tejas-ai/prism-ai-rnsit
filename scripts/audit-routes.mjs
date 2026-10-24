import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';

const paths = ['/', '/about', '/events', '/projects', '/learn', '/promptverse', '/roadmaps', '/community', '/tools', '/announcements', '/recruitment', '/news', '/gallery', '/playground', '/leaderboard', '/admin', '/profile', '/events/agentic-ai-lab', '/projects/campus-copilot'];
const state = JSON.parse(readFileSync('.local-preview/public.json', 'utf8').replace(/^\uFEFF/, ''));
const base = process.env.PRISM_AUDIT_BASE_URL || state.url;
const browser = await chromium.launch({ channel: 'msedge' });
const results = [];
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, reducedMotion: 'reduce' });
  await context.route('**/api/analytics', route => route.fulfill({ json: { success: true } }));
  const page = await context.newPage();
  let errors = [];
  let badAssets = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
  page.on('response', response => { if (response.url().includes('/assets/') && (response.status() >= 400 || (response.url().endsWith('.js') && response.headers()['content-type']?.includes('text/html')))) badAssets.push({ url: response.url(), status: response.status(), contentType: response.headers()['content-type'] }); });
  for (const path of paths) {
    errors = []; badAssets = [];
    try {
      const response = await page.goto(base + path, { waitUntil: 'networkidle', timeout: 25000 });
      await page.locator('h1').first().waitFor({ timeout: 10000 });
      const heading = await page.locator('h1').first().innerText();
      results.push({ path, httpStatus: response.status(), heading, fallback: heading.includes('small detour'), errors: [...errors], badAssets: [...badAssets] });
    } catch (error) { results.push({ path, failure: error.message, errors: [...errors], badAssets: [...badAssets] }); }
  }
  const missing = await context.request.get(base + '/assets/prism-audit-missing-chunk.js');
  const missingAsset = { status: missing.status(), contentType: missing.headers()['content-type'], bodyPrefix: (await missing.text()).slice(0, 60) };
  let simulation;
  if (process.env.PRISM_SIMULATE_STALE_CHUNK === '1') {
    const stale = await browser.newContext();
    await stale.route('**/assets/PlatformPages-*.js', route => route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><html><body>SPA fallback returned for a missing versioned module</body></html>' }));
    const stalePage = await stale.newPage();
    const evidence = [];
    stalePage.on('pageerror', error => evidence.push(error.message));
    stalePage.on('console', message => { if (message.type() === 'error') evidence.push(message.text()); });
    await stalePage.goto(base + '/events', { waitUntil: 'networkidle', timeout: 25000 });
    await stalePage.locator('h1').waitFor();
    simulation = { heading: await stalePage.locator('h1').innerText(), consoleEvidence: evidence };
    await stale.close();
  }
  const report = { at: new Date().toISOString(), base, routes: results, missingAsset, staleModuleSimulation: simulation };
  mkdirSync('artifacts', { recursive: true });
  const destination = process.env.PRISM_AUDIT_REPORT || 'artifacts/master-route-baseline.json';
  writeFileSync(destination, JSON.stringify(report, null, 2));
  console.log(JSON.stringify({ base, checked: results.length, failed: results.filter(row => row.failure || row.fallback || row.errors.length), missingAsset, staleModuleSimulation: simulation, report: destination }, null, 2));
} finally { await browser.close(); }
