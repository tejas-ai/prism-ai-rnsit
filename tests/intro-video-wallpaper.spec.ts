import { test, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'webdriver', { get: () => false }));
});

for (const mobile of [false, true]) test(`video wallpaper plays, pauses and cleans up on ${mobile ? 'phone' : 'desktop'}`, async ({ page }) => {
  await page.setViewportSize(mobile ? {width:390,height:844} : {width:1440,height:900});
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('/?prismIntro=1&glass=fake');
  const video = page.locator('.prism-intro__wallpaper-video');
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime)).toBeGreaterThan(.2);
  expect(await video.evaluate((v: HTMLVideoElement) => ({muted:v.muted,loop:v.loop,inline:v.playsInline})))
    .toEqual({muted:true,loop:true,inline:true});
  await expect(video).toHaveAttribute('src', mobile ? '/art/intro/purple-desert-mobile.mp4' : '/art/intro/purple-desert.mp4');
  await page.getByRole('button', {name:'Pause wallpaper', exact:true}).click();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(true);
  await expect(page.locator('.prism-intro__cta')).toHaveClass(/prism-intro__cta--ready/);
  await mkdir('artifacts/intro-video', { recursive: true });
  await page.screenshot({path:`artifacts/intro-video/${mobile ? 'mobile' : 'desktop'}.png`});
  await page.getByRole('button', {name:'Play wallpaper', exact:true}).click();
  await expect.poll(() => video.evaluate((v: HTMLVideoElement) => v.paused)).toBe(false);
  expect(await page.locator('canvas.prism-intro__canvas').evaluate((c: HTMLCanvasElement) => c.getContext('webgl2')?.getError())).toBe(0);
  const handle = await video.elementHandle();
  await page.getByRole('button', {name:'Skip intro',exact:true}).click();
  await expect(video).toHaveCount(0);
  expect(await handle!.evaluate((v: HTMLVideoElement) => ({paused:v.paused,source:v.getAttribute('src')}))).toEqual({paused:true,source:null});
  expect(errors).toEqual([]);
});

test('reduced motion uses the desert still without downloading video', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const downloads: string[] = [];
  page.on('request', request => { if (request.url().endsWith('.mp4')) downloads.push(request.url()); });
  await page.goto('/?prismIntro=1');
  await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
  await expect(page.locator('.prism-intro__wallpaper-video')).toHaveAttribute('poster','/art/intro/purple-desert.webp');
  expect(await page.locator('.prism-intro__wallpaper-video').getAttribute('src')).toBeNull();
  expect(downloads).toEqual([]);
  await page.getByRole('button', {name:'Skip intro',exact:true}).click();
  await expect(page.getByTestId('prism-entrance')).toHaveCount(0);
});

test('blocked autoplay retains the still and does not block entry', async ({ page }) => {
  await page.addInitScript(() => { HTMLMediaElement.prototype.play = () => Promise.reject(new DOMException('Blocked', 'NotAllowedError')); });
  await page.goto('/?prismIntro=1');
  await page.locator('.prism-intro__canvas-wrap--ready').waitFor();
  await expect(page.locator('.prism-intro__wallpaper-video')).toHaveAttribute('poster','/art/intro/purple-desert.webp');
  await page.getByRole('button', {name:'Enter the PRISM AI',exact:true}).click();
  await expect(page.getByTestId('prism-entrance')).toHaveCount(0);
});
