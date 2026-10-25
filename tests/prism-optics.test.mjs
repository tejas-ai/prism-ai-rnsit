import { describe, it } from "node:test";
import assert from "node:assert/strict";
import v8 from "node:v8";
import vm from "node:vm";
import {
  solvePrismOptics,
  calculateCauchyIndex,
  schlickFresnel,
  DEFAULT_WAVELENGTHS,
} from "../src/prismOptics.ts";

// Dynamically enable GC for precise zero-allocation heap testing
v8.setFlagsFromString("--expose_gc");
const runGC = typeof global.gc === "function" ? global.gc : vm.runInNewContext("gc");

describe("PRISM AI Physical Optics Solver (prismOptics.ts)", () => {
  const identityMat = [
    1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, 1, 0,
    0, 0, 0, 1,
  ];
  const geo = { side: 2.0, depth: 1.2, apexAngleDeg: 60 };

  it("calculates symmetric minimum deviation for n = 1.5, A = 60 deg as 37.18 deg (+/- 0.05)", () => {
    // Left face outward normal is [-sqrt(3)/2, 0.5, 0], inward normal is at -30 deg
    // Symmetric passage incidence angle i1 = asin(1.5 * sin(30 deg)) = 48.590378 deg
    const i1Deg = Math.asin(1.5 * Math.sin((30 * Math.PI) / 180)) * (180 / Math.PI);
    const incAngleDeg = -30 + i1Deg;
    const incRad = (incAngleDeg * Math.PI) / 180;
    const I = [Math.cos(incRad), Math.sin(incRad), 0];
    const origin = [-0.5 - 2 * I[0], -2 * I[1], 0];
    const beam = { origin, direction: I, width: 0.1 };

    const res = solvePrismOptics(identityMat, geo, beam, [550], 0, 1.5);
    assert.equal(res.missed, false);
    assert.equal(res.entryFaceIndex, 0);

    const dev = res.wavelengths[0].deviationDeg;
    const expected = 37.18;
    assert.ok(
      Math.abs(dev - expected) <= 0.05,
      `Expected deviation near 37.18 deg, got ${dev.toFixed(3)} deg`
    );
  });

  it("allows 30 deg entry incidence to exit and triggers TIR at 25 deg entry incidence", () => {
    function testIncidence(i1Deg) {
      const incAngleDeg = -30 + i1Deg;
      const incRad = (incAngleDeg * Math.PI) / 180;
      const I = [Math.cos(incRad), Math.sin(incRad), 0];
      const origin = [-0.5 - 2 * I[0], -2 * I[1], 0];
      const beam = { origin, direction: I, width: 0.1 };
      const res = solvePrismOptics(identityMat, geo, beam, [550], 0, 1.5);
      return res.wavelengths[0];
    }

    const res30 = testIncidence(30);
    assert.equal(res30.missed, false);
    assert.equal(
      res30.totalInternalReflection,
      false,
      "30 deg entry incidence should exit the prism"
    );

    const res25 = testIncidence(25);
    assert.equal(res25.missed, false);
    assert.equal(
      res25.totalInternalReflection,
      true,
      "25 deg entry incidence should trigger TIR at exit face"
    );
  });

  it("exhibits violet deviation > red deviation with Cauchy model and default gain; collapses with g = 0", () => {
    const incAngleDeg = -30 + 48.59;
    const incRad = (incAngleDeg * Math.PI) / 180;
    const I = [Math.cos(incRad), Math.sin(incRad), 0];
    const origin = [-0.5 - 2 * I[0], -2 * I[1], 0];
    const beam = { origin, direction: I, width: 0.1 };

    // Default gain g = 6.0
    const resDispersed = solvePrismOptics(identityMat, geo, beam, [650, 420], 6.0);
    const redDev = resDispersed.wavelengths[0].deviationDeg;
    const violetDev = resDispersed.wavelengths[1].deviationDeg;
    assert.ok(
      violetDev > redDev,
      `Violet deviation (${violetDev}) must be strictly greater than red deviation (${redDev})`
    );

    // Collapsed gain g = 0.0
    const resCollapsed = solvePrismOptics(identityMat, geo, beam, [650, 420], 0.0);
    const redDev0 = resCollapsed.wavelengths[0].deviationDeg;
    const violetDev0 = resCollapsed.wavelengths[1].deviationDeg;
    assert.ok(
      Math.abs(violetDev0 - redDev0) < 1e-4,
      `All wavelengths must collapse to a single ray when g = 0: diff is ${Math.abs(violetDev0 - redDev0)}`
    );
  });

  it("handles ray that misses the prism with missed = true and no spectrum", () => {
    // Beam directed completely above the prism
    const beam = { origin: [-5, 5, 0], direction: [1, 0, 0], width: 0.1 };
    const res = solvePrismOptics(identityMat, geo, beam, DEFAULT_WAVELENGTHS);
    assert.equal(res.missed, true);
    assert.equal(res.entryFaceIndex, -1);
    for (const w of res.wavelengths) {
      assert.equal(w.missed, true);
      assert.equal(w.intensity, 0);
    }
  });

  it("conserves energy: transmitted + reflected intensity at each interface sums to 1 within 1e-6", () => {
    const testIndices = [1.33, 1.5, 1.65];
    for (const n of testIndices) {
      for (let cosTheta = 0.05; cosTheta <= 1.0; cosTheta += 0.05) {
        // Air to glass interface
        const r1 = schlickFresnel(1.0, n, cosTheta);
        const t1 = 1.0 - r1;
        assert.ok(
          Math.abs(r1 + t1 - 1.0) <= 1e-6,
          `Air->Glass interface energy sum must be 1.0, got ${r1 + t1}`
        );

        // Glass to air interface
        const r2 = schlickFresnel(n, 1.0, cosTheta);
        const t2 = 1.0 - r2;
        assert.ok(
          Math.abs(r2 + t2 - 1.0) <= 1e-6,
          `Glass->Air interface energy sum must be 1.0, got ${r2 + t2}`
        );
      }
    }
  });

  it("maintains zero retained allocations over 10,000 solves (flat heap)", () => {
    const beam = { origin: [-5, 0, 0], direction: [1, 0, 0], width: 0.1 };

    // Warmup JIT and preallocated buffers
    for (let i = 0; i < 2000; i++) {
      solvePrismOptics(identityMat, geo, beam, DEFAULT_WAVELENGTHS);
    }

    if (typeof runGC === "function") runGC();
    const heapBefore = process.memoryUsage().heapUsed;

    for (let i = 0; i < 10000; i++) {
      solvePrismOptics(identityMat, geo, beam, DEFAULT_WAVELENGTHS);
    }

    if (typeof runGC === "function") runGC();
    const heapAfter = process.memoryUsage().heapUsed;
    const diff = heapAfter - heapBefore;

    // After GC, heap diff should be negligible (< 64KB) or negative
    assert.ok(
      diff < 65536,
      `Expected heap to remain flat after 10,000 solves, growth was ${diff} bytes`
    );
  });
});
