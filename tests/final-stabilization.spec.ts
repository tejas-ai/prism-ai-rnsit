import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

// Current user-approved minimal intro. Legacy contracts remain untouched.
test('Sign in to join opens login and Ask PRISM manages keyboard focus', async ({ page }) => {
  await page.goto('/promptverse?prismIntro=0');
  await page.getByRole('button', {name:'Sign in to join',exact:true}).click();
  await expect(page.getByRole('heading', {name:'Welcome back, explorer.'})).toBeVisible();
  await expect(page.getByLabel('Your name', {exact:true})).toHaveCount(0);
  await page.keyboard.press('Escape');
  const launcher = page.getByRole('button', {name:'Ask PRISM — open club guide',exact:true});
  await launcher.click();
  await expect(page.getByLabel('Message the club guide', {exact:true})).toBeFocused();
  await page.getByRole('button', {name:'Close club guide',exact:true}).click();
  await expect(launcher).toBeFocused();
  await launcher.press('Enter');
  await expect(page.getByLabel('Message the club guide', {exact:true})).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(launcher).toBeFocused();
});

test('desktop audit layout keeps the badge clear and ticker keyboard-scrollable', async ({ page }) => {
  await page.setViewportSize({width:1363,height:936});
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto('/?prismIntro=0');
  const badge = await page.locator('.hero-affiliation').boundingBox();
  expect(badge!.x + badge!.width).toBeLessThan(1363 * .58);
  const ticker = page.getByLabel('Our areas of interest');
  expect(await ticker.evaluate(e => getComputedStyle(e).scrollbarWidth)).toBe('none');
  await ticker.focus();
  await ticker.press('ArrowRight');
  await expect.poll(() => ticker.evaluate(e => e.scrollLeft)).toBeGreaterThan(0);
  await page.evaluate(() => scrollTo(0,0));
  await mkdir('artifacts/final-stabilization/after', {recursive:true});
  await page.screenshot({path:'artifacts/final-stabilization/after/home-desktop-audit.png'});
});

test('Enter works even while the 3D module is unavailable', async ({ page }) => {
  await page.route('**/assets/PrismThreeScene-*.js', route => route.abort());
  await page.goto('/?prismIntro=1');
  await expect(page.locator('.prism-intro__poster img')).toBeVisible();
  await page.getByRole('button', { name: 'Enter the PRISM AI', exact: true }).click();
  await expect(page.getByTestId('prism-entrance')).toHaveCount(0);
  await expect(page.locator('#root')).not.toHaveAttribute('inert', '');
  await page.locator('header a[href="/events"]').first().click();
  await expect(page.locator('.pp-intro h1')).toBeVisible();
});

test('HTML Enter works before the application module has downloaded', async ({ page }) => {
  await page.route('**/assets/index-*.js', route => route.abort());
  await page.goto('/?prismIntro=1');
  await page.getByRole('button', { name: 'Enter the PRISM AI', exact: true }).click();
  await expect(page.locator('#prism-intro-root')).toHaveCount(0);
  await expect(page.locator('.hero h1')).toBeVisible();
  expect(await page.locator('#root').evaluate(e => e.inert)).toBe(false);
});

test('intro opt-out does not download the GPU scene or torch', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', r => requests.push(r.url()));
  await page.goto('/events?prismIntro=0');
  await expect(page.locator('.pp-intro h1')).toBeVisible();
  expect(requests.filter(url => /PrismThreeScene-|\.glb/.test(url))).toEqual([]);
});

test('context loss keeps a visible prism and Enter still releases the page', async ({ page }) => {
  await page.goto('/?prismIntro=1&glass=fake');
  const canvas = page.locator('canvas.prism-intro__canvas');
  await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
  await canvas.evaluate((c:HTMLCanvasElement) => c.getContext('webgl2')?.getExtension('WEBGL_lose_context')?.loseContext());
  await expect(page.locator('.prism-intro__poster')).not.toHaveClass(/poster--hidden/);
  expect(await page.locator('.prism-intro__poster img').evaluate((img:HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);
  await page.getByRole('button', {name:'Enter the PRISM AI',exact:true}).click();
  await expect(page.getByTestId('prism-entrance')).toHaveCount(0);
  await expect(page.locator('#root')).not.toHaveAttribute('inert', '');
});

test('shared wallpaper plays behind the scene and responds to reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.goto('/?prismIntro=1&glass=fake');
  await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
  const video = page.locator('.prism-intro__wallpaper-video');
  await expect.poll(() => video.evaluate((v:HTMLVideoElement) => v.currentTime)).toBeGreaterThan(.1);
  expect(await video.evaluate(v => getComputedStyle(v).opacity)).toBe('0');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect.poll(() => video.evaluate((v:HTMLVideoElement) => v.paused)).toBe(true);
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(() => video.evaluate((v:HTMLVideoElement) => v.paused)).toBe(false);
});

test('repeat entry releases GPU and video resources and the keyboard HUD remains available', async ({ page }) => {
  for (let cycle=0; cycle<3; cycle++) {
    await page.goto('/?prismIntro=1&glass=fake');
    await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
    const video = await page.locator('.prism-intro__wallpaper-video').elementHandle();
    await page.keyboard.press('o');
    await expect(page.getByLabel('Live Optical Measurements')).toBeVisible();
    await page.keyboard.press('o');
    await expect(page.getByLabel('Live Optical Measurements')).toHaveCount(0);
    await page.getByRole('button', {name:'Enter the PRISM AI',exact:true}).click();
    await expect(page.getByTestId('prism-entrance')).toHaveCount(0);
    expect(await video!.evaluate((v:HTMLVideoElement)=>({paused:v.paused,source:v.getAttribute('src')}))).toEqual({paused:true,source:null});
    expect(await page.evaluate(()=>(window as unknown as {__PRISM_RENDERER__:unknown}).__PRISM_RENDERER__)).toBeNull();
  }
});

for (const mobile of [false, true]) test(`minimal intro remains usable on ${mobile ? 'phone' : 'desktop'}`, async ({ page, context }) => {
  await page.setViewportSize(mobile ? { width: 390, height: 844 } : { width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors: string[] = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/?prismIntro=1&glass=fake');
  await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
  await expect(page.locator('.prism-intro__meter')).toHaveCount(0);
  await expect(page.getByRole('button', {name:/Skip intro|Pause wallpaper|Toggle optical/})).toHaveCount(0);
  const enter = page.getByRole('button', { name: 'Enter the PRISM AI', exact: true });
  await expect(enter).toBeVisible();
  for (const size of mobile ? [{width:320,height:568},{width:844,height:390},{width:390,height:844}] : [{width:1440,height:900}]) {
    await page.setViewportSize(size);
    const box = await enter.boundingBox();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(size.width);
    expect(box!.y + box!.height).toBeLessThanOrEqual(size.height);
    expect(box!.height).toBeGreaterThanOrEqual(44);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  if (mobile) {
    const cdp = await context.newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', {type:'touchStart',touchPoints:[{x:320,y:240,id:1}]});
    await cdp.send('Input.dispatchTouchEvent', {type:'touchMove',touchPoints:[{x:310,y:300,id:1}]});
    await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd',touchPoints:[]});
  } else await page.mouse.move(240, 420);
  expect(await page.locator('canvas.prism-intro__canvas').evaluate((c:HTMLCanvasElement) => c.getContext('webgl2')?.getError())).toBe(0);
  await mkdir('artifacts/final-stabilization/after', {recursive:true});
  await page.screenshot({path:`artifacts/final-stabilization/after/intro-${mobile ? 'mobile' : 'desktop'}.png`});
  await enter.click();
  await expect(page.getByTestId('prism-entrance')).toHaveCount(0);
  await page.getByRole('button', {name:'Open menu',exact:true}).click();
  await expect(page.getByRole('dialog', {name:'EXPLORE YOUR PRISM'})).toBeVisible();
  expect(errors).toEqual([]);
});
