import { useEffect, useRef } from "react";
import * as THREE from "three";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";

export interface PrismThreeSceneProps {
  progress: number; // 0 to 100
  isRevealing: boolean; // true when entering / revealing
  reducedMotion: boolean;
  onFirstInteraction?: () => void;
  onContextLost?: () => void;
  onReady?: () => void; // Section A.8: Cross-fade poster -> live canvas after 3 consecutive frames under budget
}

export type QualityTier = "low" | "medium" | "high";
export type GlassMode = "real" | "fake";

// Section A.9: Quality tier determination from hardware capabilities & query overrides
export function detectQualitySettings(): { tier: QualityTier; glass: GlassMode } {
  if (typeof window === "undefined") {
    return { tier: "medium", glass: "fake" };
  }

  const params = new URLSearchParams(window.location.search);
  const qParam = params.get("quality") as QualityTier | null;
  const gParam = params.get("glass") as GlassMode | null;

  let tier: QualityTier = "medium";
  const nav = navigator as unknown as {
    hardwareConcurrency?: number;
    deviceMemory?: number;
    connection?: { saveData?: boolean };
  };

  const concurrency = nav.hardwareConcurrency || 4;
  const memory = nav.deviceMemory || 4;
  const saveData = Boolean(nav.connection?.saveData);
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Integrated/low-spec mobile device detection
  if (saveData || concurrency <= 2 || memory <= 2) {
    tier = "low";
  } else if (qParam && ["low", "medium", "high"].includes(qParam)) {
    tier = qParam;
  }

  let glass: GlassMode = tier === "high" ? "real" : "fake";
  if (gParam && ["real", "fake"].includes(gParam)) {
    glass = gParam;
  }

  return { tier, glass };
}

// 7 Luminous, highly saturated spectrum colors from red to violet
const SPECTRUM_COLORS = [
  new THREE.Color(0xff3b4e), // Red (650nm)
  new THREE.Color(0xff8a3d), // Orange (600nm)
  new THREE.Color(0xffd84a), // Yellow (575nm)
  new THREE.Color(0x4be38a), // Green (530nm)
  new THREE.Color(0x35c9ff), // Cyan (490nm)
  new THREE.Color(0x4f6bff), // Blue (460nm)
  new THREE.Color(0xa957ff), // Violet (420nm)
];

// Section A.4: Single merged shader quad for incoming beam core + halo
const MergedBeamShader = {
  uniforms: {
    uColor: { value: new THREE.Color(0xffffff) },
    uHaloColor: { value: new THREE.Color(0xecd8ff) },
    uOpacity: { value: 0.95 },
  },
  vertexShader: `
    attribute vec2 aUv;
    varying vec2 vUv;
    void main() {
      vUv = aUv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    uniform vec3 uHaloColor;
    uniform float uOpacity;
    varying vec2 vUv;

    void main() {
      float yDist = abs(vUv.y);
      // White hot core
      float core = 1.0 - smoothstep(0.06, 0.28, yDist);
      // Wide exponential halo
      float halo = exp(-3.8 * yDist * yDist) * 0.42;

      // Soft length taper into entry point
      float lengthFade = smoothstep(0.0, 0.08, vUv.x);

      float alpha = (core + halo) * lengthFade * uOpacity;
      if (alpha <= 0.001) discard;

      vec3 col = mix(uHaloColor, uColor, clamp(core * 1.6, 0.0, 1.0));
      gl_FragColor = vec4(col, alpha);
    }
  `,
};

// Section C.6 & C.7: Luminous, soft-edged spectrum wedge shader
const SpectrumWedgeShader = {
  uniforms: {
    uColor: { value: new THREE.Color(0xffffff) },
    uOpacity: { value: 0.48 },
    uReveal: { value: 0.0 },
  },
  vertexShader: `
    attribute vec2 aUv;
    varying vec2 vUv;
    void main() {
      vUv = aUv;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform vec3 uColor;
    uniform float uOpacity;
    uniform float uReveal;
    varying vec2 vUv;

    void main() {
      float widthFade = 1.0 - smoothstep(0.35, 1.0, abs(vUv.y));
      widthFade = pow(widthFade, 1.3);

      float lengthFade = smoothstep(0.0, 0.04, vUv.x) * (1.0 - smoothstep(0.75, 1.0, vUv.x));
      float alpha = widthFade * lengthFade * uOpacity;
      if (alpha <= 0.001) discard;

      vec3 col = uColor * (1.05 + uReveal * 1.5);
      gl_FragColor = vec4(col, alpha);
    }
  `,
};

export default function PrismThreeScene({
  progress,
  isRevealing,
  reducedMotion,
  onFirstInteraction,
  onContextLost,
  onReady,
}: PrismThreeSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Live state refs for RAF loop
  const progressRef = useRef(progress);
  progressRef.current = progress;

  const revealingRef = useRef(isRevealing);
  revealingRef.current = isRevealing;

  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const onFirstInteractionRef = useRef(onFirstInteraction);
  onFirstInteractionRef.current = onFirstInteraction;

  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    // Check WebGL availability
    let gl: WebGLRenderingContext | WebGL2RenderingContext | null = null;
    try {
      gl =
        canvas.getContext("webgl2", { antialias: true, alpha: true }) ||
        (canvas.getContext("webgl", {
          antialias: true,
          alpha: true,
        }) as WebGLRenderingContext | null);
    } catch {
      onContextLost?.();
      return;
    }

    if (!gl) {
      onContextLost?.();
      return;
    }

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      onContextLost?.();
    };
    canvas.addEventListener("webglcontextlost", handleContextLost, false);

    // Section A.9: Hardware Quality & Tier Settings
    const { tier: initialTier, glass: initialGlass } = detectQualitySettings();
    let currentTier = initialTier;
    let currentGlass = initialGlass;

    const isMobile = window.innerWidth <= 650;
    const isTablet = window.innerWidth > 650 && window.innerWidth <= 900;

    // Section A.3: Default pixel ratio = min(dpr, 1.25) on desktop, 1.0 on mobile
    const baseDpr = isMobile ? 1.0 : Math.min(window.devicePixelRatio || 1, 1.25);
    let currentDpr = baseDpr;

    // Section A.10: powerPreference: "default" (never "high-performance")
    // Section A.5: alpha: true for CSS radial halo behind transparent canvas
    const renderer = new THREE.WebGLRenderer({
      canvas,
      context: gl,
      antialias: true, // Native MSAA on default framebuffer (Section A.2)
      alpha: true,
      powerPreference: "default",
      stencil: false,
      depth: true,
    });
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(container.clientWidth, container.clientHeight, false);
    renderer.setClearColor(0x000000, 0); // Transparent canvas; CSS halo shows through
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    // 2. Scene Setup
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05030a, 0.08);

    // Section A.6: Bake PMREM Environment Map once and dispose generator immediately
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0a0614);

    const stripLGeo = new THREE.PlaneGeometry(10, 4);
    const stripLMat = new THREE.MeshBasicMaterial({ color: 0xff5fd2 });
    const stripL = new THREE.Mesh(stripLGeo, stripLMat);
    stripL.position.set(-6, 5, -6);
    stripL.lookAt(0, 0, 0);
    envScene.add(stripL);

    const stripTGeo = new THREE.PlaneGeometry(14, 5);
    const stripTMat = new THREE.MeshBasicMaterial({ color: 0xa855ff });
    const stripT = new THREE.Mesh(stripTGeo, stripTMat);
    stripT.position.set(0, 8, -4);
    stripT.lookAt(0, 0, 0);
    envScene.add(stripT);

    const stripRGeo = new THREE.PlaneGeometry(10, 4);
    const stripRMat = new THREE.MeshBasicMaterial({ color: 0x5b7bff });
    const stripR = new THREE.Mesh(stripRGeo, stripRMat);
    stripR.position.set(6, 5, -6);
    stripR.lookAt(0, 0, 0);
    envScene.add(stripR);

    // Front-reflecting emissive gradient strips facing -z (Item 4: soft reflections on front face)
    const frontVioletGeo = new THREE.PlaneGeometry(12, 5);
    const frontVioletMat = new THREE.MeshBasicMaterial({ color: 0xa855ff });
    const frontVioletStrip = new THREE.Mesh(frontVioletGeo, frontVioletMat);
    frontVioletStrip.position.set(-3.5, 3.5, 7.5);
    frontVioletStrip.lookAt(0, 0.8, 0);
    envScene.add(frontVioletStrip);

    const frontBlueGeo = new THREE.PlaneGeometry(12, 5);
    const frontBlueMat = new THREE.MeshBasicMaterial({ color: 0x4f6bff });
    const frontBlueStrip = new THREE.Mesh(frontBlueGeo, frontBlueMat);
    frontBlueStrip.position.set(3.5, 3.5, 7.5);
    frontBlueStrip.lookAt(0, 0.8, 0);
    envScene.add(frontBlueStrip);

    const pmremGen = new THREE.PMREMGenerator(renderer);
    pmremGen.compileEquirectangularShader();
    const envTexture = pmremGen.fromScene(envScene, 0.04).texture;
    scene.environment = envTexture;
    pmremGen.dispose();
    stripLGeo.dispose();
    stripLMat.dispose();
    stripTGeo.dispose();
    stripTMat.dispose();
    stripRGeo.dispose();
    stripRMat.dispose();
    frontVioletGeo.dispose();
    frontVioletMat.dispose();
    frontBlueGeo.dispose();
    frontBlueMat.dispose();

    // 3. Camera Setup
    const camera = new THREE.PerspectiveCamera(
      isMobile ? 48 : isTablet ? 42 : 38,
      container.clientWidth / container.clientHeight,
      0.1,
      100
    );
    if (isMobile) {
      camera.position.set(-0.10, 1.45, 6.2);
      camera.lookAt(-0.10, 0.82, 0);
    } else if (isTablet) {
      camera.position.set(-0.08, 1.60, 6.2);
      camera.lookAt(-0.08, 0.82, 0);
    } else {
      camera.position.set(0, 1.70, 6.0);
      camera.lookAt(0, 0.82, 0);
    }

    // 4. Scene Lighting
    const ambientLight = new THREE.AmbientLight(0x0e071a, 0.65);
    scene.add(ambientLight);

    const magentaRim = new THREE.PointLight(0xff5fd2, 4.2, 9, 1.6);
    magentaRim.position.set(-2.2, 2.6, -1.0);
    scene.add(magentaRim);

    const blueRim = new THREE.PointLight(0x5b7bff, 4.2, 9, 1.6);
    blueRim.position.set(2.2, 2.6, -1.0);
    scene.add(blueRim);

    const violetLight = new THREE.DirectionalLight(0xa855ff, 2.2);
    violetLight.position.set(0, 4.0, -0.4);
    scene.add(violetLight);

    // Section A.5: Keep ONLY the glass-visible backdrop as small feathered mesh
    const horizonCanvas = document.createElement("canvas");
    horizonCanvas.width = 256;
    horizonCanvas.height = 128;
    const hCtx = horizonCanvas.getContext("2d");
    if (hCtx) {
      const hGrad = hCtx.createLinearGradient(0, 0, 0, 128);
      hGrad.addColorStop(0, "rgba(207, 196, 255, 0.42)");
      hGrad.addColorStop(0.5, "rgba(168, 85, 255, 0.28)");
      hGrad.addColorStop(1, "rgba(5, 3, 10, 0)");
      hCtx.fillStyle = hGrad;
      hCtx.fillRect(0, 0, 256, 128);
    }
    const horizonTexture = new THREE.CanvasTexture(horizonCanvas);
    horizonTexture.flipY = false;
    const horizonGeo = new THREE.PlaneGeometry(4.2, 2.2);
    const horizonMat = new THREE.MeshBasicMaterial({
      map: horizonTexture,
      transparent: true,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const horizonMesh = new THREE.Mesh(horizonGeo, horizonMat);
    horizonMesh.position.set(0, 1.45, -0.65);
    scene.add(horizonMesh);

    // 5. Floor & Static Baked Floor Textures (Section A.6)
    const floorGeo = new THREE.PlaneGeometry(80, 80);
    const floorMat = new THREE.MeshBasicMaterial({
      color: 0x06030c,
      depthWrite: false,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    scene.add(floorMesh);

    // Static contact shadow
    const shadowCanvas = document.createElement("canvas");
    shadowCanvas.width = 256;
    shadowCanvas.height = 256;
    const sCtx = shadowCanvas.getContext("2d");
    if (sCtx) {
      const grad = sCtx.createRadialGradient(128, 128, 10, 128, 128, 120);
      grad.addColorStop(0, "rgba(0, 0, 0, 0.95)");
      grad.addColorStop(0.35, "rgba(2, 1, 5, 0.65)");
      grad.addColorStop(0.7, "rgba(5, 3, 10, 0.20)");
      grad.addColorStop(1, "rgba(5, 3, 10, 0)");
      sCtx.fillStyle = grad;
      sCtx.fillRect(0, 0, 256, 256);
    }
    const shadowTexture = new THREE.CanvasTexture(shadowCanvas);
    shadowTexture.flipY = false;
    const shadowGeo = new THREE.PlaneGeometry(3.6, 2.4);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = -Math.PI / 2;
    shadowMesh.position.y = 0.002;
    scene.add(shadowMesh);

    // Static soft blurred reflection of prism
    const reflCanvas = document.createElement("canvas");
    reflCanvas.width = 256;
    reflCanvas.height = 256;
    const rCtx = reflCanvas.getContext("2d");
    if (rCtx) {
      const rGrad = rCtx.createRadialGradient(128, 128, 8, 128, 128, 120);
      rGrad.addColorStop(0, "rgba(168, 85, 255, 0.30)");
      rGrad.addColorStop(0.35, "rgba(120, 95, 255, 0.18)");
      rGrad.addColorStop(0.7, "rgba(91, 123, 255, 0.08)");
      rGrad.addColorStop(1, "rgba(5, 3, 10, 0)");
      rCtx.fillStyle = rGrad;
      rCtx.fillRect(0, 0, 256, 256);
    }
    const reflTexture = new THREE.CanvasTexture(reflCanvas);
    reflTexture.flipY = false;
    const reflGeo = new THREE.PlaneGeometry(4.4, 3.0);
    const reflMat = new THREE.MeshBasicMaterial({
      map: reflTexture,
      transparent: true,
      opacity: 0.90,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const reflMesh = new THREE.Mesh(reflGeo, reflMat);
    reflMesh.rotation.x = -Math.PI / 2;
    reflMesh.position.y = 0.003;
    scene.add(reflMesh);

    // Spectrum spill on floor
    const spillCanvas = document.createElement("canvas");
    spillCanvas.width = 256;
    spillCanvas.height = 256;
    const spCtx = spillCanvas.getContext("2d");
    if (spCtx) {
      const spGrad = spCtx.createRadialGradient(128, 128, 10, 128, 128, 120);
      spGrad.addColorStop(0, "rgba(80, 180, 255, 0.28)");
      spGrad.addColorStop(0.35, "rgba(168, 85, 255, 0.20)");
      spGrad.addColorStop(0.7, "rgba(255, 95, 140, 0.10)");
      spGrad.addColorStop(1, "rgba(5, 3, 10, 0)");
      spCtx.fillStyle = spGrad;
      spCtx.fillRect(0, 0, 256, 256);
    }
    const spillTexture = new THREE.CanvasTexture(spillCanvas);
    spillTexture.flipY = false;
    const spillGeo = new THREE.PlaneGeometry(5.5, 4.0);
    const spillMat = new THREE.MeshBasicMaterial({
      map: spillTexture,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const spillMesh = new THREE.Mesh(spillGeo, spillMat);
    spillMesh.rotation.x = -Math.PI / 2;
    spillMesh.position.set(2.4, 0.004, 0.3);
    scene.add(spillMesh);

    // 6. Solid 3D Triangular Glass Monolith
    const prismGroup = new THREE.Group();
    scene.add(prismGroup);

    const side = 2.0;
    const triHeight = (side * Math.sqrt(3)) / 2; // ~1.73205
    const yTop = (2 / 3) * triHeight; // ~1.1547
    const yBase = -(1 / 3) * triHeight; // ~-0.57735
    const halfSide = side / 2; // 1.0

    const triangleShape = new THREE.Shape();
    triangleShape.moveTo(0, yTop);
    triangleShape.lineTo(halfSide, yBase);
    triangleShape.lineTo(-halfSide, yBase);
    triangleShape.closePath();

    const extrudeDepth = 1.2;
    const extrudeSettings: THREE.ExtrudeGeometryOptions = {
      depth: extrudeDepth,
      bevelEnabled: true,
      bevelSegments: 4,
      steps: 1,
      bevelSize: 0.035,
      bevelThickness: 0.035,
    };
    const prismGeo = new THREE.ExtrudeGeometry(triangleShape, extrudeSettings);
    prismGeo.center();
    prismGeo.computeBoundingBox();

    const minY = prismGeo.boundingBox?.min.y ?? -0.90;
    const prismPivotY = -minY + 0.004;

    const mobileOffsetX = isMobile ? -0.45 : isTablet ? -0.25 : 0.0;
    const mobileScale = isMobile ? 0.70 : isTablet ? 0.86 : 1.0;

    prismGroup.position.set(mobileOffsetX, prismPivotY, 0);
    prismGroup.scale.setScalar(mobileScale);

    // Face gradient texture
    const faceCanvas = document.createElement("canvas");
    faceCanvas.width = 256;
    faceCanvas.height = 256;
    const fcCtx = faceCanvas.getContext("2d");
    if (fcCtx) {
      const fGrad = fcCtx.createLinearGradient(0, 0, 0, 256);
      fGrad.addColorStop(0.0, "#362252");
      fGrad.addColorStop(0.35, "#221338");
      fGrad.addColorStop(0.7, "#170c29");
      fGrad.addColorStop(1.0, "#26163d");
      fcCtx.fillStyle = fGrad;
      fcCtx.fillRect(0, 0, 256, 256);
    }
    const faceTexture = new THREE.CanvasTexture(faceCanvas);
    faceTexture.flipY = false;

    // Prism Glass Material
    const prismMat = new THREE.MeshPhysicalMaterial({
      map: faceTexture,
      color: new THREE.Color(0x28193f),
      emissive: new THREE.Color(0x221338),
      emissiveIntensity: 0.45,
      roughness: 0.09,
      metalness: 0.12,
      transmission: currentGlass === "real" ? 0.95 : 0.58,
      thickness: 1.4,
      ior: 1.54,
      dispersion: currentTier === "high" ? 0.12 : 0,
      clearcoat: 0.92,
      clearcoatRoughness: 0.07,
      envMapIntensity: 3.8,
      specularIntensity: 1.6,
      specularColor: new THREE.Color(0xffffff),
      attenuationColor: new THREE.Color(0x8035c0),
      attenuationDistance: 1.2,
      transparent: true,
      opacity: 0.98,
      reflectivity: 0.95,
      depthWrite: true,
    });

    const prismMesh = new THREE.Mesh(prismGeo, prismMat);
    prismGroup.add(prismMesh);

    // 7. Clean Single-Line Rims
    const yCenter = (yTop + yBase) / 2; // ~0.288675
    const yC_top = yTop - yCenter; // ~0.866025
    const yC_base = yBase - yCenter; // ~-0.866025
    const zF = extrudeDepth / 2; // +0.60
    const zB = -extrudeDepth / 2; // -0.60

    const pTopF = [0, yC_top, zF];
    const pRightF = [halfSide, yC_base, zF];
    const pLeftF = [-halfSide, yC_base, zF];
    const pTopB = [0, yC_top, zB];
    const pRightB = [halfSide, yC_base, zB];
    const pLeftB = [-halfSide, yC_base, zB];

    const cleanEdgesPositions: number[] = [
      ...pTopF, ...pRightF,
      ...pRightF, ...pLeftF,
      ...pLeftF, ...pTopF,
      ...pTopB, ...pRightB,
      ...pRightB, ...pLeftB,
      ...pLeftB, ...pTopB,
      ...pTopF, ...pTopB,
      ...pRightF, ...pRightB,
      ...pLeftF, ...pLeftB,
    ];

    const cleanLineGeo = new LineSegmentsGeometry();
    cleanLineGeo.setPositions(cleanEdgesPositions);

    const cleanEdgeColors: number[] = [];
    for (let i = 0; i < cleanEdgesPositions.length; i += 3) {
      const ex = cleanEdgesPositions[i];
      const ey = cleanEdgesPositions[i + 1];
      const t = Math.max(0, Math.min(1, (ex + 1.0) / 2.0));
      const col = new THREE.Color();
      if (t < 0.45) {
        col.lerpColors(new THREE.Color(0xff5fd2), new THREE.Color(0xa855ff), t / 0.45);
      } else {
        col.lerpColors(new THREE.Color(0xa855ff), new THREE.Color(0x5b7bff), (t - 0.45) / 0.55);
      }
      if (ey > 0.4) {
        col.lerp(new THREE.Color(0xffffff), (ey - 0.4) * 0.45);
      }
      cleanEdgeColors.push(col.r, col.g, col.b);
    }
    cleanLineGeo.setColors(cleanEdgeColors);

    const lineMat = new LineMaterial({
      color: 0xffffff,
      vertexColors: true,
      linewidth: 2.0,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    lineMat.resolution.set(container.clientWidth, container.clientHeight);

    const edgeLines = new LineSegments2(cleanLineGeo, lineMat);
    prismGroup.add(edgeLines);

    // 8. Beam Entry & Exit Points
    const beamSource = new THREE.Vector3(
      isMobile ? -4.5 : -5.4,
      isMobile ? 1.5 : 1.75,
      0.45
    );
    const localEntry = new THREE.Vector3(-0.50, 0.0, zF);
    const localExit = new THREE.Vector3(0.50, 0.0, zF);

    // Section A.4: Single Merged Shader Quad for Incoming Beam (Core + Halo in 1 draw call)
    const incidentBeamGeo = new THREE.BufferGeometry();
    const incidentBeamPos = new Float32Array(18);
    const incidentBeamUvs = new Float32Array([
      0, 1,   0, -1,   1, 1,
      1, 1,   0, -1,   1, -1
    ]);
    incidentBeamGeo.setAttribute("position", new THREE.BufferAttribute(incidentBeamPos, 3));
    incidentBeamGeo.setAttribute("aUv", new THREE.BufferAttribute(incidentBeamUvs, 2));

    const incidentBeamMat = new THREE.ShaderMaterial({
      ...MergedBeamShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const incidentBeamMesh = new THREE.Mesh(incidentBeamGeo, incidentBeamMat);
    scene.add(incidentBeamMesh);

    // Internal Light Path Ribbon
    const internalCoreGeo = new THREE.BufferGeometry();
    const internalCorePos = new Float32Array([
      localEntry.x, localEntry.y + 0.014, localEntry.z,
      localEntry.x, localEntry.y - 0.014, localEntry.z,
      localExit.x, localExit.y + 0.014, localExit.z,
      localExit.x, localExit.y - 0.014, localExit.z,
    ]);
    internalCoreGeo.setAttribute("position", new THREE.BufferAttribute(internalCorePos, 3));
    internalCoreGeo.setIndex([0, 1, 2, 2, 1, 3]);

    const internalCoreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const internalCoreMesh = new THREE.Mesh(internalCoreGeo, internalCoreMat);
    internalCoreMesh.renderOrder = 3;
    prismGroup.add(internalCoreMesh);

    const internalHaloGeo = new THREE.BufferGeometry();
    const internalHaloPos = new Float32Array([
      localEntry.x, localEntry.y + 0.045, localEntry.z,
      localEntry.x, localEntry.y - 0.045, localEntry.z,
      localExit.x, localExit.y + 0.045, localExit.z,
      localExit.x, localExit.y - 0.045, localExit.z,
    ]);
    internalHaloGeo.setAttribute("position", new THREE.BufferAttribute(internalHaloPos, 3));
    internalHaloGeo.setIndex([0, 1, 2, 2, 1, 3]);

    const internalHaloMat = new THREE.MeshBasicMaterial({
      color: 0xd8b5ff,
      transparent: true,
      opacity: 0.65,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const internalHaloMesh = new THREE.Mesh(internalHaloGeo, internalHaloMat);
    internalHaloMesh.renderOrder = 2;
    prismGroup.add(internalHaloMesh);

    // Section A.2: Soft Additive Glow Sprites at Entry, Exit, and Apex
    const flareCanvas = document.createElement("canvas");
    flareCanvas.width = 128;
    flareCanvas.height = 128;
    const fCtx = flareCanvas.getContext("2d");
    if (fCtx) {
      fCtx.clearRect(0, 0, 128, 128);
      const fGrad = fCtx.createRadialGradient(64, 64, 4, 64, 64, 58);
      fGrad.addColorStop(0.0, "rgba(255, 255, 255, 1.0)");
      fGrad.addColorStop(0.2, "rgba(250, 235, 255, 0.85)");
      fGrad.addColorStop(0.5, "rgba(180, 110, 255, 0.35)");
      fGrad.addColorStop(0.8, "rgba(100, 140, 255, 0.10)");
      fGrad.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
      fCtx.fillStyle = fGrad;
      fCtx.fillRect(0, 0, 128, 128);
    }
    const flareTexture = new THREE.CanvasTexture(flareCanvas);
    flareTexture.flipY = false;

    const flareMat = new THREE.SpriteMaterial({
      map: flareTexture,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });

    const entryFlare = new THREE.Sprite(flareMat);
    entryFlare.scale.set(0.28, 0.28, 1);
    entryFlare.position.copy(localEntry);
    prismGroup.add(entryFlare);

    const exitFlare = new THREE.Sprite(flareMat.clone());
    exitFlare.scale.set(0.38, 0.38, 1);
    exitFlare.position.copy(localExit);
    prismGroup.add(exitFlare);

    const apexFlare = new THREE.Sprite(flareMat.clone());
    apexFlare.scale.set(0.22, 0.22, 1);
    apexFlare.position.set(0, yC_top, zF);
    prismGroup.add(apexFlare);

    // 9. Spectrum Wedges starting exactly at exit point
    const fanCount = SPECTRUM_COLORS.length;
    const fanMeshes: THREE.Mesh[] = [];
    const fanMaterials: THREE.ShaderMaterial[] = [];
    const wedgeLength = 22.0;

    for (let i = 0; i < fanCount; i++) {
      const wedgeGeo = new THREE.BufferGeometry();
      const pos = new Float32Array(18);
      const uvs = new Float32Array([
        0, 0,   1, -1,   1, 1,
        0, 0,   1, 1,    0, 0
      ]);
      wedgeGeo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
      wedgeGeo.setAttribute("aUv", new THREE.BufferAttribute(uvs, 2));

      const wedgeMat = new THREE.ShaderMaterial({
        ...SpectrumWedgeShader,
        uniforms: {
          uColor: { value: SPECTRUM_COLORS[i].clone() },
          uOpacity: { value: 0.48 },
          uReveal: { value: 0.0 },
        },
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        depthTest: true,
        side: THREE.DoubleSide,
      });

      const wedgeMesh = new THREE.Mesh(wedgeGeo, wedgeMat);
      wedgeMesh.renderOrder = 4;
      scene.add(wedgeMesh);
      fanMeshes.push(wedgeMesh);
      fanMaterials.push(wedgeMat);
    }

    // 10. Interaction & Physics State
    const physics = {
      rotY: 0.0,
      spinVelY: 0.0,
      tiltX: 0.0,
      tiltY: 0.0,
      targetTiltX: 0.0,
      targetTiltY: 0.0,
      pointerX: 0.0,
      pointerY: 0.0,
      isDragging: false,
      lastPointerX: 0,
      lastPointerY: 0,
      pulse: 0.0,
      revealScale: 0.0,
      hasInteracted: false,
    };

    // Performance Stats exposed on window for automated verification
    const perfStats = {
      avgFrameTime: 16.6,
      mainThreadWorkMs: 1.2,
      fps: 60,
      tier: currentTier,
      glass: currentGlass,
      pixelRatio: currentDpr,
      drawCalls: 0,
      triangles: 0,
    };
    (window as unknown as { __PRISM_PERF__?: typeof perfStats }).__PRISM_PERF__ = perfStats;
    (window as unknown as { __PRISM_RENDERER__?: THREE.WebGLRenderer }).__PRISM_RENDERER__ = renderer;

    const handlePointerDown = (e: PointerEvent) => {
      physics.isDragging = true;
      physics.lastPointerX = e.clientX;
      physics.lastPointerY = e.clientY;
      physics.spinVelY = 0;
      physics.pulse = 1.0;
      if (!physics.hasInteracted) {
        physics.hasInteracted = true;
        onFirstInteractionRef.current?.();
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);

      physics.pointerX = Math.max(-1, Math.min(1, nx));
      physics.pointerY = Math.max(-1, Math.min(1, ny));

      physics.targetTiltX = physics.pointerY * 0.045;
      physics.targetTiltY = physics.pointerX * 0.048;

      if (physics.isDragging) {
        const dx = e.clientX - physics.lastPointerX;
        physics.rotY += dx * 0.009;
        physics.spinVelY = dx * 0.007;
        physics.lastPointerX = e.clientX;
        physics.lastPointerY = e.clientY;

        if (!physics.hasInteracted) {
          physics.hasInteracted = true;
          onFirstInteractionRef.current?.();
        }
      }
    };

    const handlePointerUp = () => {
      physics.isDragging = false;
    };

    canvas.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    // Resize & Intersection Observer for visibility pause
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.floor(entry.contentRect.width);
        const h = Math.floor(entry.contentRect.height);
        if (w > 0 && h > 0) {
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
          lineMat.resolution.set(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    let isCanvasVisible = true;
    const intersectionObserver = new IntersectionObserver(([entry]) => {
      isCanvasVisible = entry.isIntersecting;
    });
    intersectionObserver.observe(canvas);

    let isTabVisible = !document.hidden;
    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    // Section A.1: 60 FPS Frame Capping with Time Accumulator (30 FPS on low tier)
    let animationFrameId: number;
    let targetFps = currentTier === "low" ? 30 : 60;
    let frameDuration = 1000 / targetFps;
    let lastRenderTime = performance.now();
    let startTime = performance.now();
    let disposed = false;
    let consecutiveUnderBudgetFrames = 0;
    let readyDispatched = false;

    // Rolling 30-frame time buffer for Section A.3 dynamic resolution
    const frameTimesBuffer: number[] = [];
    const workTimesBuffer: number[] = [];
    let stableFrameCounter = 0;
    let warmupFrames = 15;

    // Section A.7: Preallocated math objects to eliminate per-frame allocations
    const worldEntry = new THREE.Vector3();
    const worldExit = new THREE.Vector3();

    // Section A.8: Call renderer.compileAsync before the first rendered frame
    renderer.compileAsync(scene, camera).catch(() => {});

    const render = (timestamp: number) => {
      if (disposed) return;
      animationFrameId = requestAnimationFrame(render);

      // Section A.1: Pause completely when document.hidden or canvas is off-screen
      if (!isTabVisible || !isCanvasVisible) {
        lastRenderTime = timestamp;
        return;
      }

      // Frame time accumulator for 60/30 fps cap
      const elapsed = timestamp - lastRenderTime;
      if (elapsed < frameDuration - 1.5) {
        return; // Skip rendering on 144Hz refresh until accumulator target is met
      }
      const actualDeltaMs = elapsed;
      lastRenderTime = timestamp - (elapsed % frameDuration);

      const renderWorkStart = performance.now();
      const delta = Math.min(actualDeltaMs / 1000, 0.1);
      const time = (timestamp - startTime) / 1000;

      // Section A.8: Cross-fade poster -> live canvas after 3 consecutive frames under budget
      if (!readyDispatched) {
        if (actualDeltaMs <= frameDuration * 1.4) {
          consecutiveUnderBudgetFrames++;
          if (consecutiveUnderBudgetFrames >= 3) {
            readyDispatched = true;
            onReadyRef.current?.();
          }
        } else {
          consecutiveUnderBudgetFrames = 0;
        }
      }

      // Section A.3 & A.9: Dynamic Resolution Scaling & Quality Adaptation (ignore first 15 warmup frames)
      if (warmupFrames > 0) {
        warmupFrames--;
      } else {
        frameTimesBuffer.push(actualDeltaMs);
        if (frameTimesBuffer.length >= 30) {
          const avg = frameTimesBuffer.reduce((a, b) => a + b, 0) / frameTimesBuffer.length;
          frameTimesBuffer.length = 0;

          const avgWork = workTimesBuffer.length > 0
            ? workTimesBuffer.reduce((a, b) => a + b, 0) / workTimesBuffer.length
            : 1.0;
          workTimesBuffer.length = 0;

          perfStats.avgFrameTime = Math.round(avg * 10) / 10;
          perfStats.mainThreadWorkMs = Math.round(avgWork * 100) / 100;
          perfStats.fps = Math.round(1000 / Math.max(1, avg));
          perfStats.tier = currentTier;
          perfStats.glass = currentGlass;
          perfStats.pixelRatio = currentDpr;
          perfStats.drawCalls = renderer.info.render.calls;
          perfStats.triangles = renderer.info.render.triangles;

          const overBudgetThreshold = frameDuration * 1.35;
          if (avg > overBudgetThreshold) {
            stableFrameCounter = 0;
            // Step down: drop to fake glass BEFORE reducing pixel ratio below 1.0
            if (currentGlass === "real") {
              currentGlass = "fake";
              prismMat.transmission = 0.58;
              prismMat.needsUpdate = true;
            } else if (currentDpr > 0.75) {
              currentDpr = Math.max(0.75, currentDpr - 0.1);
              renderer.setPixelRatio(currentDpr);
            } else if (currentTier !== "low") {
              currentTier = "low";
              targetFps = 30;
              frameDuration = 1000 / targetFps;
            }
          } else {
            stableFrameCounter += 30;
            // Raise pixel ratio only after 120 stable frames
            if (stableFrameCounter >= 120 && currentDpr < baseDpr) {
              currentDpr = Math.min(baseDpr, currentDpr + 0.05);
              renderer.setPixelRatio(currentDpr);
              stableFrameCounter = 0;
            }
          }
        }
      }

      // Section A.7: Inertia & Physics update
      if (!physics.isDragging) {
        physics.rotY += physics.spinVelY;
        physics.spinVelY *= 0.94;
      }

      const reduced = reducedMotionRef.current;
      const idleRot = reduced ? 0 : time * 0.12;
      const wobble = reduced ? 0 : Math.sin(time * 0.8) * 0.018;

      physics.tiltX += (physics.targetTiltX - physics.tiltX) * 0.08;
      physics.tiltY += (physics.targetTiltY - physics.tiltY) * 0.08;

      prismGroup.rotation.y = physics.rotY + idleRot + physics.tiltY;
      prismGroup.rotation.x = wobble + physics.tiltX;

      physics.pulse *= 0.92;

      if (revealingRef.current) {
        physics.revealScale = Math.min(1.0, physics.revealScale + delta * 1.8);
      }

      const pNorm = Math.min(1.0, Math.max(0.0, progressRef.current / 100));
      const baseIntensity = 0.45 + 0.55 * pNorm + physics.pulse * 0.5;
      const revealBoost = physics.revealScale * 3.5;
      const finalIntensity = baseIntensity + revealBoost;

      // Transform world-space beam entry and exit
      prismMesh.localToWorld(worldEntry.copy(localEntry));
      prismMesh.localToWorld(worldExit.copy(localExit));

      // Update Merged White Incoming Beam (Core + Halo single quad)
      const beamSourceW = 0.14;
      const beamEntryW = 0.005;
      const bp = incidentBeamGeo.attributes.position.array as Float32Array;
      bp[0] = beamSource.x; bp[1] = beamSource.y + beamSourceW; bp[2] = beamSource.z;
      bp[3] = beamSource.x; bp[4] = beamSource.y - beamSourceW; bp[5] = beamSource.z;
      bp[6] = worldEntry.x; bp[7] = worldEntry.y + beamEntryW; bp[8] = worldEntry.z;
      bp[9] = worldEntry.x; bp[10] = worldEntry.y + beamEntryW; bp[11] = worldEntry.z;
      bp[12] = beamSource.x; bp[13] = beamSource.y - beamSourceW; bp[14] = beamSource.z;
      bp[15] = worldEntry.x; bp[16] = worldEntry.y - beamEntryW; bp[17] = worldEntry.z;
      incidentBeamGeo.attributes.position.needsUpdate = true;
      incidentBeamMat.uniforms.uOpacity.value = Math.min(1.0, finalIntensity * 0.95);

      // Internal light path ribbons
      internalCoreMat.opacity = Math.min(1.0, (0.35 + 0.65 * pNorm) * (1.0 + physics.pulse * 0.4));
      internalHaloMat.opacity = Math.min(0.75, (0.25 + 0.50 * pNorm) * (1.0 + physics.pulse * 0.4));
      flareMat.opacity = Math.min(1.0, finalIntensity * 0.9);

      // Spectrum Wedges
      const pointerSpreadMod = 1.0 + Math.abs(physics.pointerX) * 0.45;
      const baseCenterDeg = isMobile ? -24 - physics.pointerY * 4 : -11 - physics.pointerY * 5;
      const baseSpreadDeg = isMobile ? 30 : 25;
      const totalSpreadRad = THREE.MathUtils.degToRad(
        (baseSpreadDeg * (0.6 + 0.4 * pNorm)) * pointerSpreadMod + physics.revealScale * 115
      );
      const centerAngle = THREE.MathUtils.degToRad(baseCenterDeg);
      const halfSpread = totalSpreadRad / 2;
      const startAngle = centerAngle - halfSpread;
      const stepAngle = totalSpreadRad / fanCount;
      const bandOverlap = stepAngle * 0.06;

      for (let i = 0; i < fanCount; i++) {
        const mesh = fanMeshes[i];
        const mat = fanMaterials[i];

        const a1 = startAngle + i * stepAngle - bandOverlap;
        const a2 = startAngle + (i + 1) * stepAngle + bandOverlap;

        const x1 = worldExit.x + Math.cos(a1) * wedgeLength;
        const y1 = worldExit.y + Math.sin(a1) * wedgeLength;
        const z1 = worldExit.z;

        const x2 = worldExit.x + Math.cos(a2) * wedgeLength;
        const y2 = worldExit.y + Math.sin(a2) * wedgeLength;
        const z2 = worldExit.z;

        const pArr = mesh.geometry.attributes.position.array as Float32Array;
        pArr[0] = worldExit.x; pArr[1] = worldExit.y; pArr[2] = worldExit.z;
        pArr[3] = x1;          pArr[4] = y1;          pArr[5] = z1;
        pArr[6] = x2;          pArr[7] = y2;          pArr[8] = z2;
        pArr[9] = worldExit.x;  pArr[10] = worldExit.y; pArr[11] = worldExit.z;
        pArr[12] = x2;         pArr[13] = y2;         pArr[14] = z2;
        pArr[15] = worldExit.x; pArr[16] = worldExit.y; pArr[17] = worldExit.z;
        mesh.geometry.attributes.position.needsUpdate = true;

        mat.uniforms.uOpacity.value = Math.min(
          0.85,
          (0.32 + 0.38 * pNorm) * (1.0 + physics.pulse * 0.35) + physics.revealScale * 0.5
        );
        mat.uniforms.uReveal.value = physics.revealScale;
      }

      // Floor reflections follow prism position
      shadowMesh.position.x = prismGroup.position.x;
      shadowMesh.rotation.z = -prismGroup.rotation.y * 0.25;
      reflMesh.position.x = prismGroup.position.x + 0.08;
      spillMesh.position.x = prismGroup.position.x + (isMobile ? 1.6 : 2.5);
      spillMesh.position.y = 0.004;
      spillMat.opacity = Math.min(0.30, 0.10 + 0.18 * pNorm);

      // Section A.2: Direct canvas rendering with hardware MSAA
      renderer.render(scene, camera);

      // Record main-thread work time (Section A.7 budget: <4 ms)
      const workTimeMs = performance.now() - renderWorkStart;
      workTimesBuffer.push(workTimeMs);
    };

    animationFrameId = requestAnimationFrame(render);

    // Section A.1: Clean disposal of all WebGL resources, listeners & rAF
    return () => {
      disposed = true;
      cancelAnimationFrame(animationFrameId);
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      canvas.removeEventListener("webglcontextlost", handleContextLost);
      canvas.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);

      prismGeo.dispose();
      prismMat.dispose();
      faceTexture.dispose();
      cleanLineGeo.dispose();
      lineMat.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTexture.dispose();
      reflGeo.dispose();
      reflMat.dispose();
      reflTexture.dispose();
      spillGeo.dispose();
      spillMat.dispose();
      spillTexture.dispose();
      horizonGeo.dispose();
      horizonMat.dispose();
      horizonTexture.dispose();
      incidentBeamGeo.dispose();
      incidentBeamMat.dispose();
      internalCoreGeo.dispose();
      internalCoreMat.dispose();
      internalHaloGeo.dispose();
      internalHaloMat.dispose();
      flareTexture.dispose();
      flareMat.dispose();
      envTexture.dispose();

      fanMeshes.forEach((m) => {
        m.geometry.dispose();
        scene.remove(m);
      });
      fanMaterials.forEach((m) => m.dispose());

      renderer.dispose();
    };
  }, [onContextLost]);

  return (
    <div
      ref={containerRef}
      className="prism-intro__three-container"
      style={{
        width: "100%",
        height: "100%",
        position: "absolute",
        top: 0,
        left: 0,
        pointerEvents: "auto",
        touchAction: "none",
      }}
    >
      <canvas
        ref={canvasRef}
        className="prism-intro__canvas"
        aria-hidden="true"
        style={{
          width: "100%",
          height: "100%",
          display: "block",
          outline: "none",
        }}
      />
    </div>
  );
}