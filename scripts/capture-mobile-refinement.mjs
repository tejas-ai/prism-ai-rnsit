import { chromium } from '@playwright/test';
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs';
const base=JSON.parse(readFileSync('.local-preview/public.json','utf8').replace(/^\uFEFF/, '')).url;
const phase=process.env.PRISM_PHASE || 'before';
const dir=`artifacts/stabilization/mobile-refinement-${phase}`;
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'msedge'});
try {
 const page=await browser.newPage({viewport:{width:390,height:844},isMobile:true,deviceScaleFactor:1,reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/api/analytics',r=>r.fulfill({json:{success:true}}));
 await page.goto(base,{waitUntil:'networkidle'});
 await page.evaluate(()=>document.fonts.ready);
 await page.getByRole('button',{name:'Open menu'}).click();
 await page.getByRole('dialog').screenshot({path:`${dir}/menu.png`});
 await page.keyboard.press('Escape');
 await page.locator('.projects-preview').evaluate(e=>window.scrollTo({top:e.getBoundingClientRect().top+scrollY-94,behavior:'instant'}));
 await page.screenshot({path:`${dir}/projects.png`});
 await page.locator('footer.site-footer').screenshot({path:`${dir}/footer.png`});
 await page.locator('.projects-preview').evaluate(e=>window.scrollTo({top:e.getBoundingClientRect().top+scrollY-94,behavior:'instant'}));
 await page.getByRole('button',{name:'Next project'}).click();
 await page.screenshot({path:`${dir}/projects-second.png`});
 const summary={at:new Date().toISOString(),base,errors,adminLinks:await page.locator('a[href="/admin"]').count(),viewport:{width:390,height:844},files:['menu.png','projects.png','projects-second.png','footer.png']};
 writeFileSync(`${dir}/manifest.json`,JSON.stringify(summary,null,2));console.log(summary);
} finally {await browser.close();}
