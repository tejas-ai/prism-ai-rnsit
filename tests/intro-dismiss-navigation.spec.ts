import {test,expect} from '@playwright/test';

test.use({storageState:{cookies:[],origins:[]}});
for(const exit of ['Skip intro','Enter the PRISM AI','Escape']){
 test(`website accepts real pointer navigation after ${exit}`,async({page})=>{
  await page.goto('/?prismIntro=1');
  await expect(page.getByTestId('prism-entrance')).toBeVisible();
  if(exit==='Escape')await page.keyboard.press('Escape');
  else await page.getByRole('button',{name:exit,exact:true}).click();
  await expect(page.getByTestId('prism-entrance')).toBeHidden();
  await expect(page.locator('#root')).not.toHaveAttribute('inert','');
  await page.locator('header a[href="/events"]').first().click();
  await expect(page).toHaveURL(/\/events$/);
  await page.locator('header a[href="/projects"]').first().click();
  await expect(page).toHaveURL(/\/projects$/);
 });
}
test('mobile menu is reachable after the visitor skips the intro',async({page})=>{
 await page.setViewportSize({width:390,height:844});
 await page.goto('/?prismIntro=1');
 await page.getByRole('button',{name:'Skip intro',exact:true}).click();
 await expect(page.getByTestId('prism-entrance')).toBeHidden();
 await page.getByRole('button',{name:'Open menu',exact:true}).click();
 await expect(page.getByRole('dialog',{name:'EXPLORE YOUR PRISM'})).toBeVisible();
});
