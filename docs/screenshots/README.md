# Current PRISM AI screenshots

Captured **31 October 2026**, from a fresh local production build of source commit `99be6aa`. The gallery uses isolated demonstration data and reduced motion for stable captures, with the intro bypassed. It does not represent verification of the deployed Vercel build.

| Device | Viewport | Header-to-tabs gap | Horizontal overflow | Browser errors |
| --- | --- | --- | --- | --- |
| Desktop | 1440 × 900 | 0 px | None | None |
| Tablet | 768 × 1024 | 0 px | None | None |
| Phone | 390 × 844 | 0 px | None | None |

## Desktop

![Desktop homepage](desktop-home.png)

![Desktop spectrum journey with aligned sticky navigation](desktop-spectrum.png)

## Tablet

![Tablet homepage](tablet-home.png)

![Tablet spectrum journey with aligned sticky navigation](tablet-spectrum.png)

## Phone

![Phone homepage](phone-home.png)

![Phone spectrum journey with aligned sticky navigation](phone-spectrum.png)

## Reproduce

Run `npm run build`, then `node scripts/capture-repository.mjs`. The capture script uses Microsoft Edge through Playwright and an isolated in-memory API; no production records are accessed. Capture metadata is in [capture.json](capture.json).

Old screenshot files have been removed from the current branch to avoid confusing earlier designs with the latest version. They remain in [the previous Git revision](https://github.com/tejas-ai/prism-ai-rnsit/tree/99be6aa07b4e88a5d980ff13c1192324bdf28358/artifacts), alongside their historical reports.
