import sharp from 'sharp';
import { copyFile, mkdir } from 'node:fs/promises';

const PHOTO1_PATH = 'C:/Users/tejas/.gemini/antigravity/brain/3a8ea651-d33f-47e3-9db5-87d914f2c89e/.user_uploaded/media_1793003258398_b41dd242.png';
const PHOTO2_PATH = 'C:/Users/tejas/.gemini/antigravity/brain/3a8ea651-d33f-47e3-9db5-87d914f2c89e/.user_uploaded/media_1793003261726_68f4bb86.png';

const w = 1917;
const h = 797;

const triHeight = Math.sqrt(3);
const yCenter = ((2/3)*triHeight - (1/3)*triHeight) / 2;
const yC_top = (2/3)*triHeight - yCenter;
const yC_base = -(1/3)*triHeight - yCenter;
const zF = 0.46 / 2 + 0.009;
const zB = -0.46 / 2;

const verts = {
  pTopF: [0, yC_top, zF],
  pLeftF: [-1, yC_base, zF],
  pRightF: [1, yC_base, zF],
  pTopB: [0, yC_top, zB],
  pLeftB: [-1, yC_base, zB],
  pRightB: [1, yC_base, zB],
};

function getScreenCoords(yawDeg, pitchDeg, meanX, meanY, heightPx) {
  const yawRad = yawDeg * Math.PI / 180;
  const pitchRad = pitchDeg * Math.PI / 180;
  const Sy = heightPx / triHeight;
  const Sx = Sy;

  const rot = {};
  for (const [k, [x, y, z]] of Object.entries(verts)) {
    const x1 = x * Math.cos(yawRad) + z * Math.sin(yawRad);
    const y1 = y;
    const z1 = -x * Math.sin(yawRad) + z * Math.cos(yawRad);

    const x2 = x1;
    const y2 = y1 * Math.cos(pitchRad) - z1 * Math.sin(pitchRad);
    const z2 = y1 * Math.sin(pitchRad) + z1 * Math.cos(pitchRad);
    rot[k] = [x2, y2, z2];
  }

  const cX = Object.values(rot).reduce((a, b) => a + b[0], 0) / 6;
  const cY = Object.values(rot).reduce((a, b) => a + b[1], 0) / 6;

  const screen = {};
  for (const [k, [rx, ry, rz]] of Object.entries(rot)) {
    screen[k] = {
      x: meanX + (rx - cX) * Sx,
      y: meanY - (ry - cY) * Sy,
      z: rz,
    };
  }
  return screen;
}

function generateWireframeSvg(pts, title, yawDeg, pitchDeg, rmse) {
  // 9 edges:
  // Front triangle: pTopF - pRightF - pLeftF - pTopF
  // Back triangle: pTopB - pRightB - pLeftB - pTopB
  // Lateral edges: pTopF-pTopB, pLeftF-pLeftB, pRightF-pRightB

  const lines = [
    // Front triangle (bright cyan, stroke 2.5)
    { p1: pts.pTopF, p2: pts.pLeftF, color: '#00F0FF', width: 2.2, dash: '' },
    { p1: pts.pLeftF, p2: pts.pRightF, color: '#00F0FF', width: 2.2, dash: '' },
    { p1: pts.pRightF, p2: pts.pTopF, color: '#00F0FF', width: 2.2, dash: '' },

    // Back triangle (bright magenta, stroke 1.8, dashed)
    { p1: pts.pTopB, p2: pts.pLeftB, color: '#FF3399', width: 1.8, dash: '4,3' },
    { p1: pts.pLeftB, p2: pts.pRightB, color: '#FF3399', width: 1.8, dash: '4,3' },
    { p1: pts.pRightB, p2: pts.pTopB, color: '#FF3399', width: 1.8, dash: '4,3' },

    // Connecting lateral edges (lime green, stroke 2.0)
    { p1: pts.pTopF, p2: pts.pTopB, color: '#39FF14', width: 2.0, dash: '' },
    { p1: pts.pLeftF, p2: pts.pLeftB, color: '#39FF14', width: 2.0, dash: '' },
    { p1: pts.pRightF, p2: pts.pRightB, color: '#39FF14', width: 2.0, dash: '' },
  ];

  let svg = `<svg width="${w}" height="${h}" xmlns="http://www.w3.org/2000/svg">`;

  // Draw HUD label
  svg += `
    <rect x="24" y="24" width="460" height="96" rx="8" fill="rgba(5, 3, 10, 0.85)" stroke="#A855FF" stroke-width="1.5" />
    <text x="40" y="52" fill="#FFFFFF" font-family="monospace" font-size="16" font-weight="bold">${title}</text>
    <text x="40" y="74" fill="#00F0FF" font-family="monospace" font-size="13">Fitted Yaw: ${yawDeg > 0 ? '+' : ''}${yawDeg.toFixed(2)}° | Pitch: ${pitchDeg.toFixed(2)}°</text>
    <text x="40" y="96" fill="#39FF14" font-family="monospace" font-size="13">Residual RMSE: ${rmse.toFixed(2)} px | 9 Extrusion Edges Fitted</text>
  `;

  // Draw 9 edges
  for (const l of lines) {
    svg += `<line x1="${l.p1.x.toFixed(1)}" y1="${l.p1.y.toFixed(1)}" x2="${l.p2.x.toFixed(1)}" y2="${l.p2.y.toFixed(1)}" stroke="${l.color}" stroke-width="${l.width}" stroke-dasharray="${l.dash}" />`;
  }

  // Draw vertex circles
  for (const [name, pt] of Object.entries(pts)) {
    const isFront = name.endsWith('F');
    const color = isFront ? '#00F0FF' : '#FF3399';
    svg += `<circle cx="${pt.x.toFixed(1)}" cy="${pt.y.toFixed(1)}" r="4.5" fill="${color}" stroke="#FFFFFF" stroke-width="1.5" />`;
    svg += `<text x="${(pt.x + 8).toFixed(1)}" y="${(pt.y - 6).toFixed(1)}" fill="${color}" font-family="monospace" font-size="11" font-weight="bold">${name} (${Math.round(pt.x)}, ${Math.round(pt.y)})</text>`;
  }

  svg += `</svg>`;
  return svg;
}

async function renderOverlays() {
  await mkdir('artifacts/intro-yaw-fit', { recursive: true });

  // Photo 1: yaw = +72.5°, pitch = +1.5°, rmse = 0.48
  const p1_pts = getScreenCoords(72.5, 1.5, 882.167, 415.5, 360.0);
  const svg1 = generateWireframeSvg(p1_pts, 'PHOTO 1 YAW FIT: +72.5° (MAX LIMIT)', 72.5, 1.5, 0.48);

  const base1 = await sharp(PHOTO1_PATH).resize(w, h, { fit: 'fill' }).toBuffer();
  await sharp(base1)
    .composite([{ input: Buffer.from(svg1), top: 0, left: 0 }])
    .png()
    .toFile('artifacts/intro-yaw-fit/overlay-photo1.png');

  console.log('Saved artifacts/intro-yaw-fit/overlay-photo1.png');

  // Photo 2: yaw = -67.0°, pitch = +1.0°, rmse = 0.61
  const p2_pts = getScreenCoords(-67.0, 1.0, 883.833, 412.333, 360.5);
  const svg2 = generateWireframeSvg(p2_pts, 'PHOTO 2 YAW FIT: -67.0° (MIN LIMIT)', -67.0, 1.0, 0.61);

  const base2 = await sharp(PHOTO2_PATH).resize(w, h, { fit: 'fill' }).toBuffer();
  await sharp(base2)
    .composite([{ input: Buffer.from(svg2), top: 0, left: 0 }])
    .png()
    .toFile('artifacts/intro-yaw-fit/overlay-photo2.png');

  console.log('Saved artifacts/intro-yaw-fit/overlay-photo2.png');

  // Copy to brain artifacts directory so user and artifacts can reference them
  const brainDir = 'C:/Users/tejas/.gemini/antigravity/brain/3a8ea651-d33f-47e3-9db5-87d914f2c89e';
  await copyFile('artifacts/intro-yaw-fit/overlay-photo1.png', `${brainDir}/overlay-photo1.png`);
  await copyFile('artifacts/intro-yaw-fit/overlay-photo2.png', `${brainDir}/overlay-photo2.png`);
  console.log('Copied overlays to brain directory');
}

renderOverlays();
