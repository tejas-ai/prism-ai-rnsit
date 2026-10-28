# Centered galaxy intro — 28 October 2026

The latest request centers the prism on laptop and smartphone screens and replaces the architectural background with a star-space galaxy. The scene camera is centered on the prism's geometric pivot in both axes. This supersedes the earlier left-offset composition; it intentionally reduces the visible right-hand ray travel on phones. The old test requiring 45% of viewport width to the right of the exit face is incompatible with this composition and has been preserved unchanged.

The standard glass uses an inexpensive Fresnel/background-refraction approximation. The spectral ray solver retains N-BK7 Sellmeier coefficients, vector Snell refraction, TIR, and unit artistic gain. A 6.6° incident pitch replaces 8.5°: at rest yaw 14°, a 380–700 nm solver sweep measures 3.239° angular separation versus 2.791° (16% increase). This is not a claim of path-traced rendering or laboratory-calibrated radiometry. The existing ribbon still uses a finite-width, softly feathered visual envelope.

Material reference: [SCHOTT N-BK7 data sheet](https://media.schott.com/api/public/content/41e799d0bf874807a0bb8e702fbb75b5?v=54856406), nd 1.51680, vd 64.17. The surface Fresnel baseline is 0.04216. Chromatic background offsets are restrained; scene edges are softened. Mobile resolution is capped at 1.5 DPR, with the existing adaptive downgrade retained.

The galaxy image is a generated 2D background plate with an illusion of depth, not navigable 3D geometry. A single opaque WebGL backplate makes the same image visible to the real transmission pass; the CSS background provides the early fallback. Only the intro owns these resources, which are disposed on unmount.

## Cinematic neon-noir refinement

The subsequent GTA VI / anime / Cyberpunk direction is interpreted as restrained magenta and cyan studio reflections, cool glass facets, dark galactic atmosphere, and a sharper white entry control. No franchise logos, characters or game assets are used. The painted UV reflection streak was removed; the front face samples the reflected environment with a Schlick Fresnel blend and refracts the galaxy plate. Bevels are wider to expose the solid's thickness. This is still an efficient screen-space approximation: it does not simulate all multiple internal reflections, volumetric scattering, caustics or calibrated optical brightness.

The background adds approximately 174 KiB on desktop / 61 KiB on phones. Transparent GPU-baked posters remain about 113 KiB / 35 KiB. The galaxy is excluded from poster baking to avoid downloading an opaque duplicate of the full background. No new dependency or extra WebGL context was added.

## Verification and remaining limitations

- `npm run check`, `npm run build`, `npm test`: pass. Backend: 18 tests; optics, rotation and collision: 24 tests.
- `npm run test:e2e`: 54/55 pass. The sole failure is the preserved old R1a 45% mobile fan-space assertion (actual 30.75%). Centering the full prism necessarily reduces the horizontal space after its right face. This metric measures available on-screen ray travel, not spectral angular dispersion. Existing tests were not edited or skipped.
- After removing unnecessary PMREM preparation for the asynchronously loaded torch in default glass mode, all 12 affected intro/phone/torch tests pass again.
- Fake and real glass captured at 1440×900 and 390×844, with one renderer, zero WebGL errors and no horizontal overflow. Additional touch/DPR-2 captures at 320×568, 360×680, 390×844 and 844×390 confirm usable controls; native touch aiming, immediate Skip, keyboard exit, reduced motion, context loss and repeated mount/unmount are covered by browser tests.
- The performance harness had nested GPU timing queries during Three.js environment preparation. It now measures only the outer render, which includes nested work. The rejected first run's GPU measurements must not be used; the fresh report includes console and GL diagnostics.
- A clean external browser verified intro → Skip → Events with no failed requests or page errors. The temporary preview uses a disposable in-memory database and is not a production deployment.
- Physical phones and a cold low-end integrated GPU still need device testing. Rendering quality and screen-space optics are approximations; this is not a laboratory optical simulator. Historical performance runs are identified as saved baselines, not measurements from this exact session.

Actual captures: `artifacts/intro-r1a/visuals/` (desktop/phone, real/fake), `artifacts/intro-phone/after/` (phone sizes), and `artifacts/intro-galaxy/external/` (external navigation). Earlier phone captures are preserved in `artifacts/intro-phone/before/`. Fresh measurements: `artifacts/intro-r1a/after-performance.md`.

Final default-mode live-ready times are 1324 ms desktop, 705 ms tablet and 732 ms phone viewport. Phone poster paint is 240 ms; phone scene CPU/GPU p95 are 1.7/3.3 ms. All default-mode console/GL diagnostics are clean. The phone GPU cost is higher than the saved Phase 1b baseline (1.4 ms); explicit real mode's cold desktop startup is 3572 ms with one ANGLE precision warning. The previous performance gate remains open. These are single-run desktop-browser measurements, not physical-device FPS or mobile LCP measurements.

## Changed files

- `src/PrismThreeScene.tsx`: centered camera, galaxy backplate/refraction, Fresnel glass, bevels, reflected lighting, incident angle and default-mode torch environment optimization.
- `src/prism-intro-screen.css`: responsive galaxy assets, cyan hint, entry-control styling and HUD text sizes.
- `public/art/intro/{desktop,mobile}.webp`: regenerated transparent scene posters; `galaxy.webp` and `galaxy-mobile.webp`: optimized generated background.
- `scripts/capture-r1a-visuals.mjs`: transparent poster capture excludes the galaxy plate.
- `scripts/capture-intro.mjs`, `scripts/report-intro.mjs`: non-nested GPU queries, GL diagnostics and explicitly labelled historical baselines.
- `tests/intro-centered-galaxy.spec.ts`: additive centered-layout/resize/navigation coverage.
- `docs/prism-intro/STATUS.md`, this report, source artwork and the listed capture/performance artifacts: verification record.

## Generated asset provenance

Built-in image-generation tool, using the imagegen skill. Original saved in `docs/prism-intro/assets/galaxy-source.png`; optimized project assets are `public/art/intro/galaxy.webp` and `public/art/intro/galaxy-mobile.webp`. No external image-generation API key used.

Final generation prompt:

> Create a premium cinematic deep-space galaxy background plate for a live interactive transparent glass prism website. Wide landscape 1536x1024. Photographic astronomical feel with rich black space #05030a, tiny sharp scattered stars at varying depths and brightness, very subtle indigo and violet galactic dust on the far left, faint cyan interstellar wisps on the far right, a softly curved distant Milky Way stream crossing diagonally behind the scene. Keep the central 55 percent dark with sparse stars for transparent glass and a colorful refracted light beam. Strong sense of vast three dimensional depth through layered distant dust and stars, refined minimal elegant cosmic atmosphere, restrained pink highlights, realistic soft exposure. No prism, no triangle, no flashlight, no foreground object, no planet, no sun, no large bright star, no lens flare, no text, no grid, no floor or architecture. Dark top and bottom for white interface labels. The centre portrait crop must still show a beautiful star field and subtle violet/cyan gas clouds with depth. Avoid bright busy nebula wallpaper; this is a supporting background to an optical experiment.
