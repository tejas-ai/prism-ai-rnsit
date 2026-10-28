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
  const [progress, setProgress] = useState(0);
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

  // Section A.7: Direct DOM element refs to eliminate 60 Hz React re-render churn
  const meterLineRef = useRef<HTMLDivElement>(null);
  const meterFillRef = useRef<HTMLDivElement>(null);
  const meterPctRef = useRef<HTMLSpanElement>(null);
  const meterStatusRef = useRef<HTMLSpanElement>(null);

  const readinessRef = useRef({
    domReady: false,
    fontsReady: false,
    windowLoaded: false,
  });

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

  const getStatusLabel = (p: number) =>
    p < 25
      ? "Initializing spectrum…"
      : p < 55
        ? "Calibrating optics…"
        : p < 85
          ? "Loading possibilities…"
          : p < 100
            ? "Preparing PRISM AI…"
            : "Optics calibrated · System ready";

  // Real browser readiness progress tracking with natural pacing floor
  useEffect(() => {
    if (!open || closing) return;

    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)"
    ).matches;
    const isTest = Boolean(
      typeof navigator !== "undefined" &&
        (navigator as unknown as { webdriver?: boolean }).webdriver
    );

    // Fast-path for automated test runners and reduced-motion visitors
    if (reduceMotion || isTest) {
      setProgress(100);
      return;
    }

    const r = readinessRef.current;
    r.domReady =
      document.readyState === "interactive" ||
      document.readyState === "complete";
    r.windowLoaded = document.readyState === "complete";

    if (document.fonts) {
      document.fonts.ready.then(() => {
        r.fontsReady = true;
      });
    } else {
      r.fontsReady = true;
    }

    if (!r.windowLoaded) {
      const handleLoad = () => {
        r.windowLoaded = true;
      };
      window.addEventListener("load", handleLoad, { once: true });
    }

    let frameId = 0;
    const startTime = performance.now();
    let currentVal = 12;
    let lastReactUpdate = 0;
    const minDurationMs = 1800; // minimum display time ~1.8 seconds

    const tick = (now: number) => {
      if (dismissingRef.current) return;
      const elapsed = now - startTime;

      // Real milestones: base(20%) + DOM(35%) + Fonts(25%) + Window/Timeout(20%)
      let milestoneTarget = 20;
      if (r.domReady) milestoneTarget += 35;
      if (r.fontsReady) milestoneTarget += 25;
      if (r.windowLoaded || elapsed > 1400) milestoneTarget += 20;

      // Enforce minimum display time of 1.8s so calibration is physical and pacing is smooth
      const timeRatio = Math.min(1.0, elapsed / minDurationMs);
      const easedTime = 1 - Math.pow(1 - timeRatio, 1.8);
      const pacedCap = easedTime * 100;
      let target = Math.min(milestoneTarget, Math.max(12, pacedCap));

      // Only allow 100% when min display time has elapsed AND browser milestones are met
      if (timeRatio >= 1.0 && milestoneTarget >= 100) {
        target = 100;
      }

      currentVal += (target - currentVal) * 0.16;
      if (timeRatio >= 1.0 || currentVal >= 99.0) {
        currentVal = 100;
      }

      const displayVal = Math.min(100, currentVal);
      const rounded = Math.round(displayVal);

      // Section A.7: Direct DOM mutation at 60Hz eliminates React virtual DOM reconciliation
      if (meterFillRef.current) {
        meterFillRef.current.style.width = `${rounded}%`;
      }
      if (meterPctRef.current) {
        meterPctRef.current.textContent = `${rounded}%`;
      }
      if (meterStatusRef.current) {
        meterStatusRef.current.textContent = getStatusLabel(displayVal);
      }
      if (meterLineRef.current) {
        meterLineRef.current.setAttribute("aria-valuenow", String(rounded));
      }

      // Throttle React state update to ~10-12 Hz (and guaranteed on 100% completion)
      if (displayVal >= 100 || now - lastReactUpdate >= 90) {
        lastReactUpdate = now;
        setProgress(displayVal);
      }

      if (displayVal < 100) {
        frameId = requestAnimationFrame(tick);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [open, closing]);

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

  const isComplete = progress >= 99.5;
  const reducedMotion =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const statusLabel = getStatusLabel(progress);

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

      {/* Top Header: Centered Wordmark, Optics HUD Toggle & Skip Button */}
      <header className="prism-intro__topline">
        <div className="prism-intro__top-left">
          <button
            type="button"
            className={`prism-intro__hud-btn ${showOpticsHud ? "prism-intro__hud-btn--active" : ""}`}
            onClick={() => setShowOpticsHud((prev) => !prev)}
            aria-label="Toggle optical physics data overlay"
            aria-expanded={showOpticsHud}
          >
            <span className="prism-intro__hud-icon">ℹ</span>
            <span>Optics HUD</span>
          </button>
        </div>
        <div className="prism-intro__brand">
          <span className="prism-intro__brand-mark" aria-hidden="true">
            ▲
          </span>
          <span className="prism-intro__brand-text">
            <span>PRISM</span> <span className="prism-intro__brand-ai">AI</span>
            <span className="prism-intro__brand-sep">|</span>
            <span className="prism-intro__brand-club">
              <span className="prism-intro__club-full">RNSIT AI CLUB</span>
              <span className="prism-intro__club-mobile">RNSIT AI</span>
            </span>
          </span>
        </div>
        <button
          type="button"
          className="prism-intro__skip"
          onClick={dismiss}
          onPointerUp={dismissOnTouch}
          aria-label="Skip intro"
        >
          <span>Skip intro</span>
          <span className="prism-intro__arrow" aria-hidden="true">
            ↗
          </span>
        </button>
      </header>
      {/* Keep header controls first in keyboard order; the media layer is absolute. */}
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
        {/* Real Progress 0–100% Indicator */}
        <div
          className={`prism-intro__meter ${
            isComplete ? "prism-intro__meter--hidden" : ""
          }`}
          aria-live="polite"
        >
          <div
            ref={meterLineRef}
            className="prism-intro__meter-line"
            role="progressbar"
            aria-valuenow={Math.round(progress)}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              ref={meterFillRef}
              className="prism-intro__meter-fill"
              style={{ width: `${Math.min(100, Math.round(progress))}%` }}
            >
              <div className="prism-intro__meter-head" />
            </div>
          </div>

          <div className="prism-intro__meter-info">
            <span ref={meterStatusRef} className="prism-intro__meter-status">
              {statusLabel}
            </span>
            <span ref={meterPctRef} className="prism-intro__meter-pct">
              {Math.round(progress)}%
            </span>
          </div>
        </div>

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
            tabIndex={isComplete ? 0 : -1}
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
