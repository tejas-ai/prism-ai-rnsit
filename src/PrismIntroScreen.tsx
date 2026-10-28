import {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { PointerEvent as ReactPointerEvent } from "react";
import PrismVideoWallpaper from "./PrismVideoWallpaper";
import PrismThreeScene from "./PrismThreeScene";
import { GyroscopeController } from "./sensor/gyroscopeMotion.ts";

// Test bypass key for automated non-intro test suites.
const TEST_BYPASS_KEY = "prism:intro:automated-test-bypass:v2";

export interface PrismIntroScreenProps {
  onComplete?: () => void;
}

function isAutomatedTestBypass(): boolean {
  try {
    return window.localStorage.getItem(TEST_BYPASS_KEY) === "1";
  } catch {
    return false;
  }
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
  const [progress] = useState(100);
  const [hasWebGL, setHasWebGL] = useState(true);
  const [sceneReady, setSceneReady] = useState(true);
  const [mountScene] = useState(true);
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

  // Gyroscope Motion Controller instance
  const gyroControllerRef = useRef<GyroscopeController | null>(null);
  if (!gyroControllerRef.current && typeof window !== "undefined") {
    gyroControllerRef.current = new GyroscopeController();
  }
  if (typeof window !== "undefined" && gyroControllerRef.current) {
    (window as unknown as { __PRISM_GYRO_CONTROLLER__?: GyroscopeController }).__PRISM_GYRO_CONTROLLER__ =
      gyroControllerRef.current;
  }

  // Device & Smartphone Sensor State
  const [isMobileDevice] = useState(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(max-width: 820px)").matches ||
      "ontouchstart" in window ||
      (navigator.maxTouchPoints != null && navigator.maxTouchPoints > 0)
    );
  });

  const [activeInputMode, setActiveInputMode] = useState<"tilt" | "touch">(() => {
    if (typeof window === "undefined") return "touch";
    const params = new URLSearchParams(window.location.search);
    return params.get("tilt") === "1" ? "tilt" : "touch";
  });

  const [showOnboarding, setShowOnboarding] = useState(() => {
    if (typeof window === "undefined") return false;
    const params = new URLSearchParams(window.location.search);
    if (params.get("tilt") === "1" || params.get("test") === "1") return false;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isMobile =
      window.matchMedia("(max-width: 820px)").matches || "ontouchstart" in window;
    return isMobile && !reduced && GyroscopeController.isSupported();
  });

  const [motionHintVisible, setMotionHintVisible] = useState(false);
  const [toastNotice, setToastNotice] = useState<string | null>(null);

  const handleContextLost = useCallback(() => {
    setHasWebGL(false);
    setSceneReady(false);
  }, []);

  const handleReady = useCallback(() => {
    setSceneReady(true);
  }, []);

  const dialogRef = useRef<HTMLElement>(null);
  const enterButtonRef = useRef<HTMLButtonElement>(null);
  const closeTimerRef = useRef<number | undefined>(undefined);
  const dismissingRef = useRef(false);

  // Monitor motion to automatically fade out tutorial hint once movement is detected
  useEffect(() => {
    if (activeInputMode !== "tilt" || !motionHintVisible) return;
    let animId: number;
    const checkMotion = () => {
      if (gyroControllerRef.current?.getState().hasMovedSignificantly) {
        setMotionHintVisible(false);
      } else {
        animId = requestAnimationFrame(checkMotion);
      }
    };
    animId = requestAnimationFrame(checkMotion);
    return () => cancelAnimationFrame(animId);
  }, [activeInputMode, motionHintVisible]);

  // Handle tab visibility changes: pause sensors when hidden, resume when visible
  useEffect(() => {
    const handleVisibility = () => {
      if (document.hidden) {
        gyroControllerRef.current?.stop();
      } else if (activeInputMode === "tilt") {
        gyroControllerRef.current?.start();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [activeInputMode]);

  // Auto-dismiss toast notice after 3.2 seconds
  useEffect(() => {
    if (!toastNotice) return;
    const t = window.setTimeout(() => setToastNotice(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastNotice]);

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

    if (params.get("tilt") === "1" && gyroControllerRef.current) {
      gyroControllerRef.current.start();
      gyroControllerRef.current.calibrate();
      setActiveInputMode("tilt");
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
      gyroControllerRef.current?.stop();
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

    gyroControllerRef.current?.stop();

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isTest = Boolean(
      typeof navigator !== "undefined" &&
        (navigator as unknown as { webdriver?: boolean }).webdriver
    );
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

  const dismissOnTouch = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (event.pointerType !== "touch") return;
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    if (hit && event.currentTarget.contains(hit)) dismiss();
  };

  // Smartphone Onboarding & Mode Switch Handlers
  const handleTryTiltMode = async () => {
    if (!gyroControllerRef.current) return;
    try {
      const permission = await gyroControllerRef.current.requestPermission();
      if (permission === "granted") {
        const started = gyroControllerRef.current.start(() => {
          setToastNotice("Motion sensors unavailable on this device — using Touch Mode");
          setActiveInputMode("touch");
          setMotionHintVisible(false);
        });
        if (started) {
          gyroControllerRef.current.calibrate();
          setActiveInputMode("tilt");
          setShowOnboarding(false);
          setMotionHintVisible(true);
          return;
        }
      }
      setToastNotice("Motion sensor unavailable — using Touch Mode");
      setActiveInputMode("touch");
      setShowOnboarding(false);
      setMotionHintVisible(false);
    } catch {
      setActiveInputMode("touch");
      setShowOnboarding(false);
      setMotionHintVisible(false);
    }
  };

  const handleUseTouch = () => {
    gyroControllerRef.current?.stop();
    setActiveInputMode("touch");
    setShowOnboarding(false);
    setMotionHintVisible(false);
  };

  const handleSwitchMode = (mode: "tilt" | "touch") => {
    if (mode === "tilt") {
      handleTryTiltMode();
    } else {
      handleUseTouch();
    }
  };

  const handleRecenter = () => {
    gyroControllerRef.current?.calibrate();
  };

  // Expose test controls on window for automation suites
  useEffect(() => {
    if (typeof window !== "undefined") {
      (window as unknown as {
        __PRISM_SET_INPUT_MODE__?: (m: "tilt" | "touch") => void;
        __PRISM_INPUT_MODE__?: "tilt" | "touch";
      }).__PRISM_SET_INPUT_MODE__ = handleSwitchMode;
      (window as unknown as {
        __PRISM_INPUT_MODE__?: "tilt" | "touch";
      }).__PRISM_INPUT_MODE__ = activeInputMode;
    }
    return () => {
      if (typeof window !== "undefined") {
        delete (window as unknown as { __PRISM_SET_INPUT_MODE__?: unknown }).__PRISM_SET_INPUT_MODE__;
        delete (window as unknown as { __PRISM_INPUT_MODE__?: unknown }).__PRISM_INPUT_MODE__;
      }
    };
  }, [activeInputMode]);

  // Accessibility, scroll lock, keyboard focus & trap
  useEffect(() => {
    if (!open) return;
    const app = document.getElementById("root");
    const previouslyInert = app?.inert ?? false;
    const previousOverflow = document.body.style.overflow;
    if (app) app.inert = true;
    document.body.style.overflow = "hidden";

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
      <div className="prism-intro__halo-bg" aria-hidden="true" />
      <div className="prism-intro__grain" aria-hidden="true" />

      {/* 3D Three.js WebGL Scene with fallback */}
      {hasWebGL && mountScene ? (
        <div
          className={`prism-intro__canvas-wrap ${
            sceneReady ? "prism-intro__canvas-wrap--ready" : ""
          }`}
        >
          <PrismThreeScene
            progress={progress}
            isRevealing={isRevealing}
            reducedMotion={reducedMotion}
            showOpticsHud={showOpticsHud}
            onOpticsUpdate={setOpticsData}
            onContextLost={handleContextLost}
            onReady={handleReady}
            gyroController={gyroControllerRef.current}
            isTiltMode={activeInputMode === "tilt"}
          />
        </div>
      ) : hasWebGL ? (
        <div className="prism-intro__canvas-wrap" />
      ) : null}

      {/* Atmospheric Vignette & Flash */}
      <div className="prism-intro__vignette" aria-hidden="true" />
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
        </aside>
      )}

      {/* Brand Topline */}
      <header className="prism-intro__topline">
        <div className="prism-intro__brand">
          <img
            className="prism-intro__logo"
            src="/brand/prism-wordmark.webp"
            alt="PRISM AI"
            width="180"
            height="54"
          />
          <span className="prism-intro__institutions">
            <img
              src="/brand/rnsit.webp"
              alt="RNS Institute of Technology"
              width="40"
              height="42"
            />
            <img
              src="/brand/rnsit-25.webp"
              alt="RNSIT 25 years"
              width="40"
              height="42"
            />
          </span>
        </div>
      </header>

      {/* Decorative Video Wallpaper */}
      <PrismVideoWallpaper enabled={sceneReady || !hasWebGL} />

      {/* Gentle Motion Tutorial Hint when Tilt Mode is active */}
      {activeInputMode === "tilt" && motionHintVisible && (
        <div className="prism-intro__motion-pill" role="status" aria-live="polite">
          <span className="prism-intro__motion-pill-icon" aria-hidden="true">↔</span>
          <span>Tilt phone gently to explore the prism</span>
        </div>
      )}

      {/* Status Toast Notice */}
      {toastNotice && (
        <div className="prism-intro__toast" role="status">
          <span>{toastNotice}</span>
        </div>
      )}

      {/* Smartphone Onboarding Invitation Card */}
      {isMobileDevice && showOnboarding && (
        <div
          className="prism-intro__onboarding"
          role="region"
          aria-label="Smartphone Motion Invitation"
        >
          <div className="prism-intro__onboarding-glow" aria-hidden="true" />
          <div className="prism-intro__onboarding-badge" aria-hidden="true">
            <span className="prism-intro__onboarding-sparkle">✦</span>
            <span>MOBILE OPTICAL SENSORS</span>
          </div>
          <h2 className="prism-intro__onboarding-title">
            Tilt your phone. Bend the light.
          </h2>
          <p className="prism-intro__onboarding-desc">
            Move your phone gently to explore the prism.
          </p>
          <div className="prism-intro__onboarding-actions">
            <button
              type="button"
              className="prism-intro__btn-tilt-primary"
              onClick={handleTryTiltMode}
              aria-label="Try Tilt Mode"
            >
              <span>Try Tilt Mode</span>
              <span className="prism-intro__btn-arrow" aria-hidden="true">→</span>
            </button>
            <button
              type="button"
              className="prism-intro__btn-touch-secondary"
              onClick={handleUseTouch}
              aria-label="Use Touch Instead"
            >
              Use Touch Instead
            </button>
          </div>
        </div>
      )}

      {/* Bottom Dashboard: Controls Bar + CTA */}
      <footer className="prism-intro__footer">
        {/* Mobile Interaction Mode Bar (Visible once onboarded or in touch mode) */}
        {isMobileDevice && !showOnboarding && (
          <div
            className="prism-intro__controls-bar"
            role="toolbar"
            aria-label="Intro interaction mode"
          >
            <div className="prism-intro__mode-toggle">
              <button
                type="button"
                className={`prism-intro__mode-btn ${
                  activeInputMode === "tilt" ? "prism-intro__mode-btn--active" : ""
                }`}
                onClick={() => handleSwitchMode("tilt")}
                aria-pressed={activeInputMode === "tilt"}
                aria-label="Tilt Mode"
              >
                <span className="prism-intro__mode-icon" aria-hidden="true">📱</span>
                <span>Tilt Mode</span>
              </button>
              <button
                type="button"
                className={`prism-intro__mode-btn ${
                  activeInputMode === "touch" ? "prism-intro__mode-btn--active" : ""
                }`}
                onClick={() => handleSwitchMode("touch")}
                aria-pressed={activeInputMode === "touch"}
                aria-label="Touch Mode"
              >
                <span className="prism-intro__mode-icon" aria-hidden="true">👆</span>
                <span>Touch Mode</span>
              </button>
            </div>

            {activeInputMode === "tilt" && (
              <button
                type="button"
                className="prism-intro__recenter-btn"
                onClick={handleRecenter}
                title="Reset neutral holding angle"
                aria-label="Recenter holding angle"
              >
                <span className="prism-intro__recenter-icon" aria-hidden="true">↺</span>
                <span>Recenter</span>
              </button>
            )}
          </div>
        )}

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
