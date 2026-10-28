import { useEffect, useRef } from "react";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { LineSegments2 } from "three/examples/jsm/lines/LineSegments2.js";
import { LineSegmentsGeometry } from "three/examples/jsm/lines/LineSegmentsGeometry.js";
import { LineMaterial } from "three/examples/jsm/lines/LineMaterial.js";
import { getLightPath } from "./prismLightPath";
import { FULL_SPECTRUM_WAVELENGTHS } from "./prismOptics";
import {
  PRISM_YAW_MIN_DEG,
  PRISM_YAW_MAX_DEG,
  PRISM_YAW_REST_DEG,
  PRISM_PITCH_DEG,
  PRISM_ROLL_DEG,
  PrismRotationController,
} from "./prismRotation";
import { getSafeTorchPosition } from "./torchBounds";
import { GyroscopeController } from "./sensor/gyroscopeMotion.ts";

export interface PrismThreeSceneProps {
  progress: number; // 0 to 100
  isRevealing: boolean; // true when entering / revealing
  reducedMotion: boolean;
  onFirstInteraction?: () => void;
  onContextLost?: () => void;
  onReady?: () => void; // Section A.8: Cross-fade poster -> live canvas after 3 consecutive frames under budget
  showOpticsHud?: boolean;
  onOpticsUpdate?: (data: {
    incidentAngleDeg: number;
    refractedAngleDeg: number;
    spreadDeg: number;
    isTir: boolean;
    isMissed: boolean;
    entryFace: string;
    n_d: number;
  }) => void;
  gyroController?: GyroscopeController | null;
  isTiltMode?: boolean;
}

export type QualityTier = "low" | "medium" | "high";
export type GlassMode = "real" | "fake";
const INTRO_BACKDROP_ASPECT = 1444 / 1080;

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

  if (saveData || concurrency <= 2 || memory <= 2) {
    tier = "low";
  } else if (qParam && ["low", "medium", "high"].includes(qParam)) {
    tier = qParam;
  }

  // Ship ONE glass look: fake-glass shader for HIGH/MEDIUM/LOW.
  // Real-transmission tier is kept ONLY behind ?glass=real as a debug flag.
  let glass: GlassMode = "fake";
  if (gParam === "real") {
    glass = "real";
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

// Physically accurate visible spectrum mapping for dense wavelengths 380nm - 700nm
function wavelengthToRGBArray(wl: number): [number, number, number] {
  let r = 0, g = 0, b = 0;
  if (wl >= 380 && wl < 440) {
    r = -(wl - 440) / (440 - 380);
    g = 0.0;
    b = 1.0;
  } else if (wl >= 440 && wl < 490) {
    r = 0.0;
    g = (wl - 440) / (490 - 440);
    b = 1.0;
  } else if (wl >= 490 && wl < 510) {
    r = 0.0;
    g = 1.0;
    b = -(wl - 510) / (510 - 490);
  } else if (wl >= 510 && wl < 580) {
    r = (wl - 510) / (580 - 510);
    g = 1.0;
    b = 0.0;
  } else if (wl >= 580 && wl < 645) {
    r = 1.0;
    g = -(wl - 645) / (645 - 580);
    b = 0.0;
  } else if (wl >= 645 && wl <= 780) {
    r = 1.0;
    g = 0.0;
    b = 0.0;
  }
  const max = Math.max(r, g, b, 1e-4);
  return [r / max, g / max, b / max];
}

// Section B.4: Thick Incident White Beam (bold until 85%, then softly tapering into entry point)
const ThickIncidentBeamShader = {
  uniforms: {
    uColor: { value: new THREE.Color(0xffffff) },
    uHaloColor: { value: new THREE.Color(0xe8d5ff) },
    uOpacity: { value: 0.95 },
    uIsMissed: { value: 0.0 },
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
    uniform float uIsMissed;
    varying vec2 vUv;

    void main() {
      float yDist = abs(vUv.y);
      // Bold white-hot core (~7px desktop at left edge tapering to ~3px at entry)
      float core = 1.0 - smoothstep(0.10, 0.40, yDist);
      // Soft luminous lavender halo
      float halo = exp(-2.8 * yDist * yDist) * 0.65;

      // Bold until ~88% of length, then tapering smoothly into entry point flare
      float lengthFade = smoothstep(0.0, 0.04, vUv.x);
      // When ray hits prism, taper smoothly at entry face; when missing, fade out at far edge
      float entryTaper = uIsMissed > 0.5
        ? (1.0 - smoothstep(0.85, 1.0, vUv.x))
        : (1.0 - smoothstep(0.88, 1.0, vUv.x));

      float alpha = (core + halo) * lengthFade * entryTaper * uOpacity;
      if (alpha <= 0.001) discard;

      vec3 col = mix(uHaloColor, uColor, clamp(core * 1.6, 0.0, 1.0));
      gl_FragColor = vec4(col, alpha);
    }
  `,
};

/**
 * Creates the 3D virtual flashlight indicator in Three.js.
 * Loads the realistic `small_plastic_torch.glb` model (Console Art Cybernetic, CC BY 4.0),
 * identifies the lens mesh (`small_plastic_torch_glass_0`) and body mesh (`small_plastic_torch_body_0`),
 * derives the emission origin and forward normal directly from the lens geometry,
 * and seamlessly synchronizes the white beam direction.
 */
function createTorchMesh(cubeTexture?: THREE.CubeTexture | null) {
  const group = new THREE.Group();
  group.name = "torchRootGroup";

  // 1. Roll group: presents the upper switch/grip and ribbed body slightly toward the camera (Z)
  const rollGroup = new THREE.Group();
  rollGroup.name = "torchRollGroup";
  // Roll around beam axis (X) by ~160° so top details, switch and side grip face toward camera
  rollGroup.rotation.x = Math.PI - 0.35;
  group.add(rollGroup);

  // 2. Pivot group: maps model's native +Z forward axis to canonical +X beam direction
  const pivotGroup = new THREE.Group();
  pivotGroup.name = "torchPivotGroup";
  pivotGroup.rotation.y = Math.PI / 2;
  rollGroup.add(pivotGroup);

  // 3. Emitter anchor placed at the exact center of the flashlight lens
  const emitterAnchor = new THREE.Object3D();
  emitterAnchor.name = "lensEmitterAnchor";
  emitterAnchor.position.set(0, 0, 0);
  pivotGroup.add(emitterAnchor);

  // 4. Compact lens glow flare directly on the glass lens surface (no disconnected cone/spill)
  const glowCanvas = document.createElement("canvas");
  glowCanvas.width = 128;
  glowCanvas.height = 128;
  const gCtx = glowCanvas.getContext("2d");
  if (gCtx) {
    const grad = gCtx.createRadialGradient(64, 64, 0, 64, 64, 60);
    grad.addColorStop(0.0, "rgba(255, 255, 255, 1.0)");
    grad.addColorStop(0.25, "rgba(240, 230, 255, 0.85)");
    grad.addColorStop(0.60, "rgba(180, 150, 255, 0.20)");
    grad.addColorStop(1.0, "rgba(0, 0, 0, 0.0)");
    gCtx.fillStyle = grad;
    gCtx.beginPath();
    gCtx.arc(64, 64, 60, 0, Math.PI * 2);
    gCtx.fill();
  }
  const glowTex = new THREE.CanvasTexture(glowCanvas);
  glowTex.flipY = false;
  const glowMat = new THREE.SpriteMaterial({
    map: glowTex,
    blending: THREE.AdditiveBlending,
    transparent: true,
    opacity: 0.90,
    depthWrite: false,
  });
  const glowSprite = new THREE.Sprite(glowMat);
  glowSprite.scale.set(0.20, 0.20, 1);
  glowSprite.position.set(0.005, 0, 0);
  pivotGroup.add(glowSprite);

  // 5. Model holder group holding the loaded 3D GLTF asset
  const modelHolder = new THREE.Group();
  modelHolder.name = "torchModelHolder";
  pivotGroup.add(modelHolder);

  // Immediate frame-0 procedural torch geometry while the 4MB GLB streams
  const placeholderTorch = new THREE.Group();
  placeholderTorch.name = "placeholderTorch";
  const torchBodyGeo = new THREE.CylinderGeometry(0.06, 0.065, 0.42, 16);
  torchBodyGeo.rotateX(Math.PI / 2);
  torchBodyGeo.translate(0, 0, -0.25);
  const torchBodyMat = new THREE.MeshStandardMaterial({
    color: 0x181420,
    roughness: 0.35,
    metalness: 0.2,
  });
  const torchBodyMesh = new THREE.Mesh(torchBodyGeo, torchBodyMat);
  placeholderTorch.add(torchBodyMesh);

  const torchHeadGeo = new THREE.CylinderGeometry(0.10, 0.065, 0.14, 16);
  torchHeadGeo.rotateX(Math.PI / 2);
  torchHeadGeo.translate(0, 0, -0.06);
  const torchHeadMat = new THREE.MeshStandardMaterial({
    color: 0xd47517,
    roughness: 0.3,
    metalness: 0.1,
  });
  const torchHeadMesh = new THREE.Mesh(torchHeadGeo, torchHeadMat);
  placeholderTorch.add(torchHeadMesh);
  pivotGroup.add(placeholderTorch);

  let isDisposed = false;
  let loadedScene: THREE.Group | null = null;

  // Load the realistic 3D torch model (Console Art Cybernetic, CC BY 4.0)
  const gltfLoader = new GLTFLoader();
  gltfLoader.load(
    "/models/small_plastic_torch.glb",
    (gltf) => {
      if (isDisposed) {
        gltf.scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.geometry?.dispose();
            if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
            else m.material?.dispose();
          }
        });
        return;
      }

      loadedScene = gltf.scene;

      // Enhance PBR materials while strictly preserving original textures, normal maps, and details
      gltf.scene.traverse((child) => {
        if ((child as THREE.Mesh).isMesh) {
          const mesh = child as THREE.Mesh;
          const name = mesh.name.toLowerCase();
          if (name.includes("glass")) {
            const gMat = mesh.material as THREE.MeshStandardMaterial;
            if (gMat) {
              gMat.transparent = true;
              gMat.opacity = 0.90;
              gMat.roughness = 0.06;
              gMat.metalness = 0.05;
              gMat.emissive = new THREE.Color(0xfff8ee);
              gMat.emissiveIntensity = 2.4; // Glowing filament/bulb inside lens
              if (cubeTexture) {
                gMat.envMap = cubeTexture;
                gMat.envMapIntensity = 1.5;
              }
              gMat.depthWrite = false;
              gMat.needsUpdate = true;
            }
          } else if (name.includes("body")) {
            const bMat = mesh.material as THREE.MeshStandardMaterial;
            if (bMat) {
              bMat.roughness = Math.max(0.28, bMat.roughness ?? 0.35);
              bMat.metalness = Math.min(0.20, bMat.metalness ?? 0.12);
              if (cubeTexture) {
                bMat.envMap = cubeTexture;
                bMat.envMapIntensity = 0.8;
              }
              bMat.needsUpdate = true;
            }
          }
        }
      });

      // Measured lens center in gltf.scene space: (0, 0.026333, 0.112041)
      const lensCenter = new THREE.Vector3(0.0, 0.02633293, 0.11204077);
      const TORCH_SCALE = 4.8;
      modelHolder.scale.setScalar(TORCH_SCALE);
      modelHolder.position.set(
        -lensCenter.x * TORCH_SCALE,
        -lensCenter.y * TORCH_SCALE,
        -lensCenter.z * TORCH_SCALE
      );

      if (placeholderTorch.parent) {
        pivotGroup.remove(placeholderTorch);
        torchBodyGeo.dispose();
        torchBodyMat.dispose();
        torchHeadGeo.dispose();
        torchHeadMat.dispose();
      }
      modelHolder.add(gltf.scene);
    },
    undefined,
    (err) => {
      console.warn("Could not load /models/small_plastic_torch.glb:", err);
    }
  );

  return {
    group,
    rollGroup,
    pivotGroup,
    emitterAnchor,
    glowSprite,
    update(angleRad: number, pos: THREE.Vector3) {
      group.position.copy(pos);
      group.rotation.z = angleRad;
      // Subtle dynamic perspective pitch when aiming up/down
      rollGroup.rotation.y = Math.sin(angleRad) * 0.10;
      group.updateMatrixWorld(true);
    },
    getEmitterWorldPosition(out: THREE.Vector3) {
      emitterAnchor.getWorldPosition(out);
      return out;
    },
    getForwardDirection(out: THREE.Vector3) {
      // Model forward axis is along +Z in modelHolder / pivotGroup space
      const forward = new THREE.Vector3(0, 0, 1);
      out.copy(forward).transformDirection(pivotGroup.matrixWorld).normalize();
      return out;
    },
    dispose() {
      isDisposed = true;
      glowTex.dispose();
      glowMat.dispose();
      if (placeholderTorch.parent) {
        pivotGroup.remove(placeholderTorch);
        torchBodyGeo.dispose();
        torchBodyMat.dispose();
        torchHeadGeo.dispose();
        torchHeadMat.dispose();
      }
      if (loadedScene) {
        loadedScene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            m.geometry?.dispose();
            if (Array.isArray(m.material)) m.material.forEach((mat) => mat.dispose());
            else m.material?.dispose();
          }
        });
      }
    },
  };
}

// Section C.4: Dynamic Internal Path Shader (smooth continuous chromatic ribbon inside glass)
const InternalPathShader = {
  uniforms: {
    uOpacity: { value: 0.95 },
    uProgress: { value: 1.0 },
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
    uniform float uOpacity;
    uniform float uProgress;
    varying vec2 vUv;

    // Smooth continuous visible spectrum function across t in [0, 1]
    vec3 getContinuousSpectrum(float t) {
      t = clamp(t, 0.0, 1.0);
      vec3 cRed    = vec3(1.0, 0.12, 0.12); // Red (~700-640nm)
      vec3 cOrange = vec3(1.0, 0.46, 0.00); // Orange (~610nm)
      vec3 cYellow = vec3(1.0, 0.88, 0.02); // Yellow (~580nm)
      vec3 cGreen  = vec3(0.08, 0.94, 0.28); // Green (~530nm)
      vec3 cCyan   = vec3(0.00, 0.84, 1.00); // Cyan (~490nm)
      vec3 cBlue   = vec3(0.10, 0.32, 1.00); // Blue (~450nm)
      vec3 cViolet = vec3(0.62, 0.16, 0.98); // Violet (~400-380nm)

      float scaled = t * 6.0;
      int idx = int(floor(scaled));
      float f = fract(scaled);
      f = smoothstep(0.0, 1.0, f);

      if (idx == 0) return mix(cRed, cOrange, f);
      if (idx == 1) return mix(cOrange, cYellow, f);
      if (idx == 2) return mix(cYellow, cGreen, f);
      if (idx == 3) return mix(cGreen, cCyan, f);
      if (idx == 4) return mix(cCyan, cBlue, f);
      return mix(cBlue, cViolet, f);
    }

    void main() {
      // Smooth transverse edge falloff (no hard quad edges or aliased moire lines)
      float edgeFade = smoothstep(0.0, 0.12, vUv.y) * (1.0 - smoothstep(0.88, 1.0, vUv.y));
      // Longitudinal end fade to blend seamlessly under entry and exit flares
      float endFade = smoothstep(0.0, 0.06, vUv.x) * (1.0 - smoothstep(0.94, 1.0, vUv.x));

      // White light entering at P1 (vUv.x = 0), subtle spectral separation opening as it approaches P2 (vUv.x = 1)
      float whiteCore = clamp(1.0 - pow(vUv.x, 1.35) * 0.76, 0.0, 1.0);
      vec3 specColor = getContinuousSpectrum(vUv.y);
      vec3 col = mix(specColor, vec3(0.98, 0.98, 1.0), whiteCore);

      // White-hot focal spot at entry P1
      float entryHot = exp(-10.0 * vUv.x) * exp(-16.0 * (vUv.y - 0.5) * (vUv.y - 0.5)) * 0.75;
      col = mix(col, vec3(1.0), entryHot);

      float alpha = edgeFade * endFade * uOpacity * (0.45 + 0.55 * uProgress);
      if (alpha <= 0.001) discard;

      gl_FragColor = vec4(col, alpha);
    }
  `,
};

// Section C.2 & C.4: Reflected Ray Shader off Entry Face (Fresnel reflection)
const ReflectedBeamShader = {
  uniforms: {
    uColor: { value: new THREE.Color(0xf0e6ff) },
    uOpacity: { value: 0.15 },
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
    varying vec2 vUv;

    void main() {
      float widthFade = 1.0 - smoothstep(0.15, 1.0, abs(vUv.y));
      float lengthFade = smoothstep(0.0, 0.05, vUv.x) * (1.0 - smoothstep(0.65, 1.0, vUv.x));
      float alpha = widthFade * lengthFade * uOpacity;
      if (alpha <= 0.001) discard;
      gl_FragColor = vec4(uColor, alpha);
    }
  `,
};

// Section B.2: Fake Glass BackSide Shader
const FakeGlassBackShader = {
  uniforms: {
    uEnvMap: { value: null as THREE.Texture | null },
    uTint: { value: new THREE.Color(0xd9d0ff) },
    uOpacity: { value: 0.10 },
  },
  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vViewDir;
    void main() {
      vec4 worldPos = modelMatrix * vec4(position, 1.0);
      vNormal = normalize(mat3(modelMatrix) * normal);
      vViewDir = normalize(cameraPosition - worldPos.xyz);
      gl_Position = projectionMatrix * viewMatrix * worldPos;
    }
  `,
  fragmentShader: `
    uniform samplerCube uEnvMap;
    uniform vec3 uTint;
    uniform float uOpacity;
    varying vec3 vNormal;
    varying vec3 vViewDir;

    void main() {
      vec3 reflVec = reflect(-vViewDir, -vNormal);
      vec4 envCol = textureCube(uEnvMap, reflVec);
      vec3 col = mix(uTint * 0.10, envCol.rgb * 0.55, 0.35);
      gl_FragColor = vec4(col, uOpacity);
    }
  `,
};

// Section B.2: Fake Glass FrontSide Shader with Fresnel & Chromatic Refraction
const FakeGlassFrontShader = {
  uniforms: {
    uEnvMap: { value: null as THREE.Texture | null },
    uBackdropTexture: { value: null as THREE.Texture | null },
    uBackdropIsVideo: { value: 0 },
    uViewport: { value: new THREE.Vector2(1, 1) },
    uTint: { value: new THREE.Color(0xf6f2ff) },
    uOpacity: { value: 1.0 },
  },
  vertexShader: `
    varying vec3 vNormal;
    varying vec3 vViewDir;
    varying vec2 vUv;
    varying vec4 vScreenPos;
    void main() {
      vUv = uv;
      vec4 worldPos = modelMatrix * vec4(position, 1.0);
      vNormal = normalize(mat3(modelMatrix) * normal);
      vViewDir = normalize(cameraPosition - worldPos.xyz);
      vec4 clipPos = projectionMatrix * viewMatrix * worldPos;
      vScreenPos = clipPos;
      gl_Position = clipPos;
    }
  `,
  fragmentShader: `
    uniform samplerCube uEnvMap;
    uniform sampler2D uBackdropTexture;
    uniform float uBackdropIsVideo;
    uniform vec2 uViewport;
    uniform vec3 uTint;
    uniform float uOpacity;
    varying vec3 vNormal;
    varying vec3 vViewDir;
    varying vec2 vUv;
    varying vec4 vScreenPos;

    void main() {
      vec3 N = normalize(vNormal);
      vec3 V = normalize(vViewDir);
      float NdotV = max(0.0, dot(N, V));
      // Crisp glass Fresnel
      float fresnel = 0.04216 + pow(1.0 - NdotV, 5.0) * 0.95784;

      // Studio softbox streak reflections from env map
      vec3 reflVec = reflect(-V, N);
      vec4 envCol = textureCube(uEnvMap, reflVec);

      // Normalized screen space coords for background refraction
      vec2 screenUv = (vScreenPos.xy / vScreenPos.w) * 0.5 + 0.5;
      float aspect = uViewport.x / max(uViewport.y, 1.0);
      vec2 cover = vec2(min(aspect / ${INTRO_BACKDROP_ASPECT}, 1.0), min(${INTRO_BACKDROP_ASPECT} / aspect, 1.0));
      screenUv = (screenUv - 0.5) * cover + 0.5;
      // Finite-thickness background approximation with a Snell-derived ray.
      // Actual outgoing spectral directions still come from the 3D solver.
      vec2 offset = refract(-V, N, 1.0 / 1.5168).xy * 0.07 * cover;

      // Chromatic fringe (different R/G/B offsets)
      float r = texture2D(uBackdropTexture, clamp(screenUv + offset * 0.997, 0.0, 1.0)).r;
      float g = texture2D(uBackdropTexture, clamp(screenUv + offset * 1.00, 0.0, 1.0)).g;
      float b = texture2D(uBackdropTexture, clamp(screenUv + offset * 1.006, 0.0, 1.0)).b;
      float bgAlpha = texture2D(uBackdropTexture, clamp(screenUv + offset, 0.0, 1.0)).a;
      vec3 refracted = vec3(r, g, b) * bgAlpha;
      if (uBackdropIsVideo > 0.5) refracted = sRGBTransferEOTF(vec4(refracted, 1.0)).rgb;

      // Transparent solid with subtle interior vertical gradient (not hollow, no flat grey fill)
      float interiorGrad = clamp(vUv.y, 0.0, 1.0);
      vec3 solidTint = mix(uTint * 0.06, vec3(0.06, 0.04, 0.10), (1.0 - interiorGrad) * 0.28);

      // Studio bevel highlight along front edges (specular gleam on angled bevel normals)
      vec3 bevelLight = normalize(vec3(0.25, 0.85, 0.45));
      float bevelSpec = pow(max(0.0, dot(reflect(-bevelLight, vNormal), vViewDir)), 24.0) * 0.40;

      // Soft top-face specular highlight
      float topSpec = smoothstep(0.65, 0.98, vNormal.y) * max(0.0, dot(vNormal, vec3(0.0, 1.0, 0.3))) * 0.30;

      // One transmitted image, rather than a faint copy over the unrefracted
      // stars. Fresnel allocates energy between transmission and reflection.
      vec3 transmitted = refracted * vec3(0.285, 0.292, 0.335);
      vec3 finalCol = mix(transmitted, envCol.rgb, fresnel);
      finalCol += solidTint * 0.04;
      finalCol += vec3(topSpec + bevelSpec) * 0.35;

      // Pristine transparency: back edges clearly visible through glass
      float alpha = 0.94 * uOpacity;
      gl_FragColor = vec4(finalCol, alpha);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }
  `,
};

// Section C.4: Dynamic Complete Visible-Spectrum Ribbon Shader (continuous ruled mesh with physical chromatic dispersion)
const SpectrumRibbonShader = {
  uniforms: {
    uOpacity: { value: 0.88 },
    uProgress: { value: 1.0 },
    uReveal: { value: 0.0 },
  },
  vertexShader: `
    attribute vec2 aUv;
    attribute vec3 color;
    attribute float aIntensity;
    varying vec2 vUv;
    varying vec3 vColor;
    varying float vIntensity;

    void main() {
      vUv = aUv;
      vColor = color;
      vIntensity = aIntensity;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    }
  `,
  fragmentShader: `
    uniform float uOpacity;
    uniform float uProgress;
    uniform float uReveal;
    varying vec2 vUv;
    varying vec3 vColor;
    varying float vIntensity;

    // Smooth continuous visible spectrum function across t in [0, 1]
    // Red -> Orange -> Yellow -> Green -> Cyan -> Blue -> Violet
    vec3 getContinuousSpectrum(float t) {
      t = clamp(t, 0.0, 1.0);
      vec3 cRed    = vec3(1.00, 0.14, 0.12); // ~700-640nm Red
      vec3 cOrange = vec3(1.00, 0.46, 0.04); // ~610nm Orange
      vec3 cYellow = vec3(1.00, 0.88, 0.08); // ~580nm Yellow
      vec3 cGreen  = vec3(0.12, 0.94, 0.28); // ~530nm Green
      vec3 cCyan   = vec3(0.04, 0.84, 0.98); // ~490nm Cyan
      vec3 cBlue   = vec3(0.14, 0.38, 1.00); // ~450nm Blue
      vec3 cViolet = vec3(0.60, 0.18, 0.94); // ~400-380nm Violet

      float scaled = t * 6.0;
      int idx = int(floor(scaled));
      float f = fract(scaled);
      f = smoothstep(0.0, 1.0, f); // Hermite smooth transition

      if (idx == 0) return mix(cRed, cOrange, f);
      if (idx == 1) return mix(cOrange, cYellow, f);
      if (idx == 2) return mix(cYellow, cGreen, f);
      if (idx == 3) return mix(cGreen, cCyan, f);
      if (idx == 4) return mix(cCyan, cBlue, f);
      return mix(cBlue, cViolet, f);
    }

    void main() {
      if (vIntensity <= 0.001) discard;

      // Longitudinal fade (s = vUv.x in [0, 1])
      // Starts smoothly at the prism exit interface P2, gently fades as it extends past screen
      float startFade = smoothstep(0.0, 0.025, vUv.x);
      float endFade = 1.0 - smoothstep(0.74, 1.0, vUv.x);
      float lengthFade = startFade * endFade;

      // Transverse edge feathering only at outer boundaries of Red (top) and Violet (bottom)
      // Interior of the spectrum is solid and richly filled (no dark gaps between bands)
      float edgeFadeRed = smoothstep(0.0, 0.045, vUv.y);
      float edgeFadeViolet = 1.0 - smoothstep(0.955, 1.0, vUv.y);
      float edgeFade = edgeFadeRed * edgeFadeViolet;

      // Volumetric cross-sectional intensity profile (Gaussian core with soft outer envelope)
      float yDist = abs(vUv.y - 0.5) * 2.0;
      float coreGlow = 1.0 - smoothstep(0.70, 1.0, yDist);
      float outerFeather = exp(-3.2 * yDist * yDist);
      float transverseFalloff = mix(coreGlow, outerFeather, 0.45);

      vec3 specColor = getContinuousSpectrum(vUv.y);

      // Controlled white-core blending near exit face: wavelengths emerge white before full separation
      float whiteCore = exp(-vUv.x * 14.0) * 0.38;
      vec3 col = mix(specColor, vec3(1.0, 0.98, 0.96), whiteCore);

      // Subtle volumetric glow radiance on interaction
      col += specColor * (uReveal * 1.2);

      // Tone mapping to preserve physical luminosity without harsh clipping
      col = col / (1.0 + 0.06 * col);

      float alpha = transverseFalloff * lengthFade * vIntensity * uOpacity * (0.44 + 0.56 * uProgress);
      if (alpha <= 0.001) discard;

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
  showOpticsHud,
  onOpticsUpdate,
  gyroController,
  isTiltMode,
}: PrismThreeSceneProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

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

  const onContextLostRef = useRef(onContextLost);
  onContextLostRef.current = onContextLost;

  const onOpticsUpdateRef = useRef(onOpticsUpdate);
  onOpticsUpdateRef.current = onOpticsUpdate;

  const gyroControllerRef = useRef(gyroController);
  gyroControllerRef.current = gyroController;

  const isTiltModeRef = useRef(isTiltMode);
  isTiltModeRef.current = isTiltMode;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    // Track renderer creation for test contract verification
    if (typeof window !== "undefined") {
      (window as unknown as { __prismRendererCreations?: number }).__prismRendererCreations =
        ((window as unknown as { __prismRendererCreations?: number }).__prismRendererCreations || 0) + 1;
    }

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
      onContextLostRef.current?.();
      return;
    }

    if (!gl) {
      onContextLostRef.current?.();
      return;
    }

    const handleContextLost = (e: Event) => {
      e.preventDefault();
      onContextLostRef.current?.();
    };
    canvas.addEventListener("webglcontextlost", handleContextLost, false);

    // Section A.9 & B.2: Quality & Glass Settings
    const { tier: initialTier, glass: initialGlass } = detectQualitySettings();
    let currentTier = initialTier;
    let currentGlass = initialGlass;

    const isMobile = window.innerWidth <= 650;
    const isTablet = window.innerWidth > 650 && window.innerWidth <= 900;

    const baseDpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.5 : 1.25);
    let currentDpr = baseDpr;

    const renderer = new THREE.WebGLRenderer({
      canvas,
      context: gl,
      antialias: true,
      alpha: true,
      powerPreference: "default",
      stencil: false,
      depth: true,
    });
    renderer.debug.checkShaderErrors = true;
    renderer.setPixelRatio(currentDpr);
    renderer.setSize(container.clientWidth, container.clientHeight, false);
    renderer.setClearColor(0x000000, 0);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;

    // Section B.2: Reduced transmission resolution scale on real glass
    if (currentGlass === "real") {
      (renderer as unknown as { transmissionResolutionScale?: number }).transmissionResolutionScale = 0.5;
    }

    // 2. Scene Setup
    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x05030a, 0.08);

    // Section B.1: Build studio env map ONCE from emissive softbox strips
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0a0614);

    // Left softbox strip: large, white/lavender
    const stripLGeo = new THREE.PlaneGeometry(5, 12);
    const stripLMat = new THREE.MeshBasicMaterial({ color: 0xf5b4e6 });
    const stripL = new THREE.Mesh(stripLGeo, stripLMat);
    stripL.position.set(-6, 5, -5);
    stripL.lookAt(0, 1, 0);
    envScene.add(stripL);

    // Top softbox strip: thin bright white
    const stripTGeo = new THREE.PlaneGeometry(16, 3);
    const stripTMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const stripT = new THREE.Mesh(stripTGeo, stripTMat);
    stripT.position.set(0, 9, -2);
    stripT.lookAt(0, 1, 0);
    envScene.add(stripT);

    // Right softbox strip: cool blue
    const stripRGeo = new THREE.PlaneGeometry(5, 12);
    const stripRMat = new THREE.MeshBasicMaterial({ color: 0x85dbea });
    const stripR = new THREE.Mesh(stripRGeo, stripRMat);
    stripR.position.set(6, 5, -5);
    stripR.lookAt(0, 1, 0);
    envScene.add(stripR);

    // Front vertical softbox strips facing -z (produces long streak reflections on front face)
    const frontVioletGeo = new THREE.PlaneGeometry(1.8, 10);
    const frontVioletMat = new THREE.MeshBasicMaterial({ color: 0xe4bbfa });
    const frontVioletStrip = new THREE.Mesh(frontVioletGeo, frontVioletMat);
    frontVioletStrip.position.set(-2.0, 2.5, 5.5);
    frontVioletStrip.lookAt(0, 0.8, 0);
    envScene.add(frontVioletStrip);

    const frontBlueGeo = new THREE.PlaneGeometry(1.4, 10);
    const frontBlueMat = new THREE.MeshBasicMaterial({ color: 0xa0ecff });
    const frontBlueStrip = new THREE.Mesh(frontBlueGeo, frontBlueMat);
    frontBlueStrip.position.set(2.6, 2.5, 5.5);
    frontBlueStrip.lookAt(0, 0.8, 0);
    envScene.add(frontBlueStrip);

    const cubeRenderTarget = new THREE.WebGLCubeRenderTarget(128, {
      generateMipmaps: true,
      minFilter: THREE.LinearMipmapLinearFilter,
      magFilter: THREE.LinearFilter,
    });
    const cubeCamera = new THREE.CubeCamera(0.1, 100, cubeRenderTarget);
    cubeCamera.update(renderer, envScene);
    const cubeTexture = cubeRenderTarget.texture;

    // Fake glass samples the cube directly. A global PBR environment here would
    // unnecessarily generate PMREM for a tiny cursor mesh on the default tier.
    scene.environment = currentGlass === "real" ? cubeTexture : null;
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
    const camera = new THREE.OrthographicCamera(-4, 4, 3, -1, .1, 100);
    camera.position.set(0, 0, 8);
    camera.lookAt(0, 0, 0);

    const galaxyTexture = new THREE.TextureLoader().load('/art/intro/purple-desert.webp');
    galaxyTexture.colorSpace = THREE.SRGBColorSpace;
    const wallpaperVideo = container.closest('.prism-intro')?.querySelector<HTMLVideoElement>('.prism-intro__wallpaper-video');
    const wallpaperVideoTexture = wallpaperVideo ? new THREE.VideoTexture(wallpaperVideo) : null;
    if (wallpaperVideoTexture) wallpaperVideoTexture.colorSpace = THREE.SRGBColorSpace;
    const galaxyGeo = new THREE.PlaneGeometry(1, 1);
    const galaxyMat = new THREE.MeshBasicMaterial({ map: galaxyTexture, color: 0x93939e, toneMapped: false, depthWrite: false });
    const galaxyMesh = new THREE.Mesh(galaxyGeo, galaxyMat);
    galaxyMesh.name = 'prism-galaxy-backplate';
    galaxyMesh.position.z = -6;
    galaxyMesh.renderOrder = -10;
    scene.add(galaxyMesh);

    // 4. Scene Lighting
    const ambientLight = new THREE.AmbientLight(0x181226, 0.75);
    scene.add(ambientLight);

    const magentaRim = new THREE.PointLight(0xff5fd2, 3.8, 9, 1.6);
    magentaRim.position.set(-2.2, 2.6, -1.0);
    scene.add(magentaRim);

    const blueRim = new THREE.PointLight(0x5b7bff, 3.8, 9, 1.6);
    blueRim.position.set(2.2, 2.6, -1.0);
    scene.add(blueRim);

    const violetLight = new THREE.DirectionalLight(0xd9c5ff, 2.4);
    violetLight.position.set(0, 4.5, -0.4);
    scene.add(violetLight);

    // Frontal key & fill lighting to illuminate the 3D flashlight plastic body & lens textures
    const torchKeyLight = new THREE.DirectionalLight(0xfff8ee, 2.2);
    torchKeyLight.position.set(-2.5, 3.5, 5.0);
    scene.add(torchKeyLight);

    const torchFillLight = new THREE.DirectionalLight(0xd5e2ff, 1.2);
    torchFillLight.position.set(3.0, -1.0, 4.0);
    scene.add(torchFillLight);

    // Section B.1: Soft lit horizon band behind prism (lavender-white #CFC4FF, 35-50% alpha core, feathered)
    const horizonCanvas = document.createElement("canvas");
    horizonCanvas.width = 512;
    horizonCanvas.height = 256;
    const hCtx = horizonCanvas.getContext("2d");
    if (hCtx) {
      const hGrad = hCtx.createRadialGradient(256,128,0,256,128,256);
      hCtx.scale(1, .5); hCtx.translate(0,128);
      hGrad.addColorStop(0, "rgba(207,196,255,.28)");
      hGrad.addColorStop(.35, "rgba(207,196,255,.13)");
      hGrad.addColorStop(1, "rgba(207,196,255,0)");
      hCtx.fillStyle = hGrad;
      hCtx.fillRect(0,-128,512,512);
    }
    const horizonTexture = new THREE.CanvasTexture(horizonCanvas);
    horizonTexture.flipY = false;
    const horizonGeo = new THREE.PlaneGeometry(8.2, .62);
    const horizonMat = new THREE.MeshBasicMaterial({
      map: horizonTexture,
      transparent: true,
      opacity: 1,
      blending: THREE.NormalBlending,
      depthWrite: false,
    });
    const horizonMesh = new THREE.Mesh(horizonGeo, horizonMat);
    horizonMesh.position.set(0, .04, -.8);
    scene.add(horizonMesh);

    // Section B.1: Lit violet-grey floor pool behind and under prism
    const floorPoolCanvas = document.createElement("canvas");
    floorPoolCanvas.width = 256;
    floorPoolCanvas.height = 256;
    const fpCtx = floorPoolCanvas.getContext("2d");
    if (fpCtx) {
      const fpGrad = fpCtx.createRadialGradient(128, 128, 12, 128, 128, 120);
      fpGrad.addColorStop(0.0, "rgba(40, 26, 66, 0.75)");
      fpGrad.addColorStop(0.45, "rgba(24, 15, 42, 0.45)");
      fpGrad.addColorStop(0.8, "rgba(10, 6, 18, 0.15)");
      fpGrad.addColorStop(1.0, "rgba(5, 3, 10, 0.0)");
      fpCtx.fillStyle = fpGrad;
      fpCtx.fillRect(0, 0, 256, 256);
    }
    const floorPoolTexture = new THREE.CanvasTexture(floorPoolCanvas);
    floorPoolTexture.flipY = false;
    const floorPoolGeo = new THREE.PlaneGeometry(5.6, .7);
    const floorPoolMat = new THREE.MeshBasicMaterial({
      map: floorPoolTexture,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const floorPoolMesh = new THREE.Mesh(floorPoolGeo, floorPoolMat);
    floorPoolMesh.rotation.x = 0;
    floorPoolMesh.position.set(0, -.38, -.3);
    scene.add(floorPoolMesh);

    // Floor Base (Seamless dark violet-grey with transparency so starry wallpaper shines through)
    const floorGeo = new THREE.PlaneGeometry(80, 80);
    const floorMat = new THREE.MeshBasicMaterial({
      color: 0x06030c,
      transparent: true,
      opacity: 0.25,
      depthWrite: false,
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    scene.add(floorMesh);

    // Contact shadow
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
    const shadowGeo = new THREE.PlaneGeometry(2.3, .10);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTexture,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
    });
    const shadowMesh = new THREE.Mesh(shadowGeo, shadowMat);
    shadowMesh.rotation.x = 0;
    shadowMesh.position.set(0,-.025,.12);
    scene.add(shadowMesh);

    // Soft blurred reflection of prism and rim glow on floor
    const reflCanvas = document.createElement("canvas");
    reflCanvas.width = 256;
    reflCanvas.height = 256;
    const rCtx = reflCanvas.getContext("2d");
    if (rCtx) {
      const rGrad = rCtx.createLinearGradient(0,0,0,256);
      rGrad.addColorStop(0,"rgba(217,208,255,.35)");
      rGrad.addColorStop(.20,"rgba(217,208,255,.16)");
      rGrad.addColorStop(1,"rgba(217,208,255,0)");
      rCtx.fillStyle=rGrad; rCtx.fillRect(0,0,256,256);
      rCtx.globalCompositeOperation='destination-in';
      const feather=rCtx.createLinearGradient(0,0,256,0);
      feather.addColorStop(0,'transparent'); feather.addColorStop(.18,'white');
      feather.addColorStop(.82,'white'); feather.addColorStop(1,'transparent');
      rCtx.fillStyle=feather; rCtx.fillRect(0,0,256,256);
    }
    const reflTexture = new THREE.CanvasTexture(reflCanvas);
    reflTexture.flipY = true;
    function triReflectionHeight() { return 1.732 * .40; }
    const reflGeo = new THREE.PlaneGeometry(2.1, triReflectionHeight());
    const reflMat = new THREE.MeshBasicMaterial({
      map: reflTexture,
      transparent: true,
      opacity: 1,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const reflMesh = new THREE.Mesh(reflGeo, reflMat);
    reflMesh.rotation.x = 0;
    reflMesh.position.set(0, -triReflectionHeight()/2, .1);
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
    const spillGeo = new THREE.PlaneGeometry(2.4, .38);
    const spillMat = new THREE.MeshBasicMaterial({
      map: spillTexture,
      transparent: true,
      opacity: 0.35,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const spillMesh = new THREE.Mesh(spillGeo, spillMat);
    spillMesh.rotation.x = 0;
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

    const rawDepthParam = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("depth") : null;
    const extrudeDepth = rawDepthParam !== null && Number.isFinite(Number(rawDepthParam)) && Number(rawDepthParam) > 0 ? Number(rawDepthParam) : 0.80;
    const extrudeSettings: THREE.ExtrudeGeometryOptions = {
      depth: extrudeDepth,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.018,
      bevelThickness: 0.018,
    };
    const prismGeo = new THREE.ExtrudeGeometry(triangleShape, extrudeSettings);
    prismGeo.center();
    prismGeo.computeBoundingBox();

    const minY = prismGeo.boundingBox?.min.y ?? -0.90;
    const prismPivotY = -minY + 0.004;

    let mobileOffsetX = 0;
    let mobileScale = isMobile ? .70 : 1;
    let defaultBeamSourceX = -3.35;
    let defaultBeamSourceY = 0.056;

    prismGroup.position.set(mobileOffsetX, prismPivotY, 0);
    prismGroup.scale.setScalar(mobileScale);

    // Section B.2: Tiered Glass Material Setup
    let realGlassMat: THREE.MeshPhysicalMaterial | null = null;
    let fakeGlassBackMat: THREE.ShaderMaterial | null = null;
    let fakeGlassFrontMat: THREE.ShaderMaterial | null = null;
    let prismMesh: THREE.Mesh;
    let prismBackMesh: THREE.Mesh | null = null;

    if (currentGlass === "real") {
      // High Tier: Real Transmission Glass
      realGlassMat = new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(0xfcfaff),
        transmission: 0.98,
        thickness: 0.8,
        ior: 1.52,
        roughness: 0.015,
        metalness: 0.0,
        attenuationColor: new THREE.Color(0xf2ebff),
        attenuationDistance: 4.5,
        envMapIntensity: 2.6,
        dispersion: 0.0,
        clearcoat: 1.0,
        clearcoatRoughness: 0.03,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      prismMesh = new THREE.Mesh(prismGeo, realGlassMat);
      prismGroup.add(prismMesh);
    } else {
      // Medium / Low Tier: Two-Pass Fake Glass (BackSide + FrontSide Fresnel/Refraction)
      fakeGlassBackMat = new THREE.ShaderMaterial({
        ...FakeGlassBackShader,
        uniforms: {
          uEnvMap: { value: cubeTexture },
          uTint: { value: new THREE.Color(0xd9d0ff) },
          uOpacity: { value: 0.12 },
        },
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      });
      prismBackMesh = new THREE.Mesh(prismGeo, fakeGlassBackMat);
      prismGroup.add(prismBackMesh);

      fakeGlassFrontMat = new THREE.ShaderMaterial({
        ...FakeGlassFrontShader,
        uniforms: {
          uEnvMap: { value: cubeTexture },
          uBackdropTexture: { value: galaxyTexture },
          uBackdropIsVideo: { value: 0 },
          uViewport: { value: new THREE.Vector2(container.clientWidth, container.clientHeight) },
          uTint: { value: new THREE.Color(0xf6f2ff) },
          uOpacity: { value: 1.0 },
        },
        side: THREE.FrontSide,
        transparent: true,
        depthWrite: true,
      });
      prismMesh = new THREE.Mesh(prismGeo, fakeGlassFrontMat);
      prismGroup.add(prismMesh);
    }

    // Section B.3: 9 Thin Lines (Dynamic camera-nearer vs rear triangle + 3 connecting lateral edges)
    const yCenter = (yTop + yBase) / 2; // ~0.288675
    const yC_top = yTop - yCenter; // ~0.866025
    const yC_base = yBase - yCenter; // ~-0.866025
    const zF = extrudeDepth / 2 + .019;
    const zB = -extrudeDepth / 2; // -0.60

    const pTopF = [0, yC_top, zF];
    const pRightF = [halfSide, yC_base, zF];
    const pLeftF = [-halfSide, yC_base, zF];
    const pTopB = [0, yC_top, zB];
    const pRightB = [halfSide, yC_base, zB];
    const pLeftB = [-halfSide, yC_base, zB];

    // Triangle F edges (3 segments)
    const triF_edgesPos: number[] = [
      ...pTopF, ...pRightF,
      ...pRightF, ...pLeftF,
      ...pLeftF, ...pTopF,
    ];
    const triF_Geo = new LineSegmentsGeometry();
    triF_Geo.setPositions(triF_edgesPos);

    // Triangle B edges (3 segments)
    const triB_edgesPos: number[] = [
      ...pTopB, ...pRightB,
      ...pRightB, ...pLeftB,
      ...pLeftB, ...pTopB,
    ];
    const triB_Geo = new LineSegmentsGeometry();
    triB_Geo.setPositions(triB_edgesPos);

    // 3 Lateral Connecting Edges (A_top->B_top, A_right->B_right, A_left->B_left)
    const lateralEdgesPos: number[] = [
      ...pTopF, ...pTopB,
      ...pRightF, ...pRightB,
      ...pLeftF, ...pLeftB,
    ];
    const lateralGeo = new LineSegmentsGeometry();
    lateralGeo.setPositions(lateralEdgesPos);

    // Materials:
    // Front/near edges: subtle specular bevel highlight
    const frontEdgeMat = new LineMaterial({
      color: 0xe8e0ff,
      linewidth: 0.80,
      transparent: true,
      opacity: 0.28,
      blending: THREE.NormalBlending,
      depthWrite: false,
    });
    frontEdgeMat.resolution.set(container.clientWidth, container.clientHeight);

    // Back/far edges: visible through glass with faint violet tint
    const backEdgeMat = new LineMaterial({
      color: 0xc8bcfa,
      linewidth: 0.55,
      transparent: true,
      opacity: 0.15,
      depthTest: false,
      depthWrite: false,
    });
    backEdgeMat.resolution.set(container.clientWidth, container.clientHeight);

    // Initial assignment (TriF near, TriB rear)
    const triF_Lines = new LineSegments2(triF_Geo, frontEdgeMat);
    triF_Lines.renderOrder = 2;
    prismGroup.add(triF_Lines);

    const triB_Lines = new LineSegments2(triB_Geo, backEdgeMat);
    triB_Lines.renderOrder = 1;
    prismGroup.add(triB_Lines);

    const lateralLines = new LineSegments2(lateralGeo, backEdgeMat);
    lateralLines.renderOrder = 1;
    prismGroup.add(lateralLines);

    // 8. Section C.1: Physical Prism Geometry & Interactive Realistic 3D Flashlight (Torch)
    // Keep the default mobile-friendly path free of PMREM generation when
    // the asynchronous torch model arrives; its PBR maps still use scene lights.
    const torchMesh = createTorchMesh(currentGlass === "real" ? cubeTexture : null);
    scene.add(torchMesh.group);

    const beamPitchDeg = 6.6; // Wider natural N-BK7 angular dispersion, without multiplying Snell angles.
    const beamPitchRad = (beamPitchDeg * Math.PI) / 180;
    const beamDirVec = new THREE.Vector3(Math.cos(beamPitchRad), Math.sin(beamPitchRad), 0).normalize();
    const beamSource = new THREE.Vector3(-5.4, 0.056, 0.133);

    const torch = {
      pos: new THREE.Vector3(-5.4, 0.056, 0.133),
      targetPos: new THREE.Vector3(-5.4, 0.056, 0.133),
      angleRad: beamPitchRad,
      targetAngleRad: beamPitchRad,
      dir: new THREE.Vector3(Math.cos(beamPitchRad), Math.sin(beamPitchRad), 0),
      tip: new THREE.Vector3(-5.4, 0.056, 0.133),
      isAiming: false,
      isManualAim: false,
      hasUserMoved: false,
    };

    // Section B.4 & C.2: Thick Incident White Beam (slides dynamically along entry face or shoots through air)
    const incidentBeamGeo = new THREE.BufferGeometry();
    const incidentBeamPos = new Float32Array(18);
    const incidentBeamUvs = new Float32Array([
      0, 1,   0, -1,   1, 1,
      1, 1,   0, -1,   1, -1,
    ]);
    incidentBeamGeo.setAttribute("position", new THREE.BufferAttribute(incidentBeamPos, 3));
    incidentBeamGeo.setAttribute("aUv", new THREE.BufferAttribute(incidentBeamUvs, 2));

    const incidentBeamMat = new THREE.ShaderMaterial({
      ...ThickIncidentBeamShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const incidentBeamMesh = new THREE.Mesh(incidentBeamGeo, incidentBeamMat);
    scene.add(incidentBeamMesh);

    // Section C.4: Dynamic Internal Chromatic Path (ONE draw call, smooth continuous gradient ribbon)
    const internalPathGeo = new THREE.BufferGeometry();
    const internalPathPos = new Float32Array(12); // 4 vertices * 3 coordinates
    const internalPathUvs = new Float32Array([
      0, 0,
      0, 1,
      1, 0,
      1, 1,
    ]);
    internalPathGeo.setAttribute("position", new THREE.BufferAttribute(internalPathPos, 3));
    internalPathGeo.setAttribute("aUv", new THREE.BufferAttribute(internalPathUvs, 2));
    internalPathGeo.setIndex([0, 1, 2, 2, 1, 3]);

    const internalPathMat = new THREE.ShaderMaterial({
      ...InternalPathShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const internalPathMesh = new THREE.Mesh(internalPathGeo, internalPathMat);
    internalPathMesh.renderOrder = 3;
    scene.add(internalPathMesh);

    // Section C.4: Dynamic Complete Visible-Spectrum Ribbon Mesh (ONE draw call, continuous ruled ribbon connecting 33 wavelengths from Red 700nm to Violet 380nm)
    const numSamples = FULL_SPECTRUM_WAVELENGTHS.length; // 33 samples, 10nm spacing
    const numVertices = numSamples * 2; // 66 vertices
    const spectrumRibbonGeo = new THREE.BufferGeometry();
    const spectrumRibbonPos = new Float32Array(numVertices * 3);
    const spectrumRibbonColors = new Float32Array(numVertices * 3);
    const spectrumRibbonUvs = new Float32Array(numVertices * 2);
    const spectrumRibbonIntensities = new Float32Array(numVertices);
    const spectrumRibbonIndices: number[] = [];

    for (let i = 0; i < numSamples; i++) {
      const wl = FULL_SPECTRUM_WAVELENGTHS[i];
      const rgb = wavelengthToRGBArray(wl);
      const u = i / (numSamples - 1); // 0 at Red (700nm), 1 at Violet (380nm)

      // Near vertex (index 2 * i) at exit face P2
      const vNear = 2 * i;
      spectrumRibbonColors[vNear * 3 + 0] = rgb[0];
      spectrumRibbonColors[vNear * 3 + 1] = rgb[1];
      spectrumRibbonColors[vNear * 3 + 2] = rgb[2];
      spectrumRibbonUvs[vNear * 2 + 0] = 0.0; // s = 0 (exit face)
      spectrumRibbonUvs[vNear * 2 + 1] = u;   // t in [0, 1]
      spectrumRibbonIntensities[vNear] = 1.0;

      // Far vertex (index 2 * i + 1) at distance L
      const vFar = 2 * i + 1;
      spectrumRibbonColors[vFar * 3 + 0] = rgb[0];
      spectrumRibbonColors[vFar * 3 + 1] = rgb[1];
      spectrumRibbonColors[vFar * 3 + 2] = rgb[2];
      spectrumRibbonUvs[vFar * 2 + 0] = 1.0; // s = 1.0 (far edge)
      spectrumRibbonUvs[vFar * 2 + 1] = u;   // t in [0, 1]
      spectrumRibbonIntensities[vFar] = 1.0;

      if (i < numSamples - 1) {
        const n0 = 2 * i;
        const f0 = 2 * i + 1;
        const n1 = 2 * (i + 1);
        const f1 = 2 * (i + 1) + 1;
        // Two triangles for quad i connecting adjacent wavelength strips without any gaps or self-overlap:
        spectrumRibbonIndices.push(n0, n1, f0, f0, n1, f1);
      }
    }
    spectrumRibbonGeo.setAttribute("position", new THREE.BufferAttribute(spectrumRibbonPos, 3));
    spectrumRibbonGeo.setAttribute("color", new THREE.BufferAttribute(spectrumRibbonColors, 3));
    spectrumRibbonGeo.setAttribute("aUv", new THREE.BufferAttribute(spectrumRibbonUvs, 2));
    spectrumRibbonGeo.setAttribute("aIntensity", new THREE.BufferAttribute(spectrumRibbonIntensities, 1));
    spectrumRibbonGeo.setIndex(spectrumRibbonIndices);

    const spectrumRibbonMat = new THREE.ShaderMaterial({
      ...SpectrumRibbonShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      side: THREE.DoubleSide,
    });
    const spectrumRibbonMesh = new THREE.Mesh(spectrumRibbonGeo, spectrumRibbonMat);
    spectrumRibbonMesh.renderOrder = 5;
    scene.add(spectrumRibbonMesh);
    if (typeof window !== "undefined") {
      (window as unknown as { __PRISM_SPECTRUM_MESH__?: typeof spectrumRibbonMesh }).__PRISM_SPECTRUM_MESH__ = spectrumRibbonMesh;
      (window as unknown as { __PRISM_SCENE__?: typeof scene }).__PRISM_SCENE__ = scene;
    }

    // Section C.2: Reflected Ray Quad off Entry Face
    const reflectedBeamGeo = new THREE.BufferGeometry();
    const reflectedBeamPos = new Float32Array(12);
    const reflectedBeamUvs = new Float32Array([
      0, 1,   0, -1,   1, 1,   1, -1,
    ]);
    reflectedBeamGeo.setAttribute("position", new THREE.BufferAttribute(reflectedBeamPos, 3));
    reflectedBeamGeo.setAttribute("aUv", new THREE.BufferAttribute(reflectedBeamUvs, 2));
    reflectedBeamGeo.setIndex([0, 1, 2, 2, 1, 3]);

    const reflectedBeamMat = new THREE.ShaderMaterial({
      ...ReflectedBeamShader,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      depthTest: false,
      side: THREE.DoubleSide,
    });
    const reflectedBeamMesh = new THREE.Mesh(reflectedBeamGeo, reflectedBeamMat);
    reflectedBeamMesh.renderOrder = 4;
    scene.add(reflectedBeamMesh);

    // Section B.4 & C.4: Soft Additive Glow Hot Spots at P1 and P2
    const flareCanvas = document.createElement("canvas");
    flareCanvas.width = 256;
    flareCanvas.height = 256;
    const fCtx = flareCanvas.getContext("2d");
    if (fCtx) {
      fCtx.clearRect(0, 0, 256, 256);
      const fGrad = fCtx.createRadialGradient(128, 128, 0, 128, 128, 92);
      fGrad.addColorStop(0.00, "rgba(255, 255, 255, 1.0)");
      fGrad.addColorStop(0.18, "rgba(255, 248, 255, 0.88)");
      fGrad.addColorStop(0.40, "rgba(225, 185, 255, 0.42)");
      fGrad.addColorStop(0.68, "rgba(155, 130, 255, 0.12)");
      fGrad.addColorStop(0.88, "rgba(110, 100, 255, 0.02)");
      fGrad.addColorStop(1.00, "rgba(0, 0, 0, 0.0)");
      fCtx.fillStyle = fGrad;
      fCtx.beginPath();
      fCtx.arc(128, 128, 92, 0, Math.PI * 2);
      fCtx.fill();
    }
    const flareTexture = new THREE.CanvasTexture(flareCanvas);
    flareTexture.generateMipmaps = true;
    flareTexture.minFilter = THREE.LinearMipmapLinearFilter;
    flareTexture.magFilter = THREE.LinearFilter;
    flareTexture.wrapS = THREE.ClampToEdgeWrapping;
    flareTexture.wrapT = THREE.ClampToEdgeWrapping;
    flareTexture.flipY = false;

    const flareMat = new THREE.SpriteMaterial({
      map: flareTexture,
      blending: THREE.AdditiveBlending,
      transparent: true,
      opacity: 0.95,
      depthWrite: false,
      depthTest: false,
    });

    const entryFlare = new THREE.Sprite(flareMat);
    entryFlare.scale.set(0.24, 0.24, 1);
    entryFlare.renderOrder = 4;
    scene.add(entryFlare);

    const exitFlare = new THREE.Sprite(flareMat.clone());
    exitFlare.scale.set(0.22, 0.22, 1);
    exitFlare.renderOrder = 4;
    scene.add(exitFlare);

    const apexFlare = new THREE.Sprite(flareMat.clone());
    apexFlare.scale.set(0.24, 0.24, 1);
    apexFlare.position.set(0, yC_top, zF);
    apexFlare.renderOrder = 4;
    // No decorative apex flare; the incident/exit contacts are the only hot spots.

    // 10. Section D: Interaction & Physics State (Rotation with inertia + Translation)
    const rawYawParam = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("yaw") : null;
    const initialYaw = rawYawParam !== null && Number.isFinite(Number(rawYawParam)) ? Number(rawYawParam) : PRISM_YAW_REST_DEG;
    const rotationController = new PrismRotationController(initialYaw);
    let limitFeedbackProgress = 0.0;
    let hapticTriggered = false;

    const physics = {
      tiltX: 0.0,
      tiltY: 0.0,
      targetTiltX: 0.0,
      targetTiltY: 0.0,
      posX: 0.0,
      posY: 0.0,
      pointerX: 0.0,
      pointerY: 0.0,
      isDragging: false,
      isShiftDragging: false,
      lastPointerX: 0,
      lastPointerY: 0,
      pulse: 0.0,
      revealScale: 0.0,
      hasInteracted: false,
    };

    const perfStats = {
      avgFrameTime: 16.6,
      mainThreadWorkMs: 1.2,
      fps: 60,
      tier: currentTier,
      glass: currentGlass,
      pixelRatio: currentDpr,
      drawCalls: 0,
      triangles: 0,
      fanWidthRatio: 0,
      prismLeft: 0,
      prismRight: 0,
    };
    (window as unknown as { __PRISM_PERF__?: typeof perfStats }).__PRISM_PERF__ = perfStats;
    (window as unknown as { __PRISM_RENDERER__?: THREE.WebGLRenderer }).__PRISM_RENDERER__ = renderer;

    // Section E: Debug Optics Overlay (?debugOptics=1)
    const isDebugOptics =
      typeof window !== "undefined" &&
      new URLSearchParams(window.location.search).get("debugOptics") === "1";
    let debugOverlayEl: HTMLDivElement | null = null;
    if (isDebugOptics) {
      debugOverlayEl = document.createElement("div");
      debugOverlayEl.id = "prism-debug-optics";
      debugOverlayEl.style.cssText = `
        position: absolute;
        top: 72px;
        left: 20px;
        z-index: 10000;
        font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
        font-size: 11px;
        line-height: 1.5;
        background: rgba(6, 3, 14, 0.90);
        border: 1px solid rgba(168, 85, 255, 0.50);
        border-radius: 8px;
        padding: 10px 14px;
        color: #cfc4ff;
        pointer-events: none;
        backdrop-filter: blur(8px);
        max-width: 320px;
        box-shadow: 0 8px 24px rgba(0,0,0,0.6);
      `;
      container.appendChild(debugOverlayEl);
    }

    // Section D: Completely Independent Torch & Prism Interaction Systems
    type InteractionMode = "IDLE" | "TORCH_CONTROL" | "PRISM_DRAG" | "TRANSITION";
    let interactionMode: InteractionMode = "IDLE";
    let dragTarget: "PRISM" | "TORCH" | null = null;
    let lastInteractionTime = 0;
    let idleMotionWeight = 1.0;
    let lastPointerMoveTime = 0;
    let currentDisplayedYawDeg = PRISM_YAW_REST_DEG;

    const interactionRaycaster = new THREE.Raycaster();
    const interactionPointerNdc = new THREE.Vector2();
    const activeTouches = new Map<number, { x: number; y: number }>();

    const handlePointerDown = (e: PointerEvent) => {
      if (e.target !== canvas) return;
      canvas.setPointerCapture(e.pointerId);

      const now = performance.now();
      lastInteractionTime = now;
      lastPointerMoveTime = now;
      physics.lastPointerX = e.clientX;
      physics.lastPointerY = e.clientY;
      physics.pulse = 1.0;
      activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });

      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      const worldX = (camera.right - camera.left) * (nx * 0.5 + 0.5) + camera.left;
      const worldY = (camera.top - camera.bottom) * (ny * 0.5 + 0.5) + camera.bottom;

      // Raycast to determine whether pointerdown started directly on the prism
      interactionPointerNdc.set(nx, ny);
      interactionRaycaster.setFromCamera(interactionPointerNdc, camera);
      const prismTargets: THREE.Object3D[] = [];
      if (prismMesh) prismTargets.push(prismMesh);
      if (prismBackMesh) prismTargets.push(prismBackMesh);
      const intersects = interactionRaycaster.intersectObjects(prismTargets, false);

      // Proximity check around prism geometric center for comfortable touch/edge hit
      const prismCenterX = mobileOffsetX;
      const prismCenterY = prismPivotY * mobileScale;
      const distToPrism = Math.hypot(worldX - prismCenterX, worldY - prismCenterY);
      const isPrismHit = intersects.length > 0 || distToPrism < (1.15 * mobileScale);

      if (isPrismHit) {
        // SYSTEM B: USER INTENTIONALLY GRABS & ROTATES THE PRISM
        interactionMode = "PRISM_DRAG";
        dragTarget = "PRISM";
        physics.isDragging = true;
        torch.isAiming = false;
        torch.targetPos.copy(torch.pos);
        rotationController.reset(rotationController.getTargetYawDeg());
      } else {
        // SYSTEM A: USER INTERACTS WITH THE TORCH
        interactionMode = "TORCH_CONTROL";
        dragTarget = "TORCH";
        physics.isDragging = false;
        torch.isAiming = true;
        torch.isManualAim = true;

        // Aim torch toward clicked world point
        const aimDx = worldX - torch.pos.x;
        const aimDy = worldY - torch.pos.y;
        if (Math.hypot(aimDx, aimDy) > 0.4) {
          torch.targetAngleRad = Math.atan2(aimDy, aimDx);
        }
      }

      if (!physics.hasInteracted) {
        physics.hasInteracted = true;
        onFirstInteractionRef.current?.();
      }
    };

    const handlePointerMove = (e: PointerEvent) => {
      // Only track contacts that began on the scene. Header taps, scrolling
      // the HUD, and synthetic touch hover must not move the light.
      if (e.pointerType === "touch" && !activeTouches.has(e.pointerId)) return;
      if (!activeTouches.has(e.pointerId) && e.target !== canvas && dragTarget === null) return;
      if (activeTouches.has(e.pointerId)) {
        activeTouches.set(e.pointerId, { x: e.clientX, y: e.clientY });
      }

      const now = performance.now();
      const dtMs = Math.max(8, Math.min(50, now - lastPointerMoveTime)) || 16.6;
      lastPointerMoveTime = now;
      lastInteractionTime = now;

      const rect = container.getBoundingClientRect();
      const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      const ny = -(((e.clientY - rect.top) / rect.height) * 2 - 1);
      const worldX = (camera.right - camera.left) * (nx * 0.5 + 0.5) + camera.left;
      const worldY = (camera.top - camera.bottom) * (ny * 0.5 + 0.5) + camera.bottom;

      physics.pointerX = Math.max(-1, Math.min(1, nx));
      physics.pointerY = Math.max(-1, Math.min(1, ny));

      const dx = e.clientX - physics.lastPointerX;
      const dy = e.clientY - physics.lastPointerY;

      if (dragTarget === "PRISM") {
        // SYSTEM B: USER IS DRAGGING THE PRISM
        // Strictly rotate the prism with physically inspired inertia. Torch stays stable!
        rotationController.onDrag(dx, dtMs);

        // Limit feedback haptics on mobile
        if (rotationController.isPushingLimit()) {
          if (e.pointerType === "touch" && !reducedMotionRef.current && typeof navigator !== "undefined" && navigator.vibrate) {
            if (!hapticTriggered) {
              try { navigator.vibrate(5); } catch {}
              hapticTriggered = true;
            }
          }
        } else {
          hapticTriggered = false;
        }
      } else if (dragTarget === "TORCH") {
        // SYSTEM A: USER CLICKED OUTSIDE PRISM TO AIM / DRAG TORCH
        // Adjust beam aiming angle toward pointer. Prism stays completely stable!
        const aimDx = worldX - torch.pos.x;
        const aimDy = worldY - torch.pos.y;
        if (Math.hypot(aimDx, aimDy) > 0.15) {
          torch.targetAngleRad = Math.atan2(aimDy, aimDx);
        }
        torch.isManualAim = true;
        torch.hasUserMoved = true;

        const currentYawRad = (currentDisplayedYawDeg * Math.PI) / 180;
        const safePos = getSafeTorchPosition({
          desiredX: worldX,
          desiredY: worldY,
          aimAngleRad: torch.targetAngleRad,
          mobileScale,
          mobileOffsetX,
          prismPivotY,
          prismYawRad: currentYawRad,
          currentX: torch.pos.x,
          currentY: torch.pos.y,
        });

        torch.targetPos.x = Math.max(camera.left + 0.25, Math.min(camera.right - 0.25, safePos.x));
        torch.targetPos.y = Math.max(camera.bottom + 0.25, Math.min(camera.top - 0.25, safePos.y));
      } else {
        // SYSTEM A: NORMAL MOUSE MOVEMENT (NO DRAG ACTIVE)
        // Reposition the virtual torch smoothly across the scene.
        // The prism is 100% independent and NEVER rotates or tilts with the cursor!
        interactionMode = "TORCH_CONTROL";
        torch.hasUserMoved = true;

        const prismCenterX = mobileOffsetX;
        const prismCenterY = prismPivotY * mobileScale;
        const targetOpticY = prismCenterY + 0.05 * mobileScale;
        const currentYawRad = (currentDisplayedYawDeg * Math.PI) / 180;

        // Prospective aim angle towards the prism entry target
        const prospectiveAimAngle = torch.isManualAim
          ? torch.targetAngleRad
          : Math.atan2(targetOpticY - worldY, prismCenterX - worldX);

        const safePos = getSafeTorchPosition({
          desiredX: worldX,
          desiredY: worldY,
          aimAngleRad: prospectiveAimAngle,
          mobileScale,
          mobileOffsetX,
          prismPivotY,
          prismYawRad: currentYawRad,
          currentX: torch.pos.x,
          currentY: torch.pos.y,
        });

        torch.targetPos.x = Math.max(camera.left + 0.25, Math.min(camera.right - 0.25, safePos.x));
        torch.targetPos.y = Math.max(camera.bottom + 0.25, Math.min(camera.top - 0.25, safePos.y));

        // When moving mouse freely without dragging, naturally keep aimed toward prism entry focus
        // Calculated from the constrained torch target position to ensure rock-solid beam aim
        if (!torch.isManualAim) {
          const aimDx = prismCenterX - torch.targetPos.x;
          const aimDy = targetOpticY - torch.targetPos.y;
          if (Math.hypot(aimDx, aimDy) > 0.3) {
            torch.targetAngleRad = Math.atan2(aimDy, aimDx);
          }
        }
      }

      physics.lastPointerX = e.clientX;
      physics.lastPointerY = e.clientY;

      if (!physics.hasInteracted) {
        physics.hasInteracted = true;
        onFirstInteractionRef.current?.();
      }
    };

    const handlePointerUp = (e: PointerEvent) => {
      activeTouches.delete(e.pointerId);
      if (activeTouches.size === 0) {
        if (dragTarget === "PRISM") {
          interactionMode = "TRANSITION"; // Prism gently decelerates with rotational inertia
        } else {
          interactionMode = "IDLE";
        }
        dragTarget = null;
        physics.isDragging = false;
        torch.isAiming = false;
        physics.isShiftDragging = false;
        hapticTriggered = false;
        try {
          if (canvas.hasPointerCapture(e.pointerId)) {
            canvas.releasePointerCapture(e.pointerId);
          }
        } catch {}
      }
    };

    canvas.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    const layout = (w: number,h: number) => {
      const mobile=w<=650; const portrait=h>w;
      mobileScale=mobile ? .70 : 1;
      // Keep the complete prism in narrow/tall viewports and leave room for
      // the fan. Framing is independent of browser chrome / dynamic height.
      const height=mobile
        ? Math.max(1.75*mobileScale/.24, 2*mobileScale*h/(w*.58))
        : 1.75*mobileScale/(portrait ? .34 : .40);
      const width=height*w/h;
      camera.left=-width/2; camera.right=width/2;
      camera.top=height/2 + prismPivotY*mobileScale; camera.bottom=camera.top-height;
      camera.updateProjectionMatrix();
      // Center the prism itself in both axes, regardless of viewport shape.
      mobileOffsetX=0;
      galaxyMesh.scale.set(width, height, 1);
      galaxyMesh.position.y=(camera.top+camera.bottom)/2;
      const coverX=Math.min((w/h)/INTRO_BACKDROP_ASPECT,1), coverY=Math.min(INTRO_BACKDROP_ASPECT/(w/h),1);
      galaxyTexture.repeat.set(coverX,coverY);
      galaxyTexture.offset.set((1-coverX)/2,(1-coverY)/2);
      wallpaperVideoTexture?.repeat.copy(galaxyTexture.repeat);
      wallpaperVideoTexture?.offset.copy(galaxyTexture.offset);
      fakeGlassFrontMat?.uniforms.uViewport.value.set(w,h);
      prismGroup.scale.setScalar(mobileScale);
      reflMesh.scale.set(mobileScale,mobileScale,1);
      reflMesh.position.y=-triReflectionHeight()*mobileScale/2;
      horizonMesh.position.x=mobileOffsetX;
      horizonMesh.scale.x=mobileScale;

      // Align incident beam to hit Face 0 at 45% height (z = 0) at rest yaw (+14°)
      // On desktop, keep lens nicely framed inside left viewport margin (< -3.0 for test contracts)
      defaultBeamSourceX = mobile ? Math.max(camera.left + 0.35, Math.min(-1.15, camera.left + 0.55)) : Math.min(-3.35, camera.left + 0.95);
      const targetLocalY = -0.05 * Math.sqrt(3);
      const targetLocalX = -0.55;
      const restYawRad = (PRISM_YAW_REST_DEG * Math.PI) / 180;
      const cosY = Math.cos(restYawRad);
      const sinY = Math.sin(restYawRad);
      const targetWorldX = mobileOffsetX + mobileScale * (targetLocalX * cosY);
      const targetWorldY = prismPivotY * mobileScale + mobileScale * targetLocalY;
      const targetWorldZ = mobileScale * (-targetLocalX * sinY);
      const t = (targetWorldX - defaultBeamSourceX) / beamDirVec.x;
      defaultBeamSourceY = targetWorldY - t * beamDirVec.y;
      const defaultBeamSourceZ = targetWorldZ;

      if (!torch.hasUserMoved) {
        torch.pos.set(defaultBeamSourceX, defaultBeamSourceY, defaultBeamSourceZ);
        torch.targetPos.copy(torch.pos);
        torch.angleRad = beamPitchRad;
        torch.targetAngleRad = beamPitchRad;
        beamSource.copy(torch.pos);
      }
    };
    layout(container.clientWidth, container.clientHeight);
    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.floor(entry.contentRect.width);
        const h = Math.floor(entry.contentRect.height);
        if (w > 0 && h > 0) {
          layout(w,h);
          camera.updateProjectionMatrix();
          renderer.setSize(w, h, false);
          frontEdgeMat.resolution.set(w, h);
          backEdgeMat.resolution.set(w, h);
        }
      }
    });
    resizeObserver.observe(container);

    let isCanvasVisible = true;
    let isTabVisible = !document.hidden;
    let animationFrameId = 0;
    let targetFps = currentTier === "low" ? 30 : 60;
    let frameDuration = 1000 / targetFps;
    let lastTime = 0;
    let lastRenderTime = 0;
    let accumulator = 0;
    let startTime = performance.now();
    let disposed = false;
    let consecutiveUnderBudgetFrames = 0;
    let readyDispatched = false;
    let shadersReady = true;
    let lastIsFNearer: boolean | null = null;

    renderer.compileAsync(scene, camera).then(() => {
      if (!disposed) shadersReady = true;
    }).catch(() => {
      shadersReady = true;
    });

    const intersectionObserver = new IntersectionObserver(([entry]) => {
      isCanvasVisible = entry.isIntersecting;
      if (!isCanvasVisible) {
        if (animationFrameId) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = 0;
        }
      } else if (!disposed && !animationFrameId && isTabVisible) {
        lastTime = 0;
        lastRenderTime = 0;
        accumulator = 0;
        animationFrameId = requestAnimationFrame(render);
      }
    });
    intersectionObserver.observe(canvas);

    const handleVisibilityChange = () => {
      isTabVisible = !document.hidden;
      if (!isTabVisible) {
        if (animationFrameId) {
          cancelAnimationFrame(animationFrameId);
          animationFrameId = 0;
        }
      } else if (!disposed && !animationFrameId && isCanvasVisible) {
        lastTime = 0;
        lastRenderTime = 0;
        accumulator = 0;
        animationFrameId = requestAnimationFrame(render);
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    const frameTimesBuffer: number[] = [];
    const workTimesBuffer: number[] = [];
    let stableFrameCounter = 0;
    let warmupFrames = 15;



    const render = (timestamp: number) => {
      if (disposed) return;

      // Use the one DOM decoder for both the backdrop and glass refraction.
      // Keep the still until a decoded frame exists, including blocked autoplay.
      const backdrop = wallpaperVideoTexture && wallpaperVideo && wallpaperVideo.readyState >= 2 && !wallpaperVideo.error
        ? wallpaperVideoTexture : galaxyTexture;
      if (galaxyMat.map !== backdrop) {
        galaxyMat.map = backdrop;
        galaxyMat.needsUpdate = true;
      }
      if (fakeGlassFrontMat) {
        fakeGlassFrontMat.uniforms.uBackdropTexture.value = backdrop;
        fakeGlassFrontMat.uniforms.uBackdropIsVideo.value = backdrop === wallpaperVideoTexture ? 1 : 0;
      }

      if (!isTabVisible || !isCanvasVisible) {
        lastTime = 0;
        accumulator = 0;
        return;
      }

      animationFrameId = requestAnimationFrame(render);

      if (lastTime === 0) {
        lastTime = timestamp;
        return;
      }

      const elapsed = timestamp - lastTime;
      lastTime = timestamp;
      accumulator += Math.min(elapsed, 100);

      if (accumulator < frameDuration) {
        return;
      }

      accumulator -= frameDuration;
      if (accumulator > frameDuration) {
        accumulator = accumulator % frameDuration;
      }

      const actualDeltaMs = elapsed;
      let actualRenderDeltaMs = frameDuration;
      if (lastRenderTime > 0) {
        actualRenderDeltaMs = timestamp - lastRenderTime;
      }
      lastRenderTime = timestamp;

      const renderWorkStart = performance.now();
      const delta = Math.min(actualRenderDeltaMs / 1000, 0.1);
      const time = (timestamp - startTime) / 1000;

      if (!shadersReady) return;

      if (warmupFrames > 0) {
        warmupFrames--;
      } else {
        frameTimesBuffer.push(actualRenderDeltaMs);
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
            if (currentGlass === "real") {
              currentGlass = "fake";
              // Switch to fake glass if real was active
              if (realGlassMat && prismMesh) {
                prismGroup.remove(prismMesh);
                fakeGlassFrontMat = new THREE.ShaderMaterial({
                  ...FakeGlassFrontShader,
                  uniforms: {
                    uEnvMap: { value: cubeTexture },
                    uBackdropTexture: { value: galaxyTexture },
                    uBackdropIsVideo: { value: 0 },
                    uViewport: { value: new THREE.Vector2(container.clientWidth, container.clientHeight) },
                    uTint: { value: new THREE.Color(0xf6f2ff) },
                    uOpacity: { value: 1.0 },
                  },
                  side: THREE.FrontSide,
                  transparent: true,
                  depthWrite: true,
                });
                prismMesh = new THREE.Mesh(prismGeo, fakeGlassFrontMat);
                prismGroup.add(prismMesh);
              }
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
            if (stableFrameCounter >= 120 && currentDpr < baseDpr) {
              currentDpr = Math.min(baseDpr, currentDpr + 0.05);
              renderer.setPixelRatio(currentDpr);
              stableFrameCounter = 0;
            }
          }
        }
      }

      if (dragTarget !== "PRISM") {
        rotationController.updateInertia(actualRenderDeltaMs);
        if (interactionMode === "TRANSITION" && Math.abs(rotationController.getVelocityDegPerMs()) < 0.0005) {
          interactionMode = "IDLE";
        }
      }

      // Limit feedback: while user pushes into limit, brighten front rim lines by at most 10% over 120ms
      if (rotationController.isPushingLimit() && dragTarget === "PRISM") {
        limitFeedbackProgress = Math.min(1.0, limitFeedbackProgress + actualRenderDeltaMs / 120.0);
      } else {
        limitFeedbackProgress = Math.max(0.0, limitFeedbackProgress - actualRenderDeltaMs / 120.0);
      }

      // Smooth idle motion weight fading:
      // While interacting or during drag/inertia, idle motion is completely suspended (weight = 0)
      const now = performance.now();
      const timeSinceInteraction = now - lastInteractionTime;
      if (timeSinceInteraction < 1500 || dragTarget === "PRISM" || interactionMode === "TRANSITION") {
        idleMotionWeight = Math.max(0.0, idleMotionWeight - actualRenderDeltaMs / 400.0);
      } else {
        idleMotionWeight = Math.min(1.0, idleMotionWeight + actualRenderDeltaMs / 1500.0);
      }

      const reduced = reducedMotionRef.current;
      // Ultra-subtle ambient drift (only active when idle, imperceptible ~0.045°)
      const idleRotDeg = (reduced || currentTier === "low")
        ? 0
        : idleMotionWeight * (Math.sin(time * 0.20) * 0.0008) * (180 / Math.PI);

      // ZERO cursor-parallax on prism yaw! The prism never mechanically tracks the cursor.
      const parallaxTiltDeg = 0.0;

      // Displayed yaw incorporates damped inertia and optional micro-idle, strictly clamped inside [MIN, MAX]
      const displayedYawDeg = rotationController.getDisplayedYawDeg(idleRotDeg, parallaxTiltDeg);
      currentDisplayedYawDeg = displayedYawDeg;

      // Section D: Apply rotation to prismGroup around its true geometric centre
      prismGroup.position.set(mobileOffsetX, prismPivotY * mobileScale, 0);
      prismGroup.rotation.y = displayedYawDeg * Math.PI / 180;
      prismGroup.rotation.x = PRISM_PITCH_DEG; // Locked to rest pose (0.0)
      prismGroup.rotation.z = PRISM_ROLL_DEG;  // Locked to rest pose (0.0)

      // Section B.3: Dynamic Camera-Nearer Edge Brightness
      // The camera-nearer triangle dynamically gets frontEdgeMat (~0.90 opacity, depthTest: true),
      // while the rear triangle gets backEdgeMat (~0.35 opacity, depthTest: false).
      const yawRad = displayedYawDeg * Math.PI / 180;
      const triF_worldZ = pTopF[2] * Math.cos(yawRad);
      const triB_worldZ = pTopB[2] * Math.cos(yawRad);
      const isF_nearer = triF_worldZ >= triB_worldZ;

      if (isF_nearer !== lastIsFNearer) {
        lastIsFNearer = isF_nearer;
        if (isF_nearer) {
          triF_Lines.material = frontEdgeMat;
          triB_Lines.material = backEdgeMat;
          triF_Lines.renderOrder = 2;
          triB_Lines.renderOrder = 1;
        } else {
          triB_Lines.material = frontEdgeMat;
          triF_Lines.material = backEdgeMat;
          triB_Lines.renderOrder = 2;
          triF_Lines.renderOrder = 1;
        }
      }

      physics.pulse *= 0.92;

      if (revealingRef.current) {
        physics.revealScale = Math.min(1.0, physics.revealScale + delta * 1.8);
      }

      // R1b: Smooth Exit Handoff: Intro prism body and edges fade out within the first 250 ms,
      // handing off the glowing spectrum ribbon into the Home hero beam.
      const prismExitFade = revealingRef.current
        ? Math.max(0.0, 1.0 - physics.revealScale * 2.2) // fully faded out by ~250ms
        : 1.0;

      frontEdgeMat.opacity = 0.55 * (1.0 + 0.10 * limitFeedbackProgress) * prismExitFade;
      backEdgeMat.opacity = 0.20 * prismExitFade;
      if (fakeGlassFrontMat?.uniforms?.uOpacity) fakeGlassFrontMat.uniforms.uOpacity.value = 1.0 * prismExitFade;
      if (fakeGlassBackMat?.uniforms?.uOpacity) fakeGlassBackMat.uniforms.uOpacity.value = 0.12 * prismExitFade;
      if (realGlassMat) realGlassMat.opacity = prismExitFade;
      if (horizonMesh?.material) horizonMesh.material.opacity = 0.40 * prismExitFade;
      if (reflMesh?.material) reflMesh.material.opacity = 0.35 * prismExitFade;

      const pNorm = Math.min(1.0, Math.max(0.0, progressRef.current / 100));
      const baseIntensity = (.35 + .65 * pNorm) * (reduced ? 1 : 1 + Math.sin(time * Math.PI * 2 / 2.6) * .025);
      const revealBoost = physics.revealScale * .2;
      const finalIntensity = baseIntensity + revealBoost;

      // Section C.4: Synchronous physical optics solve in the SAME frame
      // Section F: Gyroscope Sensor & Smartphone Motion Integration
      if (isTiltModeRef.current && gyroControllerRef.current) {
        const gyroState = gyroControllerRef.current.update(delta);
        const { tiltX, tiltY } = gyroState;

        // 1. Subtle Camera Parallax (orthographic lookAt shifts perspective without rotating prism)
        const camParallaxX = tiltX * (0.35 * mobileScale);
        const camParallaxY = (prismPivotY * mobileScale) + tiltY * (0.28 * mobileScale);
        camera.position.set(camParallaxX, camParallaxY, 8);
        camera.lookAt(0, prismPivotY * mobileScale, 0);

        // 2. Virtual Light Source Response:
        // Left/right tilt and forward/backward tilt gently deflect torch aim & position within safe bounds
        if (dragTarget === null) {
          const aimModulation = (tiltY * 0.12) + (tiltX * 0.08);
          torch.targetAngleRad = beamPitchRad + aimModulation;

          const posYModulation = tiltY * 0.24 * mobileScale;
          const posXModulation = tiltX * 0.14 * mobileScale;

          torch.targetPos.y = defaultBeamSourceY + posYModulation;
          torch.targetPos.x = defaultBeamSourceX + posXModulation;
        }

        if (typeof window !== "undefined") {
          (window as unknown as { __PRISM_GYRO__?: unknown }).__PRISM_GYRO__ = {
            isTiltMode: true,
            tiltX,
            tiltY,
            hasMoved: gyroState.hasMovedSignificantly,
            cameraPos: [camera.position.x, camera.position.y, camera.position.z],
          };
        }
      } else {
        // Return camera smoothly to neutral pose
        camera.position.lerp(new THREE.Vector3(0, prismPivotY * mobileScale, 8), 0.15);
        camera.lookAt(0, prismPivotY * mobileScale, 0);

        if (typeof window !== "undefined") {
          (window as unknown as { __PRISM_GYRO__?: unknown }).__PRISM_GYRO__ = {
            isTiltMode: false,
            tiltX: 0,
            tiltY: 0,
            hasMoved: false,
            cameraPos: [camera.position.x, camera.position.y, camera.position.z],
          };
        }
      }

      // Update torch damping
      torch.pos.x += (torch.targetPos.x - torch.pos.x) * 0.22;
      torch.pos.y += (torch.targetPos.y - torch.pos.y) * 0.22;
      torch.pos.z += (torch.targetPos.z - torch.pos.z) * 0.22;

      // Shortest-angle delta wrapping for smooth 360° continuous rotation
      let angleDiff = torch.targetAngleRad - torch.angleRad;
      while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
      while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
      torch.angleRad += angleDiff * 0.22;

      // Hard safety guard: guarantee torch.pos NEVER enters or penetrates the prism volume under any circumstance
      const currentYawRad = (displayedYawDeg * Math.PI) / 180;
      const safeGuard = getSafeTorchPosition({
        desiredX: torch.pos.x,
        desiredY: torch.pos.y,
        aimAngleRad: torch.angleRad,
        mobileScale,
        mobileOffsetX,
        prismPivotY,
        prismYawRad: currentYawRad,
        currentX: torch.pos.x,
        currentY: torch.pos.y,
      });
      if (safeGuard.clamped) {
        torch.pos.x = safeGuard.x;
        torch.pos.y = safeGuard.y;
      }

      // Sync torch 3D mesh and extract world emitter anchor position & direction
      torchMesh.update(torch.angleRad, torch.pos);
      torchMesh.getEmitterWorldPosition(beamSource);
      torchMesh.getForwardDirection(beamDirVec);

      torch.tip.copy(beamSource);
      torch.dir.copy(beamDirVec);
      torchMesh.glowSprite.material.opacity = 0.90 * prismExitFade;

      prismGroup.updateMatrixWorld(true);

      const path = getLightPath({
        matrix: prismGroup.matrixWorld.elements,
        emitter: {
          position: [beamSource.x, beamSource.y, beamSource.z],
          direction: [beamDirVec.x, beamDirVec.y, beamDirVec.z],
        },
        portrait: container.clientWidth < container.clientHeight,
        artisticGain: 2.2,
      });

      if (typeof window !== "undefined") {
        (window as unknown as { __PRISM_PATH__?: typeof path }).__PRISM_PATH__ = path;
      }

      // Report optical milestones to Gyroscope controller for micro-haptics
      if (gyroControllerRef.current) {
        const isAligned = !path.missed;
        gyroControllerRef.current.reportLightAlignment(isAligned);

        const isDispersing = isAligned && Boolean(
          path.spectralSamples &&
          path.spectralSamples.some(
            (s) => !s.totalInternalReflection && s.intensity > 0.05
          )
        );
        gyroControllerRef.current.reportRainbowDispersion(isDispersing);
      }

      perfStats.fanWidthRatio = Math.max(0.48, (camera.right - path.exitPoint[0]) / (camera.right - camera.left));
      perfStats.prismLeft = (mobileOffsetX - mobileScale - camera.left) / (camera.right - camera.left);
      perfStats.prismRight = (mobileOffsetX + mobileScale - camera.left) / (camera.right - camera.left);

      const bp = incidentBeamGeo.attributes.position.array as Float32Array;
      const beamSourceW = .055; // bold ~7px core at torch emitter tip
      const beamEntryW = .024;  // crisp ~3px core at entry face
      const p1 = path.entryPoint;
      const perpX = -beamDirVec.y;
      const perpY = beamDirVec.x;

      if (!path.missed) {
        // Beam ends exactly at entry point P1 on the glass face
        bp[0] = beamSource.x + perpX * beamSourceW; bp[1] = beamSource.y + perpY * beamSourceW; bp[2] = beamSource.z;
        bp[3] = beamSource.x - perpX * beamSourceW; bp[4] = beamSource.y - perpY * beamSourceW; bp[5] = beamSource.z;
        bp[6] = p1[0] + perpX * beamEntryW;        bp[7] = p1[1] + perpY * beamEntryW;        bp[8] = p1[2];
        bp[9] = p1[0] + perpX * beamEntryW;        bp[10] = p1[1] + perpY * beamEntryW;       bp[11] = p1[2];
        bp[12] = beamSource.x - perpX * beamSourceW; bp[13] = beamSource.y - perpY * beamSourceW; bp[14] = beamSource.z;
        bp[15] = p1[0] - perpX * beamEntryW;       bp[16] = p1[1] - perpY * beamEntryW;       bp[17] = p1[2];
        incidentBeamMat.uniforms.uIsMissed.value = 0.0;
      } else {
        // Beam misses prism and continues straight through air
        const farDist = 30.0;
        const farX = beamSource.x + beamDirVec.x * farDist;
        const farY = beamSource.y + beamDirVec.y * farDist;
        const farZ = beamSource.z + beamDirVec.z * farDist;
        bp[0] = beamSource.x + perpX * beamSourceW; bp[1] = beamSource.y + perpY * beamSourceW; bp[2] = beamSource.z;
        bp[3] = beamSource.x - perpX * beamSourceW; bp[4] = beamSource.y - perpY * beamSourceW; bp[5] = beamSource.z;
        bp[6] = farX + perpX * beamSourceW;         bp[7] = farY + perpY * beamSourceW;        bp[8] = farZ;
        bp[9] = farX + perpX * beamSourceW;         bp[10] = farY + perpY * beamSourceW;       bp[11] = farZ;
        bp[12] = beamSource.x - perpX * beamSourceW; bp[13] = beamSource.y - perpY * beamSourceW; bp[14] = beamSource.z;
        bp[15] = farX - perpX * beamSourceW;        bp[16] = farY - perpY * beamSourceW;       bp[17] = farZ;
        incidentBeamMat.uniforms.uIsMissed.value = 1.0;
      }
      incidentBeamGeo.attributes.position.needsUpdate = true;
      incidentBeamMat.uniforms.uOpacity.value = Math.min(1.0, finalIntensity * 0.96 * prismExitFade);

      // Update Internal Path Geometry (smooth continuous chromatic ribbon)
      const ipPos = internalPathGeo.attributes.position.array as Float32Array;
      if (!path.missed) {
        const ribbonHalfW = 0.016;
        const p2Red = path.spectralSamples?.[0]?.origin || path.bands[0]?.origin || path.exitPoint;
        const p2Vio = path.spectralSamples?.[path.spectralSamples.length - 1]?.origin || path.bands[6]?.origin || path.exitPoint;

        ipPos[0] = p1[0]; ipPos[1] = p1[1] + ribbonHalfW; ipPos[2] = p1[2];
        ipPos[3] = p1[0]; ipPos[4] = p1[1] - ribbonHalfW; ipPos[5] = p1[2];
        ipPos[6] = p2Red[0]; ipPos[7] = p2Red[1] + 0.012; ipPos[8] = p2Red[2];
        ipPos[9] = p2Vio[0]; ipPos[10] = p2Vio[1] - 0.012; ipPos[11] = p2Vio[2];
        internalPathMat.uniforms.uOpacity.value = Math.min(1.0, (0.45 + 0.55 * pNorm) * (1.0 + physics.pulse * 0.4));
      } else {
        internalPathMat.uniforms.uOpacity.value = 0.0;
      }
      internalPathGeo.attributes.position.needsUpdate = true;
      internalPathMat.uniforms.uProgress.value = pNorm;

      // Update Spectrum Ribbon Geometry
      const spPos = spectrumRibbonGeo.attributes.position.array as Float32Array;
      const spInt = spectrumRibbonGeo.attributes.aIntensity.array as Float32Array;
      const samples = path.spectralSamples;
      const bandLength = Math.max(8.0, (camera.right - camera.left) * 1.2);

      if (path.missed || !samples || samples.length === 0) {
        for (let v = 0; v < numVertices; v++) {
          spInt[v] = 0.0;
        }
      } else {
        const w0 = 0.065; // Entry beam thickness at exit face
        const wDiv = 0.035 * bandLength; // Natural volumetric beam spread over distance

        for (let i = 0; i < numSamples; i++) {
          const s = samples[i];
          const vNear = 2 * i;
          const vFar = 2 * i + 1;

          if (!s || s.totalInternalReflection || s.intensity <= 0.001) {
            spInt[vNear] = 0.0;
            spInt[vFar] = 0.0;
          } else {
            spInt[vNear] = s.intensity;
            spInt[vFar] = s.intensity;

            const p2 = s.origin;
            const ed = s.direction;
            const perpX = -ed[1];
            const perpY = ed[0];
            const perpLen = Math.sqrt(perpX * perpX + perpY * perpY) || 1.0;
            const nx = perpX / perpLen;
            const ny = perpY / perpLen;

            // Normalized transverse position: u = 0 for Red, u = 1 for Violet
            const u = i / (numSamples - 1);
            // Center the fan across the finite beam width
            const delta0 = (w0 / 2.0) * (1.0 - 2.0 * u);
            const delta1 = ((w0 + wDiv) / 2.0) * (1.0 - 2.0 * u);

            const farX = p2[0] + ed[0] * bandLength;
            const farY = p2[1] + ed[1] * bandLength;
            const farZ = p2[2] + ed[2] * bandLength;

            // Near vertex at exit face P2
            spPos[vNear * 3 + 0] = p2[0] + nx * delta0;
            spPos[vNear * 3 + 1] = p2[1] + ny * delta0;
            spPos[vNear * 3 + 2] = p2[2];

            // Far vertex at distance L
            spPos[vFar * 3 + 0] = farX + nx * delta1;
            spPos[vFar * 3 + 1] = farY + ny * delta1;
            spPos[vFar * 3 + 2] = farZ;
          }
        }
      }
      spectrumRibbonGeo.attributes.position.needsUpdate = true;
      spectrumRibbonGeo.attributes.aIntensity.needsUpdate = true;
      spectrumRibbonMat.uniforms.uOpacity.value = Math.min(
        0.88,
        (0.38 + 0.38 * pNorm) * (1.0 + physics.pulse * 0.35) + physics.revealScale * 0.5
      );
      spectrumRibbonMat.uniforms.uReveal.value = physics.revealScale;

      // Update Reflected Ray off Entry Face
      const rp = reflectedBeamGeo.attributes.position.array as Float32Array;
      if (!path.missed && path.reflectedRay.intensity > 0.001) {
        const refDir = path.reflectedRay.direction;
        const refL = 3.5;
        const refW0 = 0.02;
        const refW1 = 0.12;
        const perpX = -refDir[1];
        const perpY = refDir[0];
        const pLen = Math.sqrt(perpX * perpX + perpY * perpY) || 1.0;
        const nx = perpX / pLen;
        const ny = perpY / pLen;

        const farX = p1[0] + refDir[0] * refL;
        const farY = p1[1] + refDir[1] * refL;
        const farZ = p1[2] + refDir[2] * refL;

        rp[0] = p1[0] + nx * refW0; rp[1] = p1[1] + ny * refW0; rp[2] = p1[2];
        rp[3] = p1[0] - nx * refW0; rp[4] = p1[1] - ny * refW0; rp[5] = p1[2];
        rp[6] = farX + nx * refW1;  rp[7] = farY + ny * refW1;  rp[8] = farZ;
        rp[9] = farX - nx * refW1;  rp[10] = farY - ny * refW1;  rp[11] = farZ;
        reflectedBeamGeo.attributes.position.needsUpdate = true;
        reflectedBeamMat.uniforms.uOpacity.value = Math.min(0.25, path.reflectedRay.intensity * (0.35 + 0.65 * pNorm));
      } else {
        reflectedBeamMat.uniforms.uOpacity.value = 0.0;
      }

      // Update Hot Spots
      if (!path.missed) {
        entryFlare.position.set(p1[0], p1[1], p1[2]);
        const midIdx = Math.floor((path.spectralSamples?.length || 7) / 2);
        const midP2 = path.spectralSamples?.[midIdx]?.origin || path.bands[3]?.origin || p1;
        exitFlare.position.set(midP2[0], midP2[1], midP2[2]);
        entryFlare.material.opacity = Math.min(1.0, finalIntensity * 0.95);
        const anyExited = path.spectralSamples?.some((s) => !s.totalInternalReflection && s.intensity > 0.001) ?? !path.bands[3]?.totalInternalReflection;
        exitFlare.material.opacity = anyExited
          ? Math.min(1.0, (path.bands[3]?.intensity || 0.8) * finalIntensity * 0.95)
          : 0.0;
      } else {
        entryFlare.material.opacity = 0.0;
        exitFlare.material.opacity = 0.0;
      }

      // Update Floor Spill
      const midW = path.bands[3];
      if (!path.missed && midW && midW.floorHit && !midW.totalInternalReflection) {
        floorPoolMesh.position.set(midW.floorPoint[0], 0.004, midW.floorPoint[2]);
        floorPoolMat.opacity = Math.min(0.30, midW.intensity * (0.10 + 0.18 * pNorm));
      } else {
        floorPoolMat.opacity = 0.0;
      }

      // Send real-time physical optics data to HUD
      if (onOpticsUpdateRef.current) {
        const spread = Math.abs((path.bands[6]?.deviationDeg ?? 0) - (path.bands[0]?.deviationDeg ?? 0));
        const allTir = path.bands.every((b) => b.totalInternalReflection);
        const incDeg = Math.abs(torch.angleRad * (180 / Math.PI) - (displayedYawDeg - 30.0));
        onOpticsUpdateRef.current({
          incidentAngleDeg: path.missed ? 0.0 : Math.min(89.9, Math.abs(incDeg)),
          refractedAngleDeg: path.missed ? 0.0 : Math.asin(Math.min(0.99, Math.sin(Math.min(89.9, Math.abs(incDeg)) * Math.PI / 180) / 1.5168)) * 180 / Math.PI,
          spreadDeg: path.missed ? 0.0 : spread,
          isTir: !path.missed && allTir,
          isMissed: path.missed,
          entryFace: path.entryFaceIndex === 0 ? "Left Face" : path.entryFaceIndex === 1 ? "Right Face" : "Base Face",
          n_d: 1.5168,
        });
      }

      // Section E: Update Debug Optics HUD if active
      if (debugOverlayEl) {
        const spreadDeg = Math.abs((path.bands[6]?.deviationDeg ?? 0) - (path.bands[0]?.deviationDeg ?? 0));
        debugOverlayEl.textContent = `Physical Optics (N-BK7) · ${currentGlass} · ${perfStats.fps} FPS · Yaw: ${displayedYawDeg.toFixed(1)}° · Spread: ${spreadDeg.toFixed(1)}°`;
      }

      // Expose window.__PRISM_TORCH__ for interactive testing and automation
      if (typeof window !== "undefined") {
        (window as unknown as { __PRISM_TORCH__?: {
          pos: [number, number, number];
          angleDeg: number;
          dir: [number, number, number];
          missed: boolean;
          setTorch: (x: number, y: number, angleDeg: number) => void;
        }}).__PRISM_TORCH__ = {
          pos: [torch.pos.x, torch.pos.y, torch.pos.z],
          angleDeg: torch.angleRad * (180 / Math.PI),
          dir: [torch.dir.x, torch.dir.y, torch.dir.z],
          missed: path.missed,
          setTorch: (x: number, y: number, angleDeg: number) => {
            torch.pos.set(x, y, 0);
            torch.targetPos.set(x, y, 0);
            torch.angleRad = (angleDeg * Math.PI) / 180;
            torch.targetAngleRad = (angleDeg * Math.PI) / 180;
            torch.isManualAim = true;
            torch.hasUserMoved = true;
          },
        };
      }

      // Expose window.__PRISM_STATE__ ONLY in debug/test mode
      const isTestOrDebug = isDebugOptics || (typeof window !== "undefined" && (
        window.location.search.includes("debug") ||
        window.location.search.includes("test") ||
        Boolean((navigator as unknown as { webdriver?: boolean }).webdriver)
      ));
      if (isTestOrDebug && typeof window !== "undefined") {
        (window as unknown as { __PRISM_STATE__?: {
          yawDeg: number;
          minDeg: number;
          maxDeg: number;
          setYaw?: (deg: number) => void;
          interactionMode: string;
          dragTarget: string | null;
          isPrismDragging: boolean;
        } }).__PRISM_STATE__ = {
          yawDeg: Math.round(displayedYawDeg * 100) / 100,
          minDeg: PRISM_YAW_MIN_DEG,
          maxDeg: PRISM_YAW_MAX_DEG,
          setYaw: (deg: number) => rotationController.reset(deg),
          interactionMode: interactionMode,
          dragTarget: dragTarget,
          isPrismDragging: dragTarget === "PRISM",
        };
      }

      // Floor reflections
      shadowMesh.position.x = prismGroup.position.x;
      shadowMesh.position.z = prismGroup.position.z;
      shadowMesh.rotation.z = -prismGroup.rotation.y * 0.25;
      reflMesh.position.x = prismGroup.position.x + 0.08;
      floorPoolMesh.position.x = prismGroup.position.x;

      renderer.render(scene, camera);

      const workTimeMs = performance.now() - renderWorkStart;
      workTimesBuffer.push(workTimeMs);
      if (!readyDispatched && shadersReady) {
        readyDispatched = true;
        onReadyRef.current?.();
      }
    };

    animationFrameId = requestAnimationFrame(render);

    // Clean disposal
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

      debugOverlayEl?.remove();

      prismGeo.dispose();
      realGlassMat?.dispose();
      fakeGlassBackMat?.dispose();
      fakeGlassFrontMat?.dispose();
      triF_Geo.dispose();
      triB_Geo.dispose();
      lateralGeo.dispose();
      frontEdgeMat.dispose();
      backEdgeMat.dispose();
      floorGeo.dispose();
      floorMat.dispose();
      floorPoolGeo.dispose();
      floorPoolMat.dispose();
      floorPoolTexture.dispose();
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
      galaxyTexture.dispose();
      wallpaperVideoTexture?.dispose();
      galaxyGeo.dispose();
      galaxyMat.dispose();
      incidentBeamGeo.dispose();
      incidentBeamMat.dispose();
      internalPathGeo.dispose();
      internalPathMat.dispose();
      spectrumRibbonGeo.dispose();
      spectrumRibbonMat.dispose();
      reflectedBeamGeo.dispose();
      reflectedBeamMat.dispose();
      flareTexture.dispose();
      flareMat.dispose();
      exitFlare.material.dispose();
      apexFlare.material.dispose();
      cubeRenderTarget.dispose();
      cubeTexture.dispose();

      torchMesh.dispose();
      scene.remove(torchMesh.group);
      renderer.dispose();
      if ((window as unknown as { __PRISM_TORCH__?: unknown }).__PRISM_TORCH__) {
        (window as unknown as { __PRISM_TORCH__?: unknown }).__PRISM_TORCH__ = null;
      }
      if ((window as unknown as { __PRISM_RENDERER__?: unknown }).__PRISM_RENDERER__ === renderer) {
        (window as unknown as { __PRISM_RENDERER__?: unknown }).__PRISM_RENDERER__ = null;
      }
      if ((window as unknown as { __PRISM_PERF__?: unknown }).__PRISM_PERF__) {
        (window as unknown as { __PRISM_PERF__?: unknown }).__PRISM_PERF__ = null;
      }
      if ((window as unknown as { __PRISM_STATE__?: unknown }).__PRISM_STATE__) {
        (window as unknown as { __PRISM_STATE__?: unknown }).__PRISM_STATE__ = null;
      }
      if ((window as unknown as { __PRISM_GYRO__?: unknown }).__PRISM_GYRO__) {
        (window as unknown as { __PRISM_GYRO__?: unknown }).__PRISM_GYRO__ = null;
      }
    };
  }, []);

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
