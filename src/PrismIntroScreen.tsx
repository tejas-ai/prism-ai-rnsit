import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode, PointerEvent as ReactPointerEvent } from "react";
import PrismVideoWallpaper from './PrismVideoWallpaper';

// Test bypass key for automated non-intro test suites.
const TEST_BYPASS_KEY = "prism:intro:automated-test-bypass:v2";

export interface PrismIntroScreenProps {
  onComplete?: () => void;
}

// Dynamic chunk-split Three.js WebGL scene
const PrismThreeScene = lazy(() => import("./PrismThreeScene"));

function isAutomatedTestBypass(): boolean {
  try {
    return window.localStorage.getItem(TEST_BYPASS_KEY) === "1";
  } catch {
    return false;
  }
}

// Section B: Studio Glass Look SVG Poster Fallback
function PrismFallbackSVG() {
  return <picture style={{display:'block',width:'100%',height:'100%'}}>
    <source media="(max-width: 650px)" srcSet="/art/intro/mobile.webp" />
    <img src="/art/intro/desktop.webp" alt="" fetchPriority="high" {...{elementtiming:'prism-poster'}} style={{width:'100%',height:'100%',display:'block'}} />
  </picture>;
}

export default function PrismIntroScreen({ onComplete }: PrismIntroScreenProps) {
  const [open, setOpen] = useState(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    const mode = params.get("prismIntro");
    if (mode === "0" || (mode !== "1" && isAutomatedTestBypass())) {
      return false;
    }
    return true;
  });
  const [closing, setClosing] = useState(false);
  const [isRevealing, setIsRevealing] = useState(false);
  const [progress, setProgress] = useState(100);
  const [isInteracting, setIsInteracting] = useState(false);
  const [hasWebGL, setHasWebGL] = useState(true);
  const [sceneReady, setSceneReady] = useState(false);
  const [mountScene, setMountScene] = useState(false);
  const [showOpticsHud, setShowOpticsHud] = useState(false);
  const [opticsData, setOpticsData] = useState<{
    incidentAngleDeg: number;
    refractedAngleDeg: number;
    spreadDeg: number;
    isTir: boolean;
    isMissed: boolean;
    entryFace: string;
    n_d: number;
  } | null>(null);

  const handleContextLost = useCallback(() => {
    setHasWebGL(false);
    setSceneReady(false);
  }, []);

  const handleFirstInteraction = useCallback(() => {
    setIsInteracting(true);
  }, []);

  const handleReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const dialogRef = useRef<HTMLElement>(null);
  const enterButtonRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<number | undefined>(undefined);
  const dismissingRef = useRef(false);

  // Section A.8: Initialize WebGL strictly after first paint so poster renders instantly
  useEffect(() => {
    if (!open || closing) return;
    const timer = window.setTimeout(() => {
      setMountScene(true);
    }, 24);
    return () => window.clearTimeout(timer);
  }, [open, closing]);

  // Verify URL flags on mount
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mode = params.get("prismIntro");
    if (mode === "0" || (mode !== "1" && isAutomatedTestBypass())) {
      onComplete?.();
      return;
    }
    setOpen(true);
    if (typeof document !== "undefined") {
      document.documentElement.dataset.prismIntroActive = "true";
    }
  }, [onComplete]);

  // Clean unmount timer & dataset flag cleanup
  useEffect(() => {
    return () => {
      if (closeTimerRef.current !== undefined) {
        window.clearTimeout(closeTimerRef.current);
      }
      if (typeof document !== "undefined") {
        delete document.documentElement.dataset.prismIntroActive;
        window.dispatchEvent(new CustomEvent("prism-intro-dismissed"));
      }
    };
  }, []);

  const dismiss = useCallback(() => {
    if (dismissingRef.current) return;
    dismissingRef.current = true;
    setIsRevealing(true);
    setClosing(true);

    if (typeof document !== "undefined") {
      delete document.documentElement.dataset.prismIntroActive;
      window.dispatchEvent(new CustomEvent("prism-intro-dismissed"));
    }

    const reduced = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isTest = Boolean(
      typeof navigator !== "undefined" &&
        (navigator as unknown as { webdriver?: boolean }).webdriver
    );
    // 900ms reveal wipe in normal flow; 100ms for test runners; 0ms for reduced motion
    const delay = reduced ? 0 : isTest ? 100 : 900;

    closeTimerRef.current = window.setTimeout(() => {
      setOpen(false);
      onComplete?.();
      window.setTimeout(
        () => document.getElementById("main-content")?.focus(),
        0
      );
      const current = new URL(window.location.href);
      if (current.searchParams.get("prismIntro") === "1") {
        current.searchParams.delete("prismIntro");
        window.history.replaceState(
          window.history.state,
          "",
          current.pathname + current.search + current.hash
        );
      }
    }, delay);
  }, [onComplete]);

  // Mobile browsers can suppress the compatibility click immediately after
  // a canvas drag. Accept a completed touch inside the button as well; the
  // dismiss guard prevents a following click from starting a second exit.
  const dismissOnTouch = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "touch") return;
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    if (hit && event.currentTarget.contains(hit)) dismiss();
  };

  // Accessibility, scroll lock, keyboard focus & trap
  useEffect(() => {
    if (!open) return;
    const app = document.getElementById("root");
    const previouslyInert = app?.inert ?? false;
    const previousOverflow = document.body.style.overflow;
    if (app) app.inert = true;
    document.body.style.overflow = "hidden";

    // Focus enter button as soon as ready
    if (progress >= 100) {
      enterButtonRef.current?.focus();
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        dismiss();
      }
      if (e.key === "o" || e.key === "O") {
        setShowOpticsHud((prev) => !prev);
      }
      if (e.key !== "Tab" || !dialogRef.current) return;
      const buttons = Array.from(
        dialogRef.current.querySelectorAll<HTMLButtonElement>(
          "button:not([disabled])"
        )
      );
      const first = buttons[0];
      const last = buttons[buttons.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last?.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      if (app) app.inert = previouslyInert;
      document.body.style.overflow = previousOverflow;
    };
  }, [open, progress, dismiss]);

  if (!open) return null;

  const isComplete = true;
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <section
      ref={dialogRef}
      className={`prism-intro${closing ? " prism-intro--closing" : ""}${
        isRevealing ? " prism-intro--revealing" : ""
      }`}
      role="dialog"
      aria-modal="true"
      aria-label="Enter PRISM AI"
      data-testid="prism-entrance"
    >
      {/* Intro-only cinematic backdrop overlays */}
      <div className="prism-intro__wallpaper-overlay" aria-hidden="true" />

      {/* Section A.5: CSS Radial Halo behind transparent WebGL canvas */}
      <div className="prism-intro__halo-bg" aria-hidden="true" />

      {/* Section A.2: Static Tiled Noise Overlay (replaces post-processing grain pass) */}
      <div className="prism-intro__grain" aria-hidden="true" />

      {/* Section A.8: Instant CSS/SVG Poster with smooth cross-fade to live canvas */}
      <div
        className={`prism-intro__poster ${
          sceneReady && hasWebGL ? "prism-intro__poster--hidden" : ""
        }`}
        aria-hidden="true"
      >
        <PrismFallbackSVG />
      </div>

      {/* 3D Three.js WebGL Scene with fallback */}
      {hasWebGL && mountScene ? (
        <div
          className={`prism-intro__canvas-wrap ${
            sceneReady ? "prism-intro__canvas-wrap--ready" : ""
          }`}
        >
          <Suspense fallback={null}>
            <PrismThreeScene
              progress={progress}
              isRevealing={isRevealing}
              reducedMotion={reducedMotion}
              showOpticsHud={showOpticsHud}
              onOpticsUpdate={setOpticsData}
              onFirstInteraction={handleFirstInteraction}
              onContextLost={handleContextLost}
              onReady={handleReady}
            />
          </Suspense>
        </div>
      ) : hasWebGL ? (
        <div className="prism-intro__canvas-wrap" />
      ) : null}

      {/* Atmospheric Vignette */}
      <div className="prism-intro__vignette" aria-hidden="true" />

      {/* Optical Flash Overlay */}
      <div className="prism-intro__flash" aria-hidden="true" />

      {/* Optional Optical Information Overlay (HUD) */}
      {showOpticsHud && opticsData && (
        <aside className="prism-intro__optics-hud" aria-label="Live Optical Measurements">
          <div className="prism-intro__hud-header">
            <span className="prism-intro__hud-title">SCHOTT N-BK7 DISPERSION</span>
            <span
              className={`prism-intro__hud-badge ${
                opticsData.isMissed
                  ? "prism-intro__hud-badge--miss"
                  : opticsData.isTir
                  ? "prism-intro__hud-badge--tir"
                  : ""
              }`}
            >
              {opticsData.isMissed
                ? "AIR TRAVERSAL"
                : opticsData.isTir
                ? "TIR EXTINGUISHED"
                : "DISPERSING"}
            </span>
          </div>
          <div className="prism-intro__hud-grid">
            <div className="prism-intro__hud-row">
              <span>Incident Angle (θ₁)</span>
              <strong>{opticsData.incidentAngleDeg.toFixed(1)}°</strong>
            </div>
            <div className="prism-intro__hud-row">
              <span>Refracted Angle (θ₂)</span>
              <strong>{opticsData.refractedAngleDeg.toFixed(1)}°</strong>
            </div>
            <div className="prism-intro__hud-row">
              <span>Helium d-line Index</span>
              <strong>{opticsData.n_d.toFixed(4)}</strong>
            </div>
            <div className="prism-intro__hud-row">
              <span>Spectral Spread (Δθ)</span>
              <strong>{opticsData.spreadDeg.toFixed(2)}°</strong>
            </div>
            <div className="prism-intro__hud-row">
              <span>Internal Exit</span>
              <strong>
                {opticsData.isTir
                  ? "Total Internal Reflection"
                  : opticsData.isMissed
                  ? "Missed Prism"
                  : "Refracted Out"}
              </strong>
            </div>
          </div>
          <div className="prism-intro__hud-credit">
            <span>3D Torch: </span>
            <a
              href="https://sketchfab.com/3d-models/small-plastic-torch-ef0f2ea9ba7c49a6a479ee8e35f9765e"
              target="_blank"
              rel="noopener noreferrer"
              tabIndex={showOpticsHud ? 0 : -1}
            >
              Small Plastic Torch
            </a>
            <span> by Console Art Cybernetic (CC BY 4.0)</span>
          </div>
        </aside>
      )}

      {/* Original club and institution marks; Enter and Escape dismiss. */}
      <header className="prism-intro__topline">
        <div className="prism-intro__brand">
          <img className="prism-intro__logo" src="/brand/prism-wordmark.webp" alt="PRISM AI" width="180" height="54" />
          <span className="prism-intro__institutions">
            <img src="/brand/rnsit.webp" alt="RNS Institute of Technology" width="40" height="42" />
            <img src="/brand/rnsit-25.webp" alt="RNSIT 25 years" width="40" height="42" />
          </span>
        </div>
      </header>
      {/* The media layer is decorative and never intercepts pointer input. */}
      <PrismVideoWallpaper enabled={sceneReady || !hasWebGL} />

      {/* Tactile Guided Interaction Hint */}
      <div
        className={`prism-intro__hint ${
          isInteracting ? "prism-intro__hint--fade" : ""
        }`}
        aria-hidden="true"
      >
        <span className="prism-intro__hint-dot" />
        <span className="prism-intro__hint-title">CONTROL THE LIGHT</span>
        <span className="prism-intro__hint-sep">·</span>
        <span className="prism-intro__hint-desc">
          Move your torch. Aim at the prism. Discover the spectrum.
        </span>
        <span className="prism-intro__hint-touch">Drag to aim the light</span>
      </div>

      {/* Bottom Dashboard: Progress line + CTA */}
      <footer className="prism-intro__footer">

          {/* 100% Complete Action CTA */}
        <div
          className={`prism-intro__cta ${
            isComplete ? "prism-intro__cta--ready" : ""
          }`}
        >
          <button
            ref={enterButtonRef}
            type="button"
            className="prism-intro__enter"
            onClick={dismiss}
            onPointerUp={dismissOnTouch}
            aria-label="Enter the PRISM AI"
            tabIndex={0}
          >
            <span className="prism-intro__enter-glow" />
            <span className="prism-intro__enter-text">Enter PRISM AI</span>
            <span className="prism-intro__enter-arrow" aria-hidden="true">
              ↗
            </span>
          </button>
          <p className="prism-intro__tagline">ONE BEAM. EVERY WAVELENGTH.</p>
        </div>
      </footer>
    </section>
  );
}
