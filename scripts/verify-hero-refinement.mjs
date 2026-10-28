import { chromium } from '@playwright/test';
import { createApp } from '../server/app.mjs';
import { mkdir, writeFile } from 'node:fs/promises';

const phase = process.argv[2] || 'after';
const directory = `artifacts/hero-refinement/${phase}`;
await mkdir(directory, { recursive: true });
const app = createApp({ databasePath: ':memory:', rateLimit: 100000 });
const server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const results = [];
try {
  for (const [width, height] of [[320,640],[375,812],[390,844],[430,932],[600,900],[768,1024],[900,800],[1024,768],[1200,800],[1440,900],[1920,1080],[1440,720]]) {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: width < 701, hasTouch: width < 701 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(() => localStorage.setItem('prism:intro:automated-test-bypass:v2', '1'));
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.locator('.hero').waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1000);
    await page.locator('.hero video').evaluate(async v => {
      v.pause();
      if (v.readyState >= 2) { v.currentTime = 2; await new Promise(r => v.addEventListener('seeked', r, { once: true })); }
    });
    await page.screenshot({ path: `${directory}/${width}x${height}.png` });
    const geometry = await page.evaluate(() => {
      const rect = selector => { const r = document.querySelector(selector).getBoundingClientRect(); return { x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom }; };
      const a = rect('.hero-affiliation'), b = rect('.chat-launcher');
      return { overflow: document.documentElement.scrollWidth > innerWidth, hero:rect('.hero'), heading:rect('.hero h1'), actions:rect('.hero-actions'), affiliation:a, assistant:b,
        collision: a.x < b.right && a.right > b.x && a.y < b.bottom && a.bottom > b.y,
        header: { ...rect('.site-header'), backdrop:getComputedStyle(document.querySelector('.site-header')).backdropFilter } };
    });
    await page.mouse.move(width * .8, height * .6);
    await page.waitForTimeout(300);
    const light = await page.locator('.hero').evaluate(el => el.style.getPropertyValue('--hero-light-x'));
    await page.evaluate(() => window.scrollTo(0, innerHeight * .45));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `${directory}/${width}x${height}-scroll.png` });
    results.push({ width,height,...geometry,light,errors });
    await page.close();
  }
  await writeFile(`${directory}/results.json`, JSON.stringify(results,null,2));
  console.log(JSON.stringify(results.map(({width,height,overflow,collision,actions,hero,errors})=>({width,height,overflow,collision,ctaBottom:actions.bottom,heroBottom:hero.bottom,errors})),null,2));
} finally {
  await browser.close();
  await new Promise(resolve => server.close(resolve));
  app.locals.close();
}
