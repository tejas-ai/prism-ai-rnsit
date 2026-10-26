import {chromium} from '@playwright/test';
import {readFile,writeFile,mkdir} from 'node:fs/promises';
const out='artifacts/intro-r1a/comparisons';await mkdir(out,{recursive:true});
const data=async(path,type='png')=>`data:image/${type};base64,${(await readFile(path)).toString('base64')}`;
const browser=await chromium.launch({channel:'chrome',headless:true});
try{
 const links=[];
 for(const name of ['desktop','mobile'])for(const glass of ['fake','real']){
  const width=name==='desktop'?2160:1200,height=name==='desktop'?680:1020;
  const images=[['Supplied glass reference',await data('docs/prism-intro/reference-glass-prism.png')],['Approved R0 · 100% · historical',await data(`artifacts/intro-r1a/r0-${name}-100.png`)],['Current local scene · '+glass,await data(`artifacts/intro-r1a/visuals/${name}-${glass}.png`)]];
  const html=`<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box}body{margin:0;padding:24px;background:#100c18;color:#eef0f7;font:14px system-ui}h1{font-size:22px;margin:0 0 12px}p{color:#b4a8d6;margin:0 0 24px}.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:20px}figure{margin:0}figcaption{padding:12px 0}img{width:100%;height:${height-150}px;object-fit:contain;object-position:top;background:#05030a}</style><h1>PRISM AI · ${name} · ?glass=${glass}</h1><p>Reference / original approved storyboard / actual current browser screenshot. The current checkout also includes independently committed optics and torch work.</p><div class="grid">${images.map(([label,src])=>`<figure><figcaption>${label}</figcaption><img src="${src}"></figure>`).join('')}</div>`;
  await writeFile(`${out}/${name}-${glass}.html`,html);
  const page=await browser.newPage({viewport:{width,height}});await page.setContent(html);await page.evaluate(()=>Promise.all([...document.images].map(i=>i.decode())));await page.screenshot({path:`${out}/${name}-${glass}.png`});await page.close();links.push(`${name}-${glass}`);
 }
 await writeFile(`${out}/index.html`,`<!doctype html><title>PRISM comparisons</title><style>body{background:#100c18;color:white;font:18px system-ui;margin:24px}a{color:#cfc4ff}img{width:100%}</style><h1>Reference comparisons</h1>${links.map(n=>`<p><a href="${n}.html">${n}</a></p><img src="${n}.png">`).join('')}`);
}finally{await browser.close()}
