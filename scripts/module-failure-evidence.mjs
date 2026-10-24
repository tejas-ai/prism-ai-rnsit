import { chromium } from '@playwright/test';
import { createApp } from '../server/app.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const phase=process.env.PRISM_PHASE||'before';
const dir=`artifacts/stabilization/${phase}`;mkdirSync(dir,{recursive:true});
const app=createApp({seed:true,rateLimit:100000});const server=app.listen(0,'127.0.0.1');await new Promise(r=>server.once('listening',r));
const browser=await chromium.launch({channel:'msedge'});
const page=await browser.newPage({viewport:{width:1440,height:1000}});const errors=[];let intercepted=0;
page.on('console',m=>{if(m.type()==='error')errors.push(m.text());});page.on('pageerror',e=>errors.push(e.stack));
await page.route('**/assets/PlatformPages-*.js',route=>{intercepted++;return intercepted===1?route.abort('connectionclosed'):route.continue();});
try {
 await page.goto(`http://127.0.0.1:${server.address().port}/events`);
 await page.waitForTimeout(2500);
 await page.screenshot({path:`${dir}/interrupted-module.png`});
 const result={at:new Date().toISOString(),condition:'Fault injection: the first page-module request is aborted with connectionclosed, subsequent requests allowed.',heading:await page.locator('h1').innerText(),intercepted,errors};
 writeFileSync(`${dir}/interrupted-module.json`,JSON.stringify(result,null,2));console.log(JSON.stringify(result,null,2));
} finally {await browser.close();await new Promise(r=>server.close(r));app.locals.close();}
