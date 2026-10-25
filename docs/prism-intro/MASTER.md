PROJECT: PRISM AI (RNSIT AI Club website), React + TypeScript + Vite. Local path: D:\club website antigravity. Files in play: src/PrismIntroScreen.tsx, src/PrismThreeScene.tsx, src/prism-intro-screen.css, src/main.tsx, plus a NEW src/prismOptics.ts.

GOAL: upgrade the existing Three.js intro into a smooth, light, convincing piece with three things together:
  (A) PERFORMANCE: no lag or hang at load, low CPU/GPU, stable 60 fps (not 144 Hz).
  (B) GLASS: real-looking transparent glass prism, like a studio render of a glass prism (reference image attached). Never a black face.
  (C) PHYSICS: when the prism is rotated or moved, the light obeys real optics (Snell, Fresnel, dispersion, total internal reflection), computed every frame.
Priority order when they conflict: smoothness > physical correctness > glass fidelity > decoration.

WORK IN 3 PHASES, one commit per phase. Before moving on, each phase must pass tsc, the build, the full Playwright suite (existing tests must stay unmodified) and report numbers (see MEASUREMENT). If a phase breaks the performance budget, fix that before starting the next.
  Phase 1: Section A (performance foundation).
  Phase 2: Section B (glass).
  Phase 3: Section C (physics), D (interaction), E (debug), F (tests).

KEEP: the composition and brand palette (violet #A855FF / magenta #FF5FD2 / blue #5B7BFF on near-black #05030A), the Skip/Enter flow, the poster fallback (update it to match the new glass look), reduced-motion behaviour, the onComplete contract, backend/routing untouched.

=====================================================
SECTION A: PERFORMANCE FOUNDATION
=====================================================
A1. FRAME CAP: the loop follows display refresh (144 Hz on my laptop). Cap rendering to 60 fps with a time accumulator (30 fps on the low tier). Pause completely when document.hidden or the canvas is off-screen. After Enter/Skip, stop the loop at once, dispose everything and cancel rAF (verify with renderer.info and a leak check across 5 mount/unmount cycles).
A2. POST-PROCESSING: drop the EffectComposer if possible; render straight to the canvas with antialias: true (MSAA on the default framebuffer), no float targets. If bloom is kept, run it only on the high tier at half or quarter resolution with fewer mips; otherwise use additive soft sprites at the beam entry, exit and the apex. Replace the grain shader pass with a tiled static noise texture in a CSS overlay (opacity about 0.05, mix-blend-mode: overlay).
A3. RESOLUTION: default pixelRatio = min(devicePixelRatio, 1.25) on desktop, 1.0 on mobile. Dynamic scaling: if the average frame time of the last 30 frames exceeds 1.3x the target, reduce the ratio by 0.1 (floor 0.75); raise it only after 120 stable frames.
A4. OVERDRAW: merge the incoming beam core + halo into ONE shader quad. Keep depthTest on where possible and avoid full-screen transparent layers. (The spectrum is NOT a static merged quad any more; it is the dynamic ribbon mesh from Section C, still one draw call.)
A5. HALO: put the big violet/magenta/blue halo behind the prism in a CSS radial-gradient layer behind a transparent canvas (alpha: true). Keep ONLY the glass-visible backdrop (lit horizon band + lit floor pool, see B1) as small feathered meshes inside the scene, because the transmission pass can only refract what is in the 3D scene.
A6. BAKE STATIC THINGS: build the PMREM environment once (dispose the generator afterwards), make the contact shadow a static texture (no per-frame canvas redraws), fake the floor reflection with a pre-made vertical-fade gradient (never a Reflector or a mirrored scene render).
A7. NO PER-FRAME ALLOCATIONS, NO REACT CHURN: reuse Vector3/Color/objects in the loop. No setState per frame; update the percentage and bar through refs / CSS variables at 10-15 Hz. Remove backdrop-filter and animated box-shadow/filter from overlay elements that sit over the canvas.
A8. STARTUP: show the static CSS/SVG poster instantly, start the dynamic import of the scene chunk at the top of main.tsx (or modulepreload it), initialise WebGL after first paint, call renderer.compileAsync(scene, camera) before the first rendered frame, and cross-fade poster -> live canvas only after 3 consecutive frames under budget. Do not mount Home's heavy animations (SpectrumBeam, useCinematicMotion, other rAF loops or WebGL) until the intro has unmounted; lazy-load Home chunks during idle time but keep them inactive.
A9. QUALITY TIERS (choose the starting tier from navigator.hardwareConcurrency, deviceMemory, pointer: coarse, prefers-reduced-motion, navigator.connection.saveData and the WEBGL_debug_renderer_info string; treat integrated/mobile GPUs as medium/low). Start at MEDIUM, step DOWN within the first 30 frames if slow, step up only after sustained headroom.
  - HIGH: real transmission glass (B2), half-res bloom, pixel ratio 1.25, 7 wavelengths.
  - MEDIUM (default): fake glass (B2), sprite glow, pixel ratio 1.0, 7 wavelengths.
  - LOW: fake glass, 30 fps, no bloom, 3 wavelengths (still from the solver), simplified reflections.
  Expose ?quality=low|medium|high and ?glass=real|fake to force variants for testing. When over budget, drop to fake glass BEFORE reducing the pixel ratio below 1.0.
A10. powerPreference: "default" (never "high-performance").

=====================================================
SECTION B: REAL TRANSPARENT GLASS (reference image attached)
=====================================================
The reference shows: back edges and the bottom edge visible through the front face, a faint double edge (glass thickness), thin bright white edge highlights, long soft reflection streaks, the background looking bent and brighter through the body, a rainbow path inside the glass with hot spots at entry and exit, a thick white incoming beam, a glossy vivid spectrum with a whiter hot core at the exit, and a lit glossy floor with a reflection and a coloured spill.
B1. GIVE THE GLASS SOMETHING TO SHOW (the main reason it renders black today): keep the top of the scene dark but add a soft lit horizon band behind the prism (lavender-white #CFC4FF, about 35-50 percent alpha core, feathered) and a lit violet-grey floor pool behind and under it. Build the env map ONCE from emissive softbox strips (a large white/lavender strip on the left, a cool blue strip on the right, a thin strip on top) so the faces get long streak reflections.
B2. MATERIAL (tiered):
  - HIGH (real): MeshPhysicalMaterial, transmission 1, thickness about 0.6, ior 1.5, roughness 0, attenuationColor #D9D0FF, attenuationDistance about 3, envMapIntensity about 2, dispersion OFF, a very light tint, renderer.transmissionResolutionScale = 0.5 (or a reduced transmission target on older three versions), only the floor and the backdrop in the transmission pass.
  - MEDIUM/LOW (fake, no transmission pass): two meshes. First a BackSide mesh, dim lavender tint with env reflection at about 0.25 alpha. Second a FrontSide fresnel shader: alpha = 0.06 + pow(1 - dot(N, V), 3) * 0.9, colour from the env map, plus a fake refraction sampling a small baked gradient backdrop texture (matching the real scene) with a UV offset from the normal and slightly different offsets for R/G/B (chromatic fringe).
  - Never use the old dark/black emissive tint on the faces.
B3. EDGES: 9 thin lines. Front edges bright white-lavender (about 0.9). Back edges visible through the glass at about 0.35 (depthTest false for these only). An inner offset copy of the front edges (about 1.5 percent inward, about 0.25 alpha) for the thickness double-line. The magenta -> violet -> blue gradient stays only as a subtle tint on the outer rims. Draw each edge once.
B4. INTERNAL LIGHT PATH, floor and beam looks: the internal rainbow path (from Section C solver output) is an additive ribbon about 4-6 percent of the base width with soft edges and bright hot spots at P1 and P2, drawn after the glass with depthTest false. The incoming beam is about 2x thicker than before with a white-hot core and a soft edge, bold until about 85 percent of its length then tapering softly into the entry point. The floor is glossy dark violet-grey with the fake reflection and a soft contact shadow, plus a soft coloured spill from the spectrum.

=====================================================
SECTION C: REAL OPTICS (per-frame solver)
=====================================================
Today the entry/exit points are hard-coded local coordinates on the prism and the fan angle is only driven by the pointer, so the light is glued to the prism. Replace that with a solver.
C1. NEW MODULE src/prismOptics.ts: pure TypeScript, no three.js dependency, zero allocations per call (preallocated Float32Arrays/tuples). Inputs: the prism's world transform (position, rotation) with its geometry (equilateral triangle cross-section, depth D, apex angle A = 60 degrees), the fixed world-space beam (origin O off-screen left, unit direction d, finite width w), and a wavelength list. Output per wavelength: entry point P1, internal bounce points, exit point P2, exit direction, intensity, beam width, plus flags (missed, totalInternalReflection, escapedViaBase). The index of refraction must be overridable (for tests).
C2. PHYSICS, vector form, correct in full 3D (also when the prism is tilted or yawed):
  - Intersect the beam with the prism's face planes (local planes transformed by matrixWorld each frame) and check the hit lies inside the face's finite rectangle. The entry face is the front-facing one hit first. If the beam misses, it continues straight and NO spectrum is produced. Fade over a small distance near face edges (smoothstep) so nothing pops.
  - Refraction at each interface (Snell, vector form): unit incident I, unit normal N facing the incident side, eta = n1/n2, cosI = -dot(N, I), k = 1 - eta^2 * (1 - cosI^2). If k < 0: TOTAL INTERNAL REFLECTION, T = I + 2*cosI*N, continue inside (max 4 bounces; the ray may leave through any face including the base, or be absorbed). Else T = eta*I + (eta*cosI - sqrt(k))*N.
  - DISPERSION: Cauchy n(lambda) = A + B / lambda^2 (lambda in micrometres), crown glass A = 1.5046, B = 0.00420, with an ARTISTIC GAIN g (default 6, configurable): n_used = n_mean + g * (n(lambda) - n_mean). Violet MUST bend more than red. Wavelengths (nm): 650, 600, 575, 530, 490, 460, 420.
  - FRESNEL (Schlick): R0 = ((n-1)/(n+1))^2, R = R0 + (1-R0)*(1-cosTheta)^5; transmitted intensity = (1-R) at each interface. Draw a faint REFLECTED ray off the entry face with intensity R.
  - Beam width changes by cos(theta_out)/cos(theta_in) at each refraction.
  - Floor: a downward-exiting ray is intersected with y = 0; it ends in a soft coloured light pool plus a faint glossy reflected ray (about 10 percent). Rays that never hit the floor continue to the screen edge with a smooth fade (no hard cut).
C3. WHAT THE USER MUST SEE WHEN MOVING THE PRISM (comes from the math; do not fake any of it):
  - The entry point P1 slides along the face as the prism translates or rotates, and the white beam always ends exactly on the glass surface.
  - Rotating swings the whole fan; it narrows or widens (real angular dispersion); the colour order stays red (least bent) to violet (most bent).
  - Rotating one way, deviation decreases toward the angle of MINIMUM DEVIATION (symmetric passage), the fan flattens, then reverses and grows again.
  - Rotating far enough, the exit passes the critical angle and the spectrum disappears by TOTAL INTERNAL REFLECTION, violet cutting out first (smaller critical angle), with the light reflecting inside and possibly leaving through the base. Use a 1-2 degree smoothstep window so nothing flickers.
  - Moving the prism so the beam misses it: the beam passes straight through the air; no spectrum, no internal path.
  - Tilting/yawing sends rays out of plane correctly because the refraction is 3D.
C4. RENDERING (one draw call each, additive, depthWrite false):
  - Spectrum: ONE dynamic BufferGeometry with 7 ribbons (4 vertices each) rewritten every frame from the solver output (origin P2(lambda), direction, width, intensity), alpha fade along the length, a whiter hot core near the exit, glossy bands, a smooth fade-out with no hard cuts, depthTest on (so the ribbons are occluded correctly behind the prism).
  - Internal path: one dynamic geometry from P1 through the bounce points to P2(lambda) per wavelength; colours separate progressively after the first refraction; hot spots at P1 and P2 from the solver intensity; brightness also scales with loading progress.
  - Reflected beam and floor pools: small additive sprites/ribbons from the same solver.
  - Frame order: update prism transform (drag inertia) -> updateMatrixWorld -> solve optics -> upload geometry -> render. The light must respond in the SAME frame (no smoothing on the light itself; the prism's own inertia gives smoothness).

=====================================================
SECTION D: INTERACTION
=====================================================
Keep drag-to-rotate with inertia and pointer tilt. Add translation: shift-drag on desktop, two-finger drag on touch, or a small "ROTATE / MOVE" toggle (default ROTATE), limited to a range where the beam can still hit the prism. Hint text: "DRAG TO ROTATE / SHIFT-DRAG TO MOVE" (hidden completely at 100 percent). Idle motion must stay under 1 degree so the resting composition looks good. With reduced motion: no auto-rotation or flash, but manual drag still works.

=====================================================
SECTION E: DEBUG
=====================================================
?debugOptics=1 shows an overlay with face normals, incidence/refraction angles at P1 and P2, the current deviation angle (degrees) for 650 nm and 420 nm, a "TIR" badge when it triggers, plus the current tier, pixel ratio and frame/GPU times. Nothing from it ships without the flag.

=====================================================
SECTION F: TESTS (node:test, existing setup; do not modify existing tests)
=====================================================
Test prismOptics.ts alone, using an explicit fixed n (gain g = 0) where a single index is needed:
  - n = 1.5, A = 60 degrees, symmetric passage: deviation = 2*asin(1.5*sin(30 deg)) - 60 deg = 37.18 degrees (tolerance 0.05).
  - Entry incidence 30 degrees exits (internal incidence at the exit about 40.5 degrees, below the critical angle 41.81 degrees); entry incidence 25 degrees gives TIR at the exit face.
  - With the Cauchy model and the default gain, violet deviation > red deviation for the same geometry; with g = 0 all wavelengths collapse into one ray.
  - A beam that misses the prism returns missed = true and produces no spectrum.
  - Energy: transmitted + reflected intensity at each interface sums to 1 (within 1e-6).
  - No per-call allocations (10,000 solves, heap flat).

=====================================================
MEASUREMENT (required after each phase, desktop and a real mid-range phone)
=====================================================
Report real cost, not rAF intervals: Chrome DevTools Performance with GPU enabled, the Chrome Task Manager GPU process, EXT_disjoint_timer_query_webgl2 for GPU ms per frame where available, and renderer.info draw calls/triangles. Also: long tasks over 50 ms in the first 3 s via PerformanceObserver("longtask") (target zero after first paint); time to first visible poster under 300 ms; time to live canvas under 1.5 s on a fast connection.
Budgets: main-thread work per frame under 4 ms (the optics solver under 0.1 ms of that); GPU under about 8 ms per frame at 1440x900 on an integrated GPU for the fake-glass tier and under about 12 ms for real-transmission; a stable 60 fps cap (not 144); laptop fans must not spin up during the 2-3 s intro. Also test with the browser forced to the integrated GPU and with 4x CPU throttling, and on a real phone via chrome://inspect.

=====================================================
ACCEPTANCE
=====================================================
1. Smoothness: the numbers above are met, no hang at load, the poster shows instantly and cross-fades to the live canvas, the loop stops and disposes on exit.
2. Glass: in both ?glass=real and ?glass=fake (desktop 1440x900 and mobile 390x844) the front face is clearly see-through and never black; the back/bottom edge is visible through it; there are bright edge highlights and streak reflections; the backdrop looks bent/brighter inside the body; a rainbow path with bright ends is visible inside; the floor shows a reflection and a coloured spill. Send the screenshots next to the reference image.
3. Physics: screen recording or frame sequences showing the fan swinging as the prism rotates, the minimum-deviation turnaround, the spectrum fading by TIR (violet first), and the beam passing straight through when it misses. A grep proves no hard-coded entry/exit coordinates remain and the light is not parented to the prism.
4. Unit tests pass with the numbers above; all existing tests (backend + Playwright) pass unmodified; tsc and the production build succeed.
5. Summarise the files changed, the trade-offs and the before/after performance table.