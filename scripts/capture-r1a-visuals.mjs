import {chromium} from '@playwright/test';
import {createApp} from '../server/app.mjs';
import {mkdir,writeFile} from 'node:fs/promises';
import sharp from 'sharp';
const out='artifacts/intro-r1a/visuals';await mkdir(out,{recursive:true});
const bake=process.argv.includes('--bake-poster');if(bake)await mkdir('public/art/intro',{recursive:true});
const app=createApp({databasePath:':memory:',rateLimit:100000});
const server=await new Promise(r=>{const s=app.listen(0,'127.0.0.1',()=>r(s))});
const browser=await chromium.launch({channel:'chrome',headless:true});const records=[];
try{
 for(const [name,width,height] of [['desktop',1440,900],['mobile',390,844]])for(const glass of ['fake','real']){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,reducedMotion:'reduce',hasTouch:name==='mobile',isMobile:name==='mobile'});
  await page.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{get:()=>false}));
  const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
  await page.goto(`http://127.0.0.1:${server.address().port}/?prismIntro=1&quality=${glass==='real'?'high':'medium'}&glass=${glass}`);
  await page.locator('.prism-intro__canvas-wrap--ready').waitFor();await page.waitForTimeout(2300);
  await page.screenshot({path:`${out}/${name}-${glass}.png`});
  const info=await page.evaluate(()=>({glError:window.__PRISM_RENDERER__?.getContext().getError(),renderers:window.__prismRendererCreations,performance:window.__PRISM_PERF__,overflow:document.documentElement.scrollWidth>innerWidth}));
  records.push({name,width,height,glass,errors,...info});
  if(bake && glass==='fake'){
   // Read an actual static GPU frame, not a separately illustrated substitute.
   const data=await page.evaluate(()=>new Promise(resolve=>{const r=window.__PRISM_RENDERER__,render=r.render;r.render=function(...args){const plate=args[0]?.getObjectByName('prism-galaxy-backplate');const visible=plate?.visible;if(plate)plate.visible=false;const result=render.apply(this,args);if(plate)plate.visible=visible;this.render=render;resolve(this.domElement.toDataURL('image/png'));return result}}));
   // Preserve canvas alpha so the same CSS wallpaper is visible before and
   // after WebGL readiness (flattening would briefly hide the stars).
   await sharp(Buffer.from(data.split(',')[1],'base64')).webp({lossless:true}).toFile(`public/art/intro/${name}.webp`);
  }
  await page.close();
 }
 await writeFile(`${out}/checks.json`,JSON.stringify(records,null,2));
}finally{await browser.close();await new Promise(r=>server.close(r));app.locals.close()}
