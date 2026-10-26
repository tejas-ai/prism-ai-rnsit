import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });

await page.goto('http://127.0.0.1:4312/?prismIntro=1&glass=fake&debug=1');
await page.locator('.prism-intro__canvas-wrap--ready').waitFor({ timeout: 10000 });
await page.waitForTimeout(500);

// Scenario 1: Mouse on left side inside the viewport (x = 350, y = 450)
await page.mouse.move(350, 450);
await page.waitForTimeout(400);
await page.screenshot({ path: 'artifacts/mouse-left.png' });
console.log('Saved artifacts/mouse-left.png');

// Scenario 2: Mouse above prism (x = 720, y = 180)
await page.mouse.move(720, 180);
await page.waitForTimeout(400);
await page.screenshot({ path: 'artifacts/mouse-above.png' });
console.log('Saved artifacts/mouse-above.png');

// Scenario 3: Mouse on right side (x = 1150, y = 450)
await page.mouse.move(1150, 450);
await page.waitForTimeout(400);
await page.screenshot({ path: 'artifacts/mouse-right.png' });
console.log('Saved artifacts/mouse-right.png');

// Scenario 4: Click and drag aiming away (miss ray)
await page.mouse.move(300, 400);
await page.mouse.down();
await page.mouse.move(300, 100);
await page.mouse.up();
await page.waitForTimeout(400);
await page.screenshot({ path: 'artifacts/mouse-aim-away.png' });
console.log('Saved artifacts/mouse-aim-away.png');

await browser.close();
