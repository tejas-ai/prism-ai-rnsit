import {chromium} from '@playwright/test';
import {mkdir,writeFile} from 'node:fs/promises';
const url=process.argv[2]||'http://127.0.0.1:4312';
const out=process.argv[3]||'artifacts/freeze-audit';await mkdir(out,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true});
try {
 const page=await browser.newPage({viewport:{width:1440,height:900}});
 await page.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{get:()=>false}));
 const errors=[],failed=[];page.on('pageerror',e=>errors.push(e.message));page.on('requestfailed',r=>failed.push({url:r.url(),error:r.failure()?.errorText}));
 const state=()=>page.evaluate(()=>({url:location.href,dialog:!!document.querySelector('[data-testid="prism-entrance"]'),rootInert:document.getElementById('root')?.inert,bodyOverflow:document.body.style.overflow,introFlag:document.documentElement.dataset.prismIntroActive,host:document.getElementById('prism-intro-root')?.outerHTML.slice(0,250),centerStack:document.elementsFromPoint(innerWidth/2,innerHeight/2).map(e=>e.tagName+'.'+e.className).slice(0,5),perf:window.__PRISM_PERF__}));
 await page.goto(url,{waitUntil:'domcontentloaded',timeout:30000});await page.waitForTimeout(3500);
 const intro=await state();await page.screenshot({path:`${out}/before-skip.png`});
 await page.getByRole('button',{name:'Skip intro',exact:true}).click({timeout:5000});await page.waitForTimeout(1800);
 const afterSkip=await state();await page.screenshot({path:`${out}/after-skip.png`});
 const link=page.locator('header a[href="/events"]').first();let navigation;
 try{await link.click({timeout:4000});await page.waitForTimeout(700);navigation=await state()}catch(e){navigation={error:e.message,state:await state()}}
 const result={url,intro,afterSkip,navigation,errors,failed};await writeFile(`${out}/diagnosis.json`,JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
} finally {await browser.close()}
