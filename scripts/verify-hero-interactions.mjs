import { chromium, expect } from '@playwright/test';
import { createApp } from '../server/app.mjs';
import { mkdir, writeFile } from 'node:fs/promises';

const app = createApp({ databasePath: ':memory:', rateLimit: 100000 });
const server = await new Promise(resolve => { const s = app.listen(0, '127.0.0.1', () => resolve(s)); });
const url = `http://127.0.0.1:${server.address().port}`;
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const evidence = [];
try {
  for (const mobile of [false, true]) {
    const page = await browser.newPage({ viewport: mobile ? {width:390,height:844} : {width:1440,height:900}, isMobile:mobile,hasTouch:mobile });
    const errors = [], videos = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('request', r => { if(r.url().endsWith('.mp4')) videos.push(r.url()); });
    await page.addInitScript(() => localStorage.setItem('prism:intro:automated-test-bypass:v2','1'));
    await page.emulateMedia({reducedMotion:'reduce'});
    await page.goto(url);
    await expect(page.locator('.hero-landscape img')).toBeVisible();
    await page.waitForTimeout(500);
    expect(videos).toEqual([]);
    await page.emulateMedia({reducedMotion:'no-preference'});
    await expect.poll(()=>page.locator('.hero video').evaluate(v=>v.currentTime)).toBeGreaterThan(.1);
    await page.evaluate(()=>window.scrollTo({top:1800,behavior:'instant'}));
    await expect.poll(()=>page.locator('.hero video').evaluate(v=>v.paused)).toBe(true);
    await page.evaluate(()=>window.scrollTo({top:0,behavior:'instant'}));
    await expect.poll(()=>page.locator('.hero video').evaluate(v=>v.paused)).toBe(false);
    if (mobile) {
      for (const height of [640,932,844]) {
        await page.setViewportSize({width:390,height});
        const box = await page.locator('.hero-affiliation').boundingBox();
        expect(box.y+box.height).toBeLessThanOrEqual(height);
      }
    } else {
      await page.mouse.move(1300,500);
      await expect.poll(()=>page.locator('.hero').evaluate(e=>parseFloat(e.style.getPropertyValue('--hero-light-x')))).toBeGreaterThan(70);
      await page.waitForTimeout(1600);
      const light=await page.locator('.hero').getAttribute('style');
      await page.waitForTimeout(100);
      expect(await page.locator('.hero').getAttribute('style')).toBe(light);
    }
    await page.getByRole('button',{name:'Search PRISM AI',exact:true}).click();
    await expect(page.getByRole('dialog',{name:'FOLLOW YOUR CURIOSITY'})).toBeVisible();
    await page.getByLabel('Search the platform').fill('Events');
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'Open menu',exact:true}).click();
    await expect(page.getByRole('dialog',{name:'EXPLORE YOUR PRISM'})).toBeVisible();
    await page.keyboard.press('Escape');
    await page.getByRole('button',{name:'Ask PRISM — open club guide',exact:true}).click();
    await expect(page.getByRole('dialog',{name:'PRISM club guide'})).toBeVisible();
    await page.getByRole('button',{name:'Close club guide'}).click();
    await page.getByRole('button',{name:'Join the community',exact:true}).click();
    await page.getByLabel('Your name',{exact:true}).fill('Refinement QA');
    await page.getByLabel('Email address',{exact:true}).fill(`refine-${mobile}-${Date.now()}@example.test`);
    await page.getByLabel('Password',{exact:true}).fill('local-disposable-test-password!');
    await page.getByRole('button',{name:'Let’s explore'}).click();
    await expect(page.getByRole('link',{name:'My space',exact:true})).toBeVisible();
    if(mobile) await page.setViewportSize({width:320,height:640});
    const fits = await page.locator('.header-inner').evaluate(el=>Array.from(el.querySelectorAll('button,a')).filter(e=>e.getBoundingClientRect().width).every(e=>{const r=e.getBoundingClientRect();return r.left>=0&&r.right<=innerWidth;}));
    expect(fits).toBe(true);
    await page.getByRole('link',{name:'My space',exact:true}).click();
    await expect(page).toHaveURL(/\/profile$/);
    expect(errors).toEqual([]);
    evidence.push({mobile,reducedMotionNoVideo:true,offscreenPause:true,viewportResize:true,search:true,menu:true,assistant:true,registrationAndProfile:true,headerFits:true,errors});
    await page.close();
  }
  await mkdir('artifacts/hero-refinement',{recursive:true});
  await writeFile('artifacts/hero-refinement/interactions.json',JSON.stringify(evidence,null,2));
  console.log(JSON.stringify(evidence));
} finally { await browser.close(); await new Promise(r=>server.close(r)); app.locals.close(); }
