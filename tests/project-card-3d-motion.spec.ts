import { test, expect } from "@playwright/test";

test.describe("Featured Project Cards — 3D Motion & Pop-up", () => {
  test("cards are equal at rest and pop up in 3D when mouse passes over them", async ({ page }) => {
    // 1. Visit homepage with intro bypassed
    await page.goto("/?prismIntro=0");
    await page.waitForLoadState("networkidle");

    const section = page.locator(".projects-preview");
    await expect(section).toBeVisible();
    await section.scrollIntoViewIfNeeded();

    const cards = page.locator(".projects-preview .project-card");
    await expect(cards).toHaveCount(3);

    // Verify all 3 cards start equal
    const boxesBefore = await Promise.all([
      cards.nth(0).boundingBox(),
      cards.nth(1).boundingBox(),
      cards.nth(2).boundingBox(),
    ]);

    expect(boxesBefore[0]).not.toBeNull();
    expect(boxesBefore[1]).not.toBeNull();
    expect(boxesBefore[2]).not.toBeNull();

    console.log("Card resting positions:", boxesBefore.map((b) => ({ y: b!.y, h: b!.height, w: b!.width })));
    expect(Math.abs(boxesBefore[0]!.y - boxesBefore[1]!.y)).toBeLessThan(1);
    expect(Math.abs(boxesBefore[1]!.y - boxesBefore[2]!.y)).toBeLessThan(1);
    expect(Math.abs(boxesBefore[0]!.height - boxesBefore[1]!.height)).toBeLessThan(1);
    expect(Math.abs(boxesBefore[1]!.height - boxesBefore[2]!.height)).toBeLessThan(1);

    // Capture resting screenshot
    await section.screenshot({ path: "artifacts/cards-3d-motion-resting.png" });

    // 2. Hover and move mouse over Card 0 (Campus Copilot)
    const box0 = boxesBefore[0]!;
    // Move to top-right quadrant of Card 0 to create 3D tilt & pop up
    await page.mouse.move(box0.x + box0.width * 0.75, box0.y + box0.height * 0.25);
    await page.waitForTimeout(200);

    const style0 = await cards.nth(0).evaluate((el) => {
      const computed = window.getComputedStyle(el);
      return {
        inlineTransform: el.style.transform,
        computedTransform: computed.transform,
        boxShadow: el.style.boxShadow,
        zIndex: el.style.zIndex,
      };
    });

    console.log("Card 0 hovered 3D style:", style0);
    expect(style0.inlineTransform).toContain("perspective(1000px)");
    expect(style0.inlineTransform).toContain("rotateX");
    expect(style0.inlineTransform).toContain("rotateY");
    expect(style0.inlineTransform).toContain("translateZ(30px)");
    expect(style0.inlineTransform).toContain("translateY(-12px)");
    expect(style0.zIndex).toBe("10");
    // Verify no colored glow
    expect(style0.boxShadow).not.toContain("168, 85, 247");
    expect(style0.boxShadow).not.toContain("192, 132, 252");

    // Verify neural-core is NOT displaced and remains exactly centered
    const coreTransform = await cards.nth(0).locator(".neural-core").evaluate((el) => {
      const comp = window.getComputedStyle(el);
      return {
        left: comp.left,
        top: comp.top,
        transform: comp.transform,
      };
    });
    console.log("Neural core position while hovered:", coreTransform);
    expect(coreTransform.transform).toContain("-34");

    // Capture Card 0 popped up in 3D
    await section.screenshot({ path: "artifacts/cards-3d-motion-card0-popup.png" });

    // 3. Move mouse to Card 1 (Vision Access) - bottom-left quadrant
    const box1 = boxesBefore[1]!;
    await page.mouse.move(box1.x + box1.width * 0.25, box1.y + box1.height * 0.75);
    await page.waitForTimeout(200);

    const style1 = await cards.nth(1).evaluate((el) => {
      return {
        inlineTransform: el.style.transform,
        boxShadow: el.style.boxShadow,
        zIndex: el.style.zIndex,
      };
    });

    console.log("Card 1 hovered 3D style:", style1);
    expect(style1.inlineTransform).toContain("translateZ(30px)");
    expect(style1.inlineTransform).toContain("translateY(-12px)");

    // Capture Card 1 popped up in 3D
    await section.screenshot({ path: "artifacts/cards-3d-motion-card1-popup.png" });

    // 4. Move mouse to Card 2 (Paper Trail) - center-right
    const box2 = boxesBefore[2]!;
    await page.mouse.move(box2.x + box2.width * 0.8, box2.y + box2.height * 0.5);
    await page.waitForTimeout(200);

    const style2 = await cards.nth(2).evaluate((el) => {
      return {
        inlineTransform: el.style.transform,
        boxShadow: el.style.boxShadow,
        zIndex: el.style.zIndex,
      };
    });

    console.log("Card 2 hovered 3D style:", style2);
    expect(style2.inlineTransform).toContain("translateZ(30px)");

    // Capture Card 2 popped up in 3D
    await section.screenshot({ path: "artifacts/cards-3d-motion-card2-popup.png" });

    // 5. Move mouse away to empty area
    await page.mouse.move(10, 10);
    await page.waitForTimeout(600);

    // Check that cards return smoothly to equal resting state
    const boxesAfter = await Promise.all([
      cards.nth(0).boundingBox(),
      cards.nth(1).boundingBox(),
      cards.nth(2).boundingBox(),
    ]);

    expect(Math.abs(boxesAfter[0]!.y - boxesAfter[1]!.y)).toBeLessThan(1);
    expect(Math.abs(boxesAfter[1]!.y - boxesAfter[2]!.y)).toBeLessThan(1);
    expect(Math.abs(boxesAfter[0]!.height - boxesAfter[1]!.height)).toBeLessThan(1);

    await section.screenshot({ path: "artifacts/cards-3d-motion-return.png" });
  });
});
