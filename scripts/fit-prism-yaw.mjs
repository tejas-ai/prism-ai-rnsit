import * as THREE from 'three';
import sharp from 'sharp';
import { writeFile, mkdir } from 'node:fs/promises';

const PHOTO1 = {
  // left outline apex (836,175), base-left (773,541), base-right (898,530);
  // right outline apex (929,176), base-left (866,541), base-right (991,530).
  leftApex: [836, 175],
  leftBaseLeft: [773, 541],
  leftBaseRight: [898, 530],
  rightApex: [929, 176],
  rightBaseLeft: [866, 541],
  rightBaseRight: [991, 530],
};

const PHOTO2 = {
  // left outline apex (838,172), base-left (758,529), base-right (920,536);
  // right outline apex (929,172), base-left (848,529), base-right (1010,536).
  leftApex: [838, 172],
  leftBaseLeft: [758, 529],
  leftBaseRight: [920, 536],
  rightApex: [929, 172],
  rightBaseLeft: [848, 529],
  rightBaseRight: [1010, 536],
};

const w = 1917;
const h = 797;

const triHeight = Math.sqrt(3);
const yTop = (2 / 3) * triHeight;
const yBase = -(1 / 3) * triHeight;
const yCenter = (yTop + yBase) / 2;
const yC_top = yTop - yCenter; // ~0.866025
const yC_base = yBase - yCenter; // ~-0.866025
const zF = 0.46 / 2 + 0.009; // 0.239
const zB = -0.46 / 2; // -0.230

const verts = {
  pTopF: [0, yC_top, zF],
  pLeftF: [-1, yC_base, zF],
  pRightF: [1, yC_base, zF],
  pTopB: [0, yC_top, zB],
  pLeftB: [-1, yC_base, zB],
  pRightB: [1, yC_base, zB],
};

function fitPhoto(photoName, targets) {
  const meanX_target = (targets.leftApex[0] + targets.leftBaseLeft[0] + targets.leftBaseRight[0] +
                        targets.rightApex[0] + targets.rightBaseLeft[0] + targets.rightBaseRight[0]) / 6;
  const meanY_target = (targets.leftApex[1] + targets.leftBaseLeft[1] + targets.leftBaseRight[1] +
                        targets.rightApex[1] + targets.rightBaseLeft[1] + targets.rightBaseRight[1]) / 6;

  // Triangle height in pixels
  const avgApexY = (targets.leftApex[1] + targets.rightApex[1]) / 2;
  const avgBaseY = (targets.leftBaseLeft[1] + targets.leftBaseRight[1] + targets.rightBaseLeft[1] + targets.rightBaseRight[1]) / 4;
  const heightPx = avgBaseY - avgApexY;
  const Sy = heightPx / triHeight;
  const Sx = Sy;

  const allMinima = [];

  // Sweep yaw from -180 to 180 in 0.25 deg steps
  // Sweep pitch from -3.0 to +3.0 in 0.25 deg steps
  for (let yaw = -180; yaw <= 180; yaw += 0.25) {
    for (let pitch = -3.5; pitch <= 3.5; pitch += 0.25) {
      const yawRad = yaw * Math.PI / 180;
      const pitchRad = pitch * Math.PI / 180;

      // Rotate vertices: yaw around Y, then pitch around X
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

      let sumX = 0, sumY = 0;
      for (const [k, [rx, ry]] of Object.entries(rot)) {
        sumX += rx; sumY += ry;
      }
      const cX = sumX / 6;
      const cY = sumY / 6;

      const screen = {};
      for (const [k, [rx, ry, rz]] of Object.entries(rot)) {
        screen[k] = [meanX_target + (rx - cX) * Sx, meanY_target - (ry - cY) * Sy, rz];
      }

      // Mapping A: Right outline is Front face, Left outline is Back face
      const errA = Math.sqrt((
        (screen.pTopF[0] - targets.rightApex[0])**2 + (screen.pTopF[1] - targets.rightApex[1])**2 +
        (screen.pLeftF[0] - targets.rightBaseLeft[0])**2 + (screen.pLeftF[1] - targets.rightBaseLeft[1])**2 +
        (screen.pRightF[0] - targets.rightBaseRight[0])**2 + (screen.pRightF[1] - targets.rightBaseRight[1])**2 +
        (screen.pTopB[0] - targets.leftApex[0])**2 + (screen.pTopB[1] - targets.leftApex[1])**2 +
        (screen.pLeftB[0] - targets.leftBaseLeft[0])**2 + (screen.pLeftB[1] - targets.leftBaseLeft[1])**2 +
        (screen.pRightB[0] - targets.leftBaseRight[0])**2 + (screen.pRightB[1] - targets.leftBaseRight[1])**2
      ) / 6);

      // Mapping B: Left outline is Front face, Right outline is Back face
      const errB = Math.sqrt((
        (screen.pTopF[0] - targets.leftApex[0])**2 + (screen.pTopF[1] - targets.leftApex[1])**2 +
        (screen.pLeftF[0] - targets.leftBaseLeft[0])**2 + (screen.pLeftF[1] - targets.leftBaseLeft[1])**2 +
        (screen.pRightF[0] - targets.leftBaseRight[0])**2 + (screen.pRightF[1] - targets.leftBaseRight[1])**2 +
        (screen.pTopB[0] - targets.rightApex[0])**2 + (screen.pTopB[1] - targets.rightApex[1])**2 +
        (screen.pLeftB[0] - targets.rightBaseLeft[0])**2 + (screen.pLeftB[1] - targets.rightBaseLeft[0])**2 +
        (screen.pRightB[0] - targets.rightBaseRight[0])**2 + (screen.pRightB[1] - targets.rightBaseRight[1])**2
      ) / 6);

      const mapping = errA < errB ? 'RightIsFront' : 'LeftIsFront';
      const rmse = Math.min(errA, errB);

      allMinima.push({ yaw, pitch, rmse, mapping, screen, rot });
    }
  }

  allMinima.sort((a, b) => a.rmse - b.rmse);

  // Group into distinct yaw clusters
  const clusters = [];
  for (const item of allMinima) {
    const existing = clusters.find(c => Math.abs(c.yaw - item.yaw) < 8);
    if (!existing) {
      clusters.push(item);
      if (clusters.length >= 6) break;
    }
  }

  console.log(`\n=================== FIT RESULTS FOR ${photoName} ===================`);
  console.log(`Target centroid: (${meanX_target.toFixed(1)}, ${meanY_target.toFixed(1)}), Height: ${heightPx.toFixed(1)} px, Scale: ${Sy.toFixed(2)} px/unit`);
  console.log('Top distinct candidate yaw clusters:');
  for (let i = 0; i < clusters.length; i++) {
    const c = clusters[i];
    // Evaluate corner depth z (near/far):
    const rightCornerZ = c.rot.pRightF[2];
    const leftCornerZ = c.rot.pLeftF[2];
    console.log(`  Cluster #${i+1}: yaw = ${c.yaw.toFixed(2)}°, pitch = ${c.pitch.toFixed(2)}°, RMSE = ${c.rmse.toFixed(2)} px (${c.mapping}), rightCornerZ = ${rightCornerZ.toFixed(2)}, leftCornerZ = ${leftCornerZ.toFixed(2)}`);
  }

  return clusters[0];
}

const best1 = fitPhoto('PHOTO 1', PHOTO1);
const best2 = fitPhoto('PHOTO 2', PHOTO2);
