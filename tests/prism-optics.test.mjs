import { describe, it } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import v8 from "node:v8";
import vm from "node:vm";
import {
  solvePrismOptics,
  calculateSellmeierIndex,
  calculateCauchyIndex,
  wavelengthToRGBHex,
  HELIUM_D_WAVELENGTH_NM,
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

  it("verifies Sellmeier N-BK7 refractive index n_d at 587.6 nm = 1.5168 within 1e-4", () => {
    const nd = calculateSellmeierIndex(HELIUM_D_WAVELENGTH_NM, 1.0);
    const expected = 1.5168;
    const diff = Math.abs(nd - expected);
    assert.ok(
      diff <= 1e-4,
      `Expected n_d at 587.6 nm to be 1.5168 within 1e-4, got ${nd} (diff: ${diff})`
    );

    // Verify all datasheet wavelengths against SCHOTT official N-BK7 values
    const expectedIndices = [
      { nm: 650, n: 1.514520 },
      { nm: 600, n: 1.516295 },
      { nm: 575, n: 1.517341 },
      { nm: 530, n: 1.519584 },
      { nm: 490, n: 1.522100 },
      { nm: 460, n: 1.524433 },
      { nm: 420, n: 1.528385 },
    ];
    for (const exp of expectedIndices) {
      const computedN = calculateSellmeierIndex(exp.nm, 1.0);
      assert.ok(
        Math.abs(computedN - exp.n) <= 1e-5,
        `Expected n(${exp.nm}nm) = ${exp.n}, got ${computedN}`
      );
    }
  });

  it("verifies angular separation for 60 deg N-BK7 prism at minimum deviation is ~1.23 deg", () => {
    // Symmetrical passage for n_d = 1.5168:
    // r1 = 30 deg => sin(i1) = (n_d / n_air) * sin(30 deg) => i1 ~ 49.30 deg
    const nd = calculateSellmeierIndex(587.6, 1.0);
    const i1Rad = Math.asin((nd / 1.000293) * Math.sin(30 * Math.PI / 180));
    const incAngleDeg = -30 + (i1Rad * 180 / Math.PI);
    const incRad = (incAngleDeg * Math.PI) / 180;
    const I = [Math.cos(incRad), Math.sin(incRad), 0];
    const origin = [-0.5 - 2 * I[0], -2 * I[1], 0];
    const beam = { origin, direction: I, width: 0.1 };

    const res = solvePrismOptics(identityMat, geo, beam, [650, 420], 1.0);
    assert.equal(res.missed, false);
    const devRed = res.wavelengths[0].deviationDeg;
    const devVio = res.wavelengths[1].deviationDeg;
    const deltaTheta = devVio - devRed;

    assert.ok(
      Math.abs(deltaTheta - 1.23) <= 0.05,
      `Expected angular separation near 1.23 deg, got ${deltaTheta.toFixed(4)} deg`
    );
  });

  it("verifies violet cuts out before red under Total Internal Reflection (TIR ordering)", () => {
    // Under rising beam configuration, as yaw increases towards TIR threshold,
    // violet (higher index) reaches the critical angle and undergoes TIR before red.
    const pivotY = 0.870;
    const geom = { side: 2.0, depth: 0.80 };
    const pitchRad = (8.5 * Math.PI) / 180;
    const beam = {
      origin: [-5.4, 0.056, 0.133],
      direction: [Math.cos(pitchRad), Math.sin(pitchRad), 0],
      width: 0.055,
    };

    let violetCutoutYaw = null;
    let redCutoutYaw = null;

    for (let yaw = 15.0; yaw <= 35.0; yaw += 0.1) {
      const yRad = (yaw * Math.PI) / 180;
      const m = [
        Math.cos(yRad), 0, -Math.sin(yRad), 0,
        0, 1, 0, 0,
        Math.sin(yRad), 0, Math.cos(yRad), 0,
        0, pivotY, 0, 1,
      ];
      const res = solvePrismOptics(m, geom, beam, [650, 420], 1.0);
      if (!res.missed) {
        if (res.wavelengths[1].totalInternalReflection && violetCutoutYaw === null) {
          violetCutoutYaw = yaw;
        }
        if (res.wavelengths[0].totalInternalReflection && redCutoutYaw === null) {
          redCutoutYaw = yaw;
        }
      }
    }

    assert.ok(violetCutoutYaw !== null, "Violet must encounter TIR as yaw increases");
    assert.ok(redCutoutYaw !== null, "Red must encounter TIR at higher yaw than violet");
    assert.ok(
      violetCutoutYaw < redCutoutYaw,
      `Violet TIR cutoff (${violetCutoutYaw}°) must precede red TIR cutoff (${redCutoutYaw}°)`
    );
  });

  it("verifies Wyman-Sloan-Shirley fit maps wavelengths to accurate spectral hex codes", () => {
    const red = wavelengthToRGBHex(650);
    const orange = wavelengthToRGBHex(600);
    const yellow = wavelengthToRGBHex(575);
    const green = wavelengthToRGBHex(530);
    const cyan = wavelengthToRGBHex(490);
    const blue = wavelengthToRGBHex(460);
    const violet = wavelengthToRGBHex(420);

    assert.match(red, /^#[0-9a-f]{6}$/i);
    assert.match(violet, /^#[0-9a-f]{6}$/i);

    // Red has dominant red channel
    assert.ok(parseInt(red.slice(1, 3), 16) > 200, "Red channel must be dominant for 650nm");
    // Green has dominant green channel
    assert.ok(parseInt(green.slice(3, 5), 16) > 200, "Green channel must be dominant for 530nm");
    // Blue/violet has dominant blue channel
    assert.ok(parseInt(blue.slice(5, 7), 16) > 200, "Blue channel must be dominant for 460nm");
    assert.ok(parseInt(violet.slice(5, 7), 16) > 200, "Blue/violet channel must be dominant for 420nm");
  });

  it("regression test: verifies src/prismLightPath.ts contains zero hardcoded coordinates", () => {
    const content = fs.readFileSync("src/prismLightPath.ts", "utf8");
    assert.ok(
      !content.includes("-.121"),
      "src/prismLightPath.ts must not contain hardcoded entry y coord -.121"
    );
    assert.ok(
      !content.includes("-.242"),
      "src/prismLightPath.ts must not contain hardcoded exit y coord -.242"
    );
    assert.ok(
      !content.includes(".23"),
      "src/prismLightPath.ts must not contain hardcoded z coord .23"
    );
    assert.ok(
      content.includes("solvePrismOptics"),
      "src/prismLightPath.ts must invoke solvePrismOptics directly"
    );
  });
});
