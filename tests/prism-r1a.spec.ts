import {test,expect} from '@playwright/test';

test('R1a initial response contains the same responsive poster used by React', async ({page,request})=>{
  const response=await request.get('/?prismIntro=1');
  const html=await response.text();
  expect(html).toContain('/art/intro/desktop.webp');
  expect(html).toContain('/art/intro/mobile.webp');
  await page.setViewportSize({width:390,height:844});
  await page.goto('/?prismIntro=1&glass=fake');
  await expect(page.locator('.prism-intro__poster img')).toHaveAttribute('src','/art/intro/desktop.webp');
  await expect.poll(()=>page.locator('.prism-intro__poster img').evaluate((img:HTMLImageElement)=>img.complete && img.naturalWidth>0)).toBeTruthy();
});

test('R1a mobile fan spans 45% and resize preserves the one context',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{get:()=>false}));
  await page.setViewportSize({width:390,height:844});
  await page.goto('/?prismIntro=1&glass=fake');
  await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
  const read=()=>page.evaluate(()=> (window as unknown as {__PRISM_PERF__: {fanWidthRatio:number;prismLeft:number;prismRight:number}}).__PRISM_PERF__);
  await expect.poll(async()=>(await read()).fanWidthRatio).toBeGreaterThanOrEqual(.45);
  expect((await read()).prismLeft).toBeGreaterThanOrEqual(0);
  expect((await read()).prismRight).toBeLessThanOrEqual(1);
  await page.setViewportSize({width:844,height:390});
  await page.waitForTimeout(200);
  await page.setViewportSize({width:390,height:844});
  await expect.poll(async()=>(await read()).fanWidthRatio).toBeGreaterThanOrEqual(.45);
  expect(await page.evaluate(()=>(window as unknown as {__prismRendererCreations:number}).__prismRendererCreations)).toBe(1);
  expect(await page.locator('.prism-intro__canvas').evaluate((c:HTMLCanvasElement)=>c.getContext('webgl2')?.getError())).toBe(0);
});

test('R1a keeps the poster on context loss and respects mobile type minimums',async({page})=>{
  await page.addInitScript(()=>Object.defineProperty(navigator,'webdriver',{get:()=>false}));
  await page.setViewportSize({width:390,height:844});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/?prismIntro=1&glass=fake');
  await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
  await expect(page.getByRole('button',{name:'Enter the PRISM AI'})).toBeVisible();
  expect(await page.locator('.prism-intro__tagline').evaluate(e=>parseFloat(getComputedStyle(e).fontSize))).toBeGreaterThanOrEqual(11);
  await expect(page.locator('.prism-intro__tagline')).toHaveText('ONE BEAM. EVERY WAVELENGTH.');
  await page.locator('canvas.prism-intro__canvas').evaluate((c:HTMLCanvasElement)=>c.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext());
  await expect(page.locator('.prism-intro__poster')).not.toHaveClass(/poster--hidden/);
  await page.getByRole('button',{name:'Skip intro'}).click();
  await expect(page.getByTestId('prism-entrance')).toBeHidden();
});
