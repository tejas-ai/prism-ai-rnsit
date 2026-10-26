// R0 only: standalone HTML/SVG design boards. No app imports, WebGL or backend.
import { chromium } from '@playwright/test';
import sharp from 'sharp';
import ts from 'typescript';
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir, cp } from 'node:fs/promises';
import { resolve, extname, sep } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const out = resolve(root, 'artifacts/intro-redesign');
const doc = resolve(root, 'docs/prism-intro');
await mkdir(out, { recursive: true });
await mkdir(doc, { recursive: true });
await cp(resolve(doc, 'fonts'), resolve(out, 'fonts'), { recursive: true });
await cp(resolve(root, 'public/art/prism-world.webp'), resolve(out, 'home-art.webp'));

// Extract actual call expressions, including regexes/templates and dynamic names.
const protectedTests = ['tests/prism-intro-screen.spec.ts', 'tests/mobile-polish.spec.ts', 'tests/stabilization.spec.ts'];
const contractMethods = /^(locator|getByRole|getByLabel|getByText|getByTestId|getByPlaceholder|getByAltText|getByTitle|querySelector|querySelectorAll|getAttribute|toHaveText|toContainText|toHaveAttribute|toHaveCSS|toHaveValue|toContain|toHaveURL|fill|pressSequentially|selectOption|toEqual|toBe)$/;
const inventory = [];
for (const file of protectedTests) {
  const source = await readFile(resolve(root, file), 'utf8');
  const parsed = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const calls = [];
  const visit = node => {
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression) && contractMethods.test(node.expression.name.text)) {
      calls.push({ line: parsed.getLineAndCharacterOfPosition(node.getStart()).line + 1, method: node.expression.name.text, expression: node.getText(parsed).replace(/\s+/g, ' ') });
    }
    ts.forEachChild(node, visit);
  };
  visit(parsed);
  inventory.push({ file, sha256: createHash('sha256').update(source).digest('hex'), calls });
}
await writeFile(resolve(doc, 'test-contracts.json'), JSON.stringify(inventory, null, 2));
await writeFile(resolve(doc, 'TEST-CONTRACTS.md'), `# Existing test contracts — generated from source\n\nDo not edit the source tests. Exact call expressions retain regex flags, punctuation, options and dynamic expressions. The inventory includes CSS/DOM selectors, role/name queries, labels, text and attribute assertions, and route expectations.\n\n${inventory.map(item => `## ${item.file}\n\nSHA-256: \`${item.sha256}\`\n\n${item.calls.map(call => `- Line ${call.line}: \`${call.expression.replaceAll('`', '\\`')}\``).join('\n')}`).join('\n\n')}\n\n## Resolved dynamic values and additional preserved intro markup\n\n- \`getByLabel(label, { exact: true })\`: Short description; Problem statement; Your solution.\n- Carousel text templates remain \`2 / \${cardCount}\` and \`1 / \${cardCount}\`.\n- Route template paths: /events, /projects, /promptverse.\n- Intro dialog: role=dialog, aria-modal=true, aria-label=Enter PRISM AI, data-testid=prism-entrance.\n- Skip button: aria-label=Skip intro. CTA: aria-label=Enter the PRISM AI.\n- Intro host: #prism-intro-root. Existing opt-out, forced-intro query, test bypass, Escape, URL cleanup, focus and onComplete contracts stay intact.\n`);

const bands = ['#FF3B4E', '#FF8A3D', '#FFD84A', '#4BE38A', '#35C9FF', '#4F6BFF', '#A957FF'];
const states = [0, 15, 37, 62, 85, 100, 'exit-mid', ...[0,100,250,500,900].map(ms => `exit-${ms}ms`)];
const isExit = state => String(state).startsWith('exit-');
const exitTime = state => state === 'exit-mid' ? 500 : Number(String(state).match(/exit-(\d+)ms/)?.[1] || 0);
const viewports = [
  { name: 'desktop', width: 1440, height: 900 },
  { name: 'tablet', width: 768, height: 1024 },
  { name: 'mobile', width: 390, height: 844 },
  { name: 'large-desktop', width: 1920, height: 1080 },
  { name: 'ultrawide', width: 2560, height: 1080 },
  { name: 'landscape-phone', width: 844, height: 390 },
];
const xml = value => String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const statusFor = p => p < 15 ? 'IGNITING SOURCE' : p < 40 ? 'ALIGNING OPTICS' : p < 70 ? 'SPLITTING THE SPECTRUM' : p < 100 ? 'CALIBRATING' : 'OPTICS CALIBRATED';

function artwork({ width: w, height: h }, state) {
  const exit = isExit(state);
  const p = exit ? 100 : state;
  if (exit && exitTime(state) >= 250) return '';
  const mobile = w <= 640;
  const portrait = h > w;
  // Desktop prism sizing: 38-42% of viewport height (0.40 * h)
  const size = h * (mobile ? .27 : portrait ? .34 : .40);
  const cx = w * (mobile ? .24 : portrait ? .36 : .46);
  const base = h * (portrait && !mobile ? .70 : .72);
  const top = base - size;
  const half = size / Math.sqrt(3);

  // Extruded 3D prism offset (dx, dy)
  const dx = size * .095, dy = -size * .035;

  // Front face corners
  const A = `${cx},${top}`;
  const B = `${cx - half},${base}`;
  const C = `${cx + half},${base}`;

  // Back face corners
  const Abk = `${cx + dx},${top + dy}`;
  const Bbk = `${cx - half + dx},${base + dy}`;
  const Cbk = `${cx + half + dx},${base + dy}`;

  // Ray entry & exit coordinates
  const entry = { x: cx - half * .58, y: top + size * .58 };
  const end = { x: cx + half * .64, y: top + size * .64 };
  const start = { x: w * .025, y: entry.y - Math.tan(Math.PI / 18) * (entry.x - w * .025) };

  const rim = p === 0 ? .12 : p === 15 ? .65 : 1;
  const light = p < 15 ? 0 : p < 37 ? .18 : .35 + .65 * p / 100;
  const spectrum = p < 62 ? 0 : p === 62 ? .66 : 1;
  const head = p === 15 ? .12 : p === 37 ? 1 : 1;
  const sourceX = start.x + (entry.x - start.x) * head;
  const sourceY = start.y + (entry.y - start.y) * head;

  const fadeEnd = Math.min(w * 1.05, end.x + w * .62);
  const railAngle = .55 + .45 * p / 100;

  // Continuous glossy spectrum fan: contiguous wedges sharing adjacent boundary lines
  const distance = fadeEnd - end.x;
  const thetaStart = (exit ? 2 : 6);
  const deltaTheta = (exit ? 4.6 : 3.6) * railAngle;

  const rayWedges = bands.map((color, i) => {
    const angle1 = (thetaStart + i * deltaTheta) * Math.PI / 180;
    const angle2 = (thetaStart + (i + 1) * deltaTheta) * Math.PI / 180;
    const yTop = Math.min(h * .88, end.y + Math.tan(angle1) * distance);
    const yBottom = Math.min(h * .88, end.y + Math.tan(angle2) * distance);

    return `
      <linearGradient id="band-${i}" gradientUnits="userSpaceOnUse" x1="${end.x}" y1="${end.y}" x2="${fadeEnd}" y2="${(yTop + yBottom) / 2}">
        <stop offset="0" stop-color="#ffffff"/>
        <stop offset=".04" stop-color="#ffffff" stop-opacity=".95"/>
        <stop offset=".12" stop-color="${color}"/>
        <stop offset=".70" stop-color="${color}" stop-opacity=".85"/>
        <stop offset="1" stop-color="${color}" stop-opacity="0"/>
      </linearGradient>
      <!-- Contiguous glossy ribbon wedge -->
      <polygon points="${end.x},${end.y} ${fadeEnd},${yTop} ${fadeEnd},${yBottom}" fill="url(#band-${i})" opacity="${.82 * spectrum}"/>
      <!-- Soft bloom ribbon along boundary -->
      <line x1="${end.x}" y1="${end.y}" x2="${fadeEnd}" y2="${(yTop + yBottom) / 2}" stroke="url(#band-${i})" stroke-width="${exit ? 16 : 4}" opacity="${.45 * spectrum}" filter="url(#soft)"/>
    `;
  }).join('');

  return `<svg class="art" viewBox="0 0 ${w} ${h}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <!-- Background Ambient Halo behind canvas -->
      <radialGradient id="halo"><stop stop-color="#A855FF" stop-opacity=".06"/><stop offset="1" stop-color="#05030A" stop-opacity="0"/></radialGradient>

      <!-- Wide Feathered Horizon Band extending across the entire scene beyond the prism -->
      <radialGradient id="horizon-band" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#CFC4FF" stop-opacity=".28"/>
        <stop offset="25%" stop-color="#A855FF" stop-opacity=".15"/>
        <stop offset="65%" stop-color="#3D2860" stop-opacity=".05"/>
        <stop offset="100%" stop-color="#05030A" stop-opacity="0"/>
      </radialGradient>

      <!-- Lit Floor Pool under the prism -->
      <radialGradient id="pool" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#553a7a" stop-opacity=".22"/>
        <stop offset="45%" stop-color="#281a42" stop-opacity=".10"/>
        <stop offset="100%" stop-color="#05030A" stop-opacity="0"/>
      </radialGradient>

      <!-- Soft Radial Sprites for Entry/Exit Flares (No square clipped plane) -->
      <radialGradient id="flare"><stop stop-color="#fff"/><stop offset=".12" stop-color="#fff" stop-opacity=".9"/><stop offset=".35" stop-color="#D9D0FF" stop-opacity=".35"/><stop offset="1" stop-color="#D9D0FF" stop-opacity="0"/></radialGradient>

      <!-- Floor Spectral Spill -->
      <radialGradient id="spill"><stop stop-color="#35C9FF" stop-opacity=".16"/><stop offset=".4" stop-color="#A957FF" stop-opacity=".06"/><stop offset="1" stop-color="#05030A" stop-opacity="0"/></radialGradient>

      <!-- Distinct Face Gradients for Extruded Solid -->
      <!-- Front Face: dark reflective glass with vertical sheen -->
      <linearGradient id="face" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#f3edff" stop-opacity=".14"/>
        <stop offset="35%" stop-color="#a892d1" stop-opacity=".05"/>
        <stop offset="80%" stop-color="#48336d" stop-opacity=".08"/>
        <stop offset="100%" stop-color="#281a42" stop-opacity=".12"/>
      </linearGradient>

      <!-- Right Side Face: illuminated cool lavender slab -->
      <linearGradient id="side-right" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#e8e2fa" stop-opacity=".22"/>
        <stop offset="45%" stop-color="#cfc4ff" stop-opacity=".14"/>
        <stop offset="100%" stop-color="#a855ff" stop-opacity=".06"/>
      </linearGradient>

      <!-- Left Side Face: deep violet internal glass reflection -->
      <linearGradient id="side-left" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="#5b7bff" stop-opacity=".09"/>
        <stop offset="60%" stop-color="#382159" stop-opacity=".05"/>
        <stop offset="100%" stop-color="#1b0f2e" stop-opacity=".03"/>
      </linearGradient>

      <!-- Base Slab Face: grounding tint -->
      <linearGradient id="side-base" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="#26173d" stop-opacity=".12"/>
        <stop offset="100%" stop-color="#0a0514" stop-opacity=".05"/>
      </linearGradient>

      <!-- Incident White Beam Gradient -->
      <linearGradient id="beam"><stop stop-color="#fff" stop-opacity=".1"/><stop offset=".28" stop-color="#fff" stop-opacity=".85"/><stop offset="1" stop-color="#fff"/></linearGradient>

      <!-- Internal Rainbow Path Gradient connecting entry to exit -->
      <linearGradient id="internal"><stop offset="0%" stop-color="#fff"/><stop offset="25%" stop-color="#ffd84a"/><stop offset="55%" stop-color="#4be38a"/><stop offset="80%" stop-color="#35c9ff"/><stop offset="100%" stop-color="#a957ff"/></linearGradient>

      <!-- Floor Reflection Fade -->
      <linearGradient id="reflection" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#D9D0FF" stop-opacity=".35"/><stop offset=".25" stop-color="#D9D0FF" stop-opacity=".12"/><stop offset="1" stop-color="#D9D0FF" stop-opacity="0"/></linearGradient>
      <mask id="reflection-mask"><rect x="0" y="${base}" width="${w}" height="${size * .36}" fill="url(#reflection)"/></mask>

      <!-- Soft Gaussian Blur Filter -->
      <filter id="soft" x="-40%" y="-200%" width="180%" height="500%"><feGaussianBlur stdDeviation="${Math.max(1.8, size * .011)}"/></filter>
    </defs>

    <!-- Ambient CSS Halo representation -->
    <ellipse cx="${cx}" cy="${base - size * .5}" rx="${size * 1.5}" ry="${size * 1.15}" fill="url(#halo)"/>

    <!-- Wide Feathered Horizon Band extending across the entire scene beyond both sides of the prism -->
    <rect x="0" y="${base - size * .08}" width="${w}" height="${size * .16}" fill="url(#horizon-band)"/>

    <!-- Lit Floor Pool on the ground -->
    <ellipse cx="${cx}" cy="${base + size * .13}" rx="${size * 1.45}" ry="${size * .12}" fill="url(#pool)"/>

    <!-- Contact Shadow directly under the prism base -->
    <ellipse cx="${cx}" cy="${base + size * .014}" rx="${half * 1.02}" ry="${size * .022}" fill="#010003" opacity=".92"/>

    <!-- Soft Floor Reflection of the Prism -->
    <rect x="${cx-half}" y="${base}" width="${half*2}" height="${size*.4}" fill="url(#reflection)" filter="url(#soft)"/>

    <!-- Extruded Prism Solid: Faint Tinted Fills on All Faces -->
    <!-- Intro prism fades within 250ms of exit, represented by low opacity in exit-mid -->
    <g opacity="${exit ? Math.max(0,1-exitTime(state)/250) : rim}">
      <!-- Bottom Base Slab Face -->
      <polygon points="${B} ${Bbk} ${Cbk} ${C}" fill="url(#side-base)"/>

      <!-- Left Side Slab Face (seen through glass) -->
      <polygon points="${A} ${Abk} ${Bbk} ${B}" fill="url(#side-left)"/>

      <!-- Right Side Slab Face -->
      <polygon points="${A} ${Abk} ${Cbk} ${C}" fill="url(#side-right)"/>

      <!-- Front Triangular Face -->
      <polygon points="${A} ${C} ${B}" fill="url(#face)"/>

      <!-- Back Triangle Edges (visible through clear glass) -->
      <polygon points="${Abk} ${Cbk} ${Bbk}" fill="none" stroke="#D9D0FF" stroke-width=".9" stroke-opacity=".36"/>

      <!-- Three Connecting Edges connecting front & back corners (ONE extruded solid) -->
      <line x1="${cx}" y1="${top}" x2="${cx + dx}" y2="${top + dy}" stroke="#D9D0FF" stroke-width=".95" stroke-opacity=".52"/>
      <line x1="${cx - half}" y1="${base}" x2="${cx - half + dx}" y2="${base + dy}" stroke="#D9D0FF" stroke-width=".95" stroke-opacity=".52"/>
      <line x1="${cx + half}" y1="${base}" x2="${cx + half + dx}" y2="${base + dy}" stroke="#D9D0FF" stroke-width=".95" stroke-opacity=".52"/>

      <!-- Front Edge Highlights (Single, razor-sharp line) -->
      <polygon points="${A} ${C} ${B}" fill="none" stroke="#f6f2ff" stroke-width="1.2" stroke-opacity=".92"/>

      <!-- Deliberate 1.5% Inner Thickness Offset Line -->
      <polygon points="${cx},${top + size * .015} ${cx + half * .977},${base - size * .009} ${cx - half * .977},${base - size * .009}" fill="none" stroke="#D9D0FF" stroke-width=".6" stroke-opacity=".25"/>
    </g>

    <!-- Incident Beam and Internal Path -->
    <g opacity="${light}">
      <!-- Incident Beam Halo and Core -->
      <path d="M ${start.x} ${start.y} L ${sourceX} ${sourceY}" stroke="url(#beam)" stroke-width="${Math.max(5, size * .024)}" filter="url(#soft)" opacity=".5"/>
      <path d="M ${start.x} ${start.y} L ${sourceX} ${sourceY}" stroke="url(#beam)" stroke-width="${Math.max(1.8, size * .006)}"/>
      <circle cx="${start.x}" cy="${start.y}" r="${size * .028}" fill="url(#flare)"/>

      <!-- Entry Flare (Round soft radial sprite) -->
      ${p >= 37 ? `<circle cx="${entry.x}" cy="${entry.y}" r="${size * .065}" fill="url(#flare)"/>` : ''}

      <!-- Internal Path connecting entry to exit through glass -->
      ${p >= 62 ? `<path d="M ${entry.x} ${entry.y} L ${end.x} ${end.y}" stroke="url(#internal)" stroke-width="2.2" opacity=".88"/>` : ''}
    </g>

    <!-- Floor Spectral Spill -->
    <ellipse cx="${end.x + size * .5}" cy="${base + size * .09}" rx="${size * .9}" ry="${size * .14}" fill="url(#spill)" opacity="${spectrum}"/>

    <!-- Continuous Glossy Spectrum Bands Fan -->
    ${rayWedges}

    <!-- Exit Flare (Round soft radial sprite) -->
    ${p >= 62 ? `<circle cx="${end.x}" cy="${end.y}" r="${size * .065}" fill="url(#flare)" opacity="${exit ? .7 : .95}"/>` : ''}
  </svg>`;
}

function html(viewport, state) {
  const p = isExit(state) ? 100 : state;
  const exit = isExit(state);
  const segmentHtml = bands.map((color, i) => `<span class="segment" style="--band:${color};--fill:${Math.max(0, Math.min(1, p / 100 * 7 - i))}"><i></i></span>`).join('');
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>R0 storyboard · ${viewport.name} · ${state}</title>
  <link rel="preload" href="fonts/space-grotesk-latin.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="fonts/jetbrains-mono-latin.woff2" as="font" type="font/woff2" crossorigin>
  <style>
  @font-face{font-family:Space;src:url('fonts/space-grotesk-latin.woff2') format('woff2');font-weight:300 700;font-display:swap}
  @font-face{font-family:Mono;src:url('fonts/jetbrains-mono-latin.woff2') format('woff2');font-weight:100 800;font-display:swap}
  :root{--intro-bg:#05030A;--intro-text:#EEF0F7;--intro-muted:#B4A8D6;--intro-glass:#D9D0FF;--intro-violet:#A855FF;--intro-magenta:#FF5FD2;--intro-blue:#5B7BFF;--intro-hairline:rgba(255,255,255,.12);--intro-pill:999px}
  *{box-sizing:border-box}body{margin:0;background:var(--intro-bg);color:var(--intro-text);font-family:Space,sans-serif}button{font:inherit;cursor:default}button:focus-visible{outline:2px solid var(--intro-violet);outline-offset:3px}
  .intro{position:relative;width:100vw;height:100vh;overflow:hidden;background:#05030A}.art{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
  .header{position:absolute;top:24px;left:24px;right:24px;height:44px;z-index:2}.wordmark{position:absolute;left:50%;top:10px;transform:translateX(-50%);display:flex;align-items:center;gap:14px;white-space:nowrap;height:24px;font-weight:700}.name{font-size:14px;letter-spacing:.34em}.divider{color:var(--intro-muted);font-weight:500}.club{font:500 12px Mono,monospace;letter-spacing:.14em;color:var(--intro-muted)}.short{display:none}
  .skip{position:absolute;right:0;top:0;height:44px;padding:0 19px;white-space:nowrap;background:#0D0914;border:1px solid var(--intro-hairline);border-radius:var(--intro-pill);font:500 12px Space,sans-serif;color:var(--intro-text)}.skip span{margin-left:8px}
  .hint{position:absolute;top:96px;left:50%;transform:translateX(-50%);padding:9px 14px;white-space:nowrap;border:1px solid var(--intro-hairline);border-radius:var(--intro-pill);font:400 11px Mono,monospace;letter-spacing:.07em;color:var(--intro-muted)}
  .footer{position:absolute;bottom:24px;left:50%;transform:translateX(-50%);width:min(492px,calc(100% - 48px));height:116px;display:flex;flex-direction:column;align-items:center;z-index:2}.status{margin:0 0 16px;font:400 12px/18px Mono,monospace;letter-spacing:.14em;text-align:center;color:var(--intro-muted)}.action{height:48px;width:100%;display:flex;align-items:center;justify-content:center}.rail{display:flex;gap:6px;flex:1;align-items:center}.segment{position:relative;flex:1;height:3px;background:#22192f;overflow:hidden;border-radius:2px}.segment i{display:block;width:calc(var(--fill)*100%);height:100%;background:var(--band)}.percentage{font:500 13px Mono,monospace;font-variant-numeric:tabular-nums;width:46px;text-align:right;margin-left:16px;color:var(--intro-text)}.enter{height:48px;min-width:222px;padding:0 30px;border:0;border-radius:var(--intro-pill);background:#fff;color:#05030A;font:700 13px Space,sans-serif;letter-spacing:.13em;outline:1px solid #A855FF;outline-offset:4px;box-shadow:0 0 24px #A855FF18}.tagline{margin:12px 0 0;white-space:nowrap;font:400 11px/16px Mono,monospace;letter-spacing:.10em;color:var(--intro-muted)}
  .home-underlay{position:absolute;inset:0;background:linear-gradient(90deg,#05030A88,transparent),url('home-art.webp') center/cover;opacity:.65}.home-copy{position:absolute;left:9%;top:26%;font-size:clamp(40px,5.5vw,100px);font-weight:700;line-height:1.05;color:#EEF0F7;opacity:.35;letter-spacing:-.05em}.exit-mid .art{opacity:.95}.exit-mid .header,.exit-mid .footer{opacity:.20}
  @media(max-width:640px){.header{top:16px;left:24px;right:24px;height:92px}.wordmark{top:68px;height:20px;gap:10px}.name{font-size:13px;letter-spacing:.24em}.club{font-size:11px;letter-spacing:.1em}.full{display:none}.short{display:inline}.skip{height:44px;padding:0 16px}.hint{top:136px;font-size:11px;padding:9px 12px;letter-spacing:.035em}.tagline{font-size:11px;letter-spacing:.07em}.home-copy{left:8%;top:28%;font-size:46px}.footer{height:116px}.status{font-size:12px;letter-spacing:.11em}}
  @media(max-height:499px){.header{top:16px}.hint{display:none}.footer{height:48px;bottom:16px;width:min(720px,calc(100% - 48px));flex-direction:row;gap:22px}.status{margin:0;white-space:nowrap;font-size:12px}.action{flex:1}.tagline{display:none}.enter{height:44px;min-width:206px}.home-copy{top:25%;font-size:56px}}
  </style></head><body><section class="intro ${exit ? 'exit-mid' : ''}" role="dialog" aria-modal="true" aria-label="Enter PRISM AI" data-testid="prism-entrance">
  ${exit && exitTime(state) >= 250 ? '<div class="home-underlay"></div><div class="home-copy">Stay curious.<br>Build what’s<br>next.</div>' : ''}
  ${artwork(viewport, state)}
  ${exit ? `<style>.home-underlay{opacity:${Math.min(1,.6+exitTime(state)/2250)}}.exit-mid .header,.exit-mid .footer{opacity:${Math.max(0,1-exitTime(state)/250)}}.exit-mid .art{opacity:1}</style>` : ''}
  <header class="header"><button class="skip" aria-label="Skip intro">Skip intro<span aria-hidden="true">↗</span></button><div class="wordmark"><span class="name">PRISM AI</span><span class="divider">|</span><span class="club"><span class="full">RNSIT AI CLUB</span><span class="short">RNSIT AI</span></span></div></header>
  ${p < 100 ? '<div class="hint">DRAG TO ROTATE / MOVE TO BEND THE LIGHT</div>' : ''}
  <footer class="footer"><p class="status">${statusFor(p)}</p><div class="action">${p === 100 ? '<button class="enter" aria-label="Enter the PRISM AI">ENTER PRISM AI</button>' : `<div class="rail" role="progressbar" aria-label="Intro loading progress" aria-valuenow="${p}" aria-valuemin="0" aria-valuemax="100">${segmentHtml}</div><span class="percentage">${p}%</span>`}</div><p class="tagline" style="visibility:${p === 100 ? 'visible' : 'hidden'}">ONE BEAM. EVERY WAVELENGTH.</p></footer>
  </section></body></html>`;
}

const serve = createServer(async (request, response) => {
  const path = resolve(out, '.' + decodeURIComponent(new URL(request.url, 'http://localhost').pathname));
  if (!path.startsWith(out + sep)) { response.writeHead(403).end(); return; }
  try {
    const body = await readFile(path);
    response.setHeader('Content-Type', ({ '.html': 'text/html', '.woff2': 'font/woff2', '.webp': 'image/webp', '.png': 'image/png' })[extname(path)] || 'application/octet-stream');
    response.end(body);
  } catch { response.writeHead(404).end(); }
});
await new Promise(done => serve.listen(0, '127.0.0.1', done));
let browser;
const frames = [];
try {
  browser = await chromium.launch({ channel: 'msedge', headless: true });
  for (const viewport of viewports) {
    const page = await browser.newPage({ viewport: { width: viewport.width, height: viewport.height }, deviceScaleFactor: 1 });
    for (const state of states) {
      const name = `${viewport.name}-${state}`;
      await writeFile(resolve(out, name + '.html'), html(viewport, state));
      await page.goto(`http://127.0.0.1:${serve.address().port}/${name}.html`);
      await page.evaluate(() => document.fonts.ready);
      if (state === 100) await page.getByRole('button', { name: 'Enter the PRISM AI', exact: true }).focus();
      const checks = await page.evaluate(() => {
        const mark = document.querySelector('.wordmark').getBoundingClientRect();
        const skip = document.querySelector('.skip').getBoundingClientRect();
        const clearance = Math.max(skip.left - mark.right, mark.left - skip.right, mark.top - skip.bottom, skip.top - mark.bottom);
        return { noHorizontalOverflow: document.documentElement.scrollWidth <= innerWidth, wordmarkSkipClearance: clearance, wordmarkCentered: Math.abs((mark.left + mark.right) / 2 - innerWidth / 2) < 1, fontsLoaded: document.fonts.check('700 14px Space') && document.fonts.check('400 12px Mono'), status: document.querySelector('.status').textContent, segments: [...document.querySelectorAll('.segment')].map(e => Number(e.style.getPropertyValue('--fill'))), hintHidden: !document.querySelector('.hint') || getComputedStyle(document.querySelector('.hint')).display === 'none', hasCTA: Boolean(document.querySelector('.enter')), ctaFocused: document.activeElement?.classList.contains('enter') || false };
      });
      if (!checks.noHorizontalOverflow || !checks.wordmarkCentered || checks.wordmarkSkipClearance < 24 || !checks.fontsLoaded) throw new Error(`Layout check failed: ${name} ${JSON.stringify(checks)}`);
      const p = isExit(state) ? 100 : state;
      const expected = bands.map((_, i) => Math.max(0, Math.min(1, p / 100 * 7 - i)));
      if (checks.status !== statusFor(p) || checks.hasCTA !== (p === 100) || (p < 100 && JSON.stringify(checks.segments) !== JSON.stringify(expected)) || (p === 100 && !checks.hintHidden) || (state === 100 && !checks.ctaFocused)) throw new Error(`State check failed: ${name}`);
      await page.screenshot({ path: resolve(out, name + '.png') });
      frames.push({ name, state, viewport, checks });
    }
    await page.close();
    console.log(`Captured ${viewport.name}: ${states.length} frames.`);
  }
} finally {
  await browser?.close();
  await new Promise(done => serve.close(done));
}

// Sharp composes screenshots; it does not synthesize or retouch the artwork.
async function sheet(name, selected, columns, cellW, imageH) {
  const gutter = 18, titleH = 116, labelH = 52, cellH = imageH + labelH;
  const rows = Math.ceil(selected.length / columns);
  const width = columns * cellW + (columns + 1) * gutter;
  const height = titleH + rows * (cellH + gutter) + 36;
  const layers = [];
  const heading = `<svg width="${width}" height="${height}" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#100c18"/><text x="22" y="37" fill="#B4A8D6" font-family="sans-serif" font-size="13" letter-spacing="3">PRISM AI / RNSIT · R0 DESIGN REVIEW</text><text x="22" y="76" fill="#EEF0F7" font-family="sans-serif" font-size="28">ONE BEAM, EVERY WAVELENGTH.</text><text x="${width-22}" y="100" text-anchor="end" fill="#B4A8D6" font-family="sans-serif" font-size="12">STATIC HTML / SVG STUDIES · NOT LIVE WEBGL · 25 OCT 2026</text></svg>`;
  layers.push({ input: Buffer.from(heading), left: 0, top: 0 });
  for (let i = 0; i < selected.length; i++) {
    const frame = selected[i];
    const x = gutter + i % columns * (cellW + gutter);
    const y = titleH + Math.floor(i / columns) * (cellH + gutter);
    const shot = await sharp(resolve(out, frame.name + '.png')).resize(cellW, imageH, { fit: 'contain', background: '#05030A' }).png().toBuffer();
    layers.push({ input: shot, left: x, top: y });
    const label = `<svg width="${cellW}" height="${labelH}" xmlns="http://www.w3.org/2000/svg"><text x="10" y="22" fill="#EEF0F7" font-family="sans-serif" font-size="14">${xml(isExit(frame.state) ? 'EXIT / ' + (frame.state === 'exit-mid' ? '500 ms' : exitTime(frame.state) + ' ms') : String(frame.state).padStart(3,'0') + '% · ' + statusFor(frame.state))}</text><text x="10" y="42" fill="#B4A8D6" font-family="sans-serif" font-size="12">${frame.viewport.name} · ${frame.viewport.width} × ${frame.viewport.height}</text></svg>`;
    layers.push({ input: Buffer.from(label), left: x, top: y + imageH });
  }
  await sharp({ create: { width, height, channels: 4, background: '#100c18' } }).composite(layers).png().toFile(resolve(out, name));
}
await sheet('contact-sheet.png', frames.filter(f => ['desktop', 'tablet', 'mobile'].includes(f.viewport.name) && (!isExit(f.state) || f.state === 'exit-mid')), 7, 308, 320);
await sheet('contact-sheet-desktop.png', frames.filter(f => f.viewport.name === 'desktop'), 2, 720, 450);
await sheet('contact-sheet-mobile.png', frames.filter(f => f.viewport.name === 'mobile'), 4, 390, 844);
await sheet('contact-sheet-exit.png', frames.filter(f => isExit(f.state) && f.state !== 'exit-mid' && ['desktop','mobile'].includes(f.viewport.name)), 5, 390, 500);
await sheet('contact-sheet-responsive.png', frames.filter(f => f.state === 100), 3, 480, 360);

// Generate 1:1 pixel crops of the bottom UI at 1440 and 390 wide
// Desktop 1440x900 footer region: left=474, top=750, width=492, height=130
await sharp(resolve(out, 'desktop-100.png'))
  .extract({ left: 474, top: 750, width: 492, height: 130 })
  .png()
  .toFile(resolve(out, 'bottom-ui-desktop-1440.png'));

await sharp(resolve(out, 'desktop-62.png'))
  .extract({ left: 474, top: 750, width: 492, height: 130 })
  .png()
  .toFile(resolve(out, 'bottom-ui-desktop-progress-1440.png'));

// Mobile 390x844 footer region: left=24, top=694, width=342, height=130
await sharp(resolve(out, 'mobile-100.png'))
  .extract({ left: 24, top: 694, width: 342, height: 130 })
  .png()
  .toFile(resolve(out, 'bottom-ui-mobile-390.png'));

await sharp(resolve(out, 'mobile-62.png'))
  .extract({ left: 24, top: 694, width: 342, height: 130 })
  .png()
  .toFile(resolve(out, 'bottom-ui-mobile-progress-390.png'));

const manifest = { generatedAt: new Date().toISOString(), kind: 'R0 static HTML/SVG mock, not implementation or performance evidence', totalFrames: frames.length, protectedTests: inventory.map(({ file, sha256 }) => ({ file, sha256 })), fonts: ['@fontsource-variable/space-grotesk@5.3.0 Latin variable 22,288 bytes', '@fontsource-variable/jetbrains-mono@5.3.0 Latin variable 40,404 bytes'], crops: ['bottom-ui-desktop-1440.png', 'bottom-ui-desktop-progress-1440.png', 'bottom-ui-mobile-390.png', 'bottom-ui-mobile-progress-390.png'], frames };
await writeFile(resolve(out, 'manifest.json'), JSON.stringify(manifest, null, 2));

await writeFile(resolve(out, 'index.html'), `<!doctype html><html lang="en"><meta charset="utf-8"><title>PRISM AI · R0 storyboard</title><style>body{background:#100c18;color:#EEF0F7;font:16px system-ui;margin:32px}a{color:#D9D0FF}h1{font-size:36px}p{color:#B4A8D6}img{width:100%;max-width:1500px}nav{display:flex;gap:24px;flex-wrap:wrap}section{margin:32px 0}li{line-height:1.9}.crops{display:flex;gap:24px;flex-wrap:wrap}.crop-card{background:#05030A;padding:16px;border:1px solid rgba(255,255,255,.12);border-radius:12px}</style><h1>One beam, every wavelength.</h1><p>R0 static storyboard. Revised per design review. Each image is an HTML/SVG design study with extruded solid geometry, feathered horizon band, continuous glossy spectrum fan, and 1:1 UI legibility crops.</p><nav><a href="contact-sheet.png">Full storyboard</a><a href="contact-sheet-desktop.png">Desktop detail</a><a href="contact-sheet-mobile.png">Mobile detail</a><a href="contact-sheet-responsive.png">Six breakpoints</a></nav><section><h2>1:1 Bottom UI Legibility Crops</h2><div class="crops"><div class="crop-card"><h3>Desktop 1440 · 100% CTA</h3><img src="bottom-ui-desktop-1440.png" style="max-width:492px" alt="Desktop bottom UI crop"></div><div class="crop-card"><h3>Desktop 1440 · Progress Rail (62%)</h3><img src="bottom-ui-desktop-progress-1440.png" style="max-width:492px" alt="Desktop progress rail crop"></div><div class="crop-card"><h3>Mobile 390 · 100% CTA</h3><img src="bottom-ui-mobile-390.png" style="max-width:342px" alt="Mobile bottom UI crop"></div><div class="crop-card"><h3>Mobile 390 · Progress Rail (62%)</h3><img src="bottom-ui-mobile-progress-390.png" style="max-width:342px" alt="Mobile progress rail crop"></div></div></section><section><h2>Full Contact Sheet (21 required frames)</h2><img src="contact-sheet.png" alt="Seven storyboard states across desktop, tablet and mobile"></section>${viewports.map(v => `<section><h2>${v.name} · ${v.width} × ${v.height}</h2><ul>${frames.filter(f => f.viewport.name === v.name).map(f => `<li><a href="${f.name}.png">${f.state} — image</a> · <a href="${f.name}.html">HTML study</a></li>`).join('')}</ul></section>`).join('')}</html>`);

console.log(`Saved ${frames.length} frames, four contact sheets, four 1:1 UI crops, review index and exact test-contract inventory.`);
