# Existing test contracts — generated from source

Do not edit the source tests. Exact call expressions retain regex flags, punctuation, options and dynamic expressions. The inventory includes CSS/DOM selectors, role/name queries, labels, text and attribute assertions, and route expectations.

## tests/prism-intro-screen.spec.ts

SHA-256: `d1374c63926fc4069e91a6a0a8808c6a4ac86e9be73bcb393d7b7e26c7be3eca`

- Line 8: `page.getByRole("dialog", { name: "Enter PRISM AI" })`
- Line 11: `intro.getByRole("button", { name: /Enter the PRISM/i })`
- Line 12: `intro.getByRole("button", { name: /Skip intro/i })`
- Line 18: `intro.getByRole("button", { name: /Enter the PRISM/i })`
- Line 24: `intro.getByRole("button", { name: /Skip intro/i })`
- Line 26: `expect(page).toHaveURL(/\/events$/)`
- Line 33: `intro.getByRole("button", { name: /Enter the PRISM/i })`
- Line 35: `expect(page).not.toHaveURL(/prismIntro=1/)`
- Line 42: `page.getByRole("dialog", { name: "Enter PRISM AI" })`

## tests/mobile-polish.spec.ts

SHA-256: `c4506ec1329ce241f062cdc3a09b37c62a4fa4e498634c6e33cea29f85b5f3a2`

- Line 8: `page.getByRole("button", { name: "Open menu" })`
- Line 9: `page.getByRole("dialog", { name: "EXPLORE YOUR PRISM" })`
- Line 14: `dialog.locator(".mobile-explore-navigation summary")`
- Line 15: `dialog.getByRole("link", { name: "Events", exact: true })`
- Line 16: `expect(page).toHaveURL(/\/events$/)`
- Line 24: `page.locator("footer.site-footer")`
- Line 26: `footer.locator(".mobile-footer-links")`
- Line 27: `footer.locator(".footer-wordmark")`
- Line 28: `footer.locator(".mobile-footer-links summary")`
- Line 30: `footer.getByRole("link", { name: "Events & workshops" })`
- Line 32: `page.locator('a[href="/admin"]')`
- Line 41: `page.getByRole("region", { name: "Featured projects carousel", })`
- Line 45: `carousel.locator(".project-card")`
- Line 49: `page.getByRole("button", { name: "Next project" })`
- Line 51: `page.getByRole("button", { name: "Next project" })`
- Line 52: `expect(page.locator(".project-carousel-count")).toHaveText( \`2 / ${cardCount}\`, )`
- Line 52: `page.locator(".project-carousel-count")`
- Line 60: `page.getByRole("button", { name: "Previous project" })`
- Line 61: `expect(page.locator(".project-carousel-count")).toHaveText( \`1 / ${cardCount}\`, )`
- Line 61: `page.locator(".project-carousel-count")`

## tests/stabilization.spec.ts

SHA-256: `c2704a0bd38d4476c5a1f03df1e603e83760767b9c169734cf6279af8dfeccde`

- Line 14: `expect(page.locator("h1")).not.toHaveText("A small detour.")`
- Line 14: `page.locator("h1")`
- Line 15: `expect.poll(() => attempts).toBe(2)`
- Line 16: `page.locator(".pp-intro h1")`
- Line 17: `expect(page).toHaveURL(new RegExp(\`${path}$\`))`
- Line 40: `page.getByRole("heading", { name: "A small detour." })`
- Line 45: `expect(documentLoads).toBe(2)`
- Line 47: `page.getByRole("button", { name: "Reload the platform" })`
- Line 50: `expect(documentLoads).toBe(2)`
- Line 56: `page.locator(".pp-intro h1")`
- Line 58: `page.getByRole("heading", { name: "A small detour." })`
- Line 74: `page.getByRole("button", { name: "Content", exact: true })`
- Line 75: `page.getByLabel("Content collection").selectOption("events")`
- Line 75: `page.getByLabel("Content collection")`
- Line 76: `page.getByRole("button", { name: "Add item", exact: true })`
- Line 78: `page.getByText("Additional fields (JSON)", { exact: true })`
- Line 80: `page.getByLabel("Title", { exact: true }).fill("Stabilization event")`
- Line 80: `page.getByLabel("Title", { exact: true })`
- Line 81: `page .getByLabel("Description", { exact: true }) .fill("A structured event saved entirely through the visual editor.")`
- Line 81: `page .getByLabel("Description", { exact: true })`
- Line 84: `page.getByLabel("Starts at", { exact: true }).fill("2030-02-03T14:00")`
- Line 84: `page.getByLabel("Starts at", { exact: true })`
- Line 85: `page.getByLabel("Ends at", { exact: true }).fill("2030-02-03T13:00")`
- Line 85: `page.getByLabel("Ends at", { exact: true })`
- Line 86: `page.getByRole("button", { name: "Save content", exact: true })`
- Line 87: `expect(page.locator(".cms-editor").getByRole("alert")).toContainText( "end after it starts", )`
- Line 87: `page.locator(".cms-editor").getByRole("alert")`
- Line 87: `page.locator(".cms-editor")`
- Line 90: `page.getByLabel("Ends at", { exact: true })`
- Line 91: `page.getByLabel("Ends at", { exact: true }).fill("2030-02-03T16:00")`
- Line 91: `page.getByLabel("Ends at", { exact: true })`
- Line 92: `page .getByLabel("Registration closes", { exact: true }) .fill("2030-02-03T13:00")`
- Line 92: `page .getByLabel("Registration closes", { exact: true })`
- Line 95: `page .getByLabel("Event display timezone", { exact: true }) .fill("Asia/Kolkata")`
- Line 95: `page .getByLabel("Event display timezone", { exact: true })`
- Line 98: `page.getByRole("button", { name: "Add speakers", exact: true })`
- Line 99: `page.getByLabel("Name 1", { exact: true }).fill("QA Speaker")`
- Line 99: `page.getByLabel("Name 1", { exact: true })`
- Line 100: `page.getByLabel("Role 1", { exact: true }).fill("Research facilitator")`
- Line 100: `page.getByLabel("Role 1", { exact: true })`
- Line 101: `page .getByLabel("What to bring", { exact: true }) .pressSequentially("Laptop")`
- Line 101: `page .getByLabel("What to bring", { exact: true })`
- Line 104: `page.getByLabel("What to bring", { exact: true })`
- Line 105: `page .getByLabel("What to bring", { exact: true }) .pressSequentially("Curiosity")`
- Line 105: `page .getByLabel("What to bring", { exact: true })`
- Line 108: `page.getByRole("button", { name: "Save content", exact: true })`
- Line 109: `page.locator(".cms-editor")`
- Line 114: `expect(item.startsAt).toBe("2030-02-03T08:30:00.000Z")`
- Line 115: `expect(item.endsAt).toBe("2030-02-03T10:30:00.000Z")`
- Line 116: `expect(item.speakers).toEqual([ { name: "QA Speaker", role: "Research facilitator" }, ])`
- Line 119: `expect(item.requirements).toEqual(["Laptop", "Curiosity"])`
- Line 120: `expect(item.publicationStatus).toBe("draft")`
- Line 121: `page.locator(".pp-admin-record")`
- Line 122: `page.getByRole("heading", { name: "Stabilization event", exact: true, })`
- Line 127: `record.getByRole("button", { name: "Edit", exact: true })`
- Line 128: `expect(page.getByLabel("Starts at", { exact: true })).toHaveValue( "2030-02-03T14:00", )`
- Line 128: `page.getByLabel("Starts at", { exact: true })`
- Line 131: `expect(page.getByLabel("Role 1", { exact: true })).toHaveValue( "Research facilitator", )`
- Line 131: `page.getByLabel("Role 1", { exact: true })`
- Line 136: `page.getByRole("button", { name: "Close content editor" })`
- Line 148: `expect(update.ok()).toBe(true)`
- Line 150: `page.getByRole("button", { name: "Content", exact: true })`
- Line 151: `page.getByLabel("Content collection").selectOption("events")`
- Line 151: `page.getByLabel("Content collection")`
- Line 152: `record.getByRole("button", { name: "Edit", exact: true })`
- Line 153: `page.getByLabel("Starts at", { exact: true }).fill("2030-02-03T17:00")`
- Line 153: `page.getByLabel("Starts at", { exact: true })`
- Line 154: `page.getByRole("button", { name: "Save content", exact: true })`
- Line 155: `page.getByLabel("Ends at", { exact: true })`
- Line 156: `expect(page.locator(".cms-editor").getByRole("alert")).toContainText( "end after it starts", )`
- Line 156: `page.locator(".cms-editor").getByRole("alert")`
- Line 156: `page.locator(".cms-editor")`
- Line 167: `page.locator(".spectrum-beam-scene")`
- Line 169: `expect(scene).toHaveAttribute("data-painted", "true")`
- Line 172: `expect(scene).toHaveAttribute("data-painted", "true")`
- Line 174: `scene.locator("canvas")`
- Line 175: `scene.locator(".spectrum-static")`
- Line 176: `expect(scene.locator("canvas")).toHaveCSS("opacity", "0")`
- Line 176: `scene.locator("canvas")`
- Line 177: `scene.locator("canvas")`
- Line 178: `expect(scene).toHaveAttribute("data-painted", "true")`
- Line 184: `expect(scene).toHaveAttribute("data-painted", "true")`
- Line 185: `scene .locator("canvas")`
- Line 193: `expect(painted).toBe(true)`
- Line 204: `page.locator(".spectrum-static")`
- Line 222: `page.getByLabel("Project title", { exact: true })`
- Line 226: `title.fill("Mobile campus assistant")`
- Line 232: `page .getByLabel(label, { exact: true }) .fill( "A useful campus project with documented evaluation and accessible design.", )`
- Line 232: `page .getByLabel(label, { exact: true })`
- Line 237: `page .getByRole("button", { name: "Submit for review", exact: true })`
- Line 241: `page.getByText("Saved. Your project is awaiting review.")`
- Line 244: `expect(page.locator(".workflow-record h3")).toHaveText( "Mobile campus assistant", )`
- Line 244: `page.locator(".workflow-record h3")`
- Line 254: `expect(html).toContain('data-prerendered="true"')`
- Line 255: `expect(html).toContain('id="hero-title"')`
- Line 262: `page .getByRole("button", { name: "Find your people", exact: true })`
- Line 266: `page.getByRole("dialog")`
- Line 267: `expect(errors).toEqual([])`

## Resolved dynamic values and additional preserved intro markup

- `getByLabel(label, { exact: true })`: Short description; Problem statement; Your solution.
- Carousel text templates remain `2 / ${cardCount}` and `1 / ${cardCount}`.
- Route template paths: /events, /projects, /promptverse.
- Intro dialog: role=dialog, aria-modal=true, aria-label=Enter PRISM AI, data-testid=prism-entrance.
- Skip button: aria-label=Skip intro. CTA: aria-label=Enter the PRISM AI.
- Intro host: #prism-intro-root. Existing opt-out, forced-intro query, test bypass, Escape, URL cleanup, focus and onComplete contracts stay intact.
