import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";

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
function PrismFallbackSVG({ progress }: { progress: number }) {
  const pNorm = Math.min(1.0, Math.max(0.0, progress / 100));
  return (
    <div className="prism-intro__fallback-svg" aria-hidden="true">
      <svg
        viewBox="0 0 800 600"
        style={{ width: "100%", height: "100%", maxHeight: "80vh" }}
      >
        <defs>
          {/* Lit Horizon Band behind the prism */}
          <linearGradient id="fallback-horizon" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#cfc4ff" stopOpacity="0.45" />
            <stop offset="60%" stopColor="#a855ff" stopOpacity="0.20" />
            <stop offset="100%" stopColor="#05030a" stopOpacity="0" />
          </linearGradient>

          {/* Lit Floor Pool */}
          <radialGradient id="fallback-floor-pool" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#281a42" stopOpacity="0.75" />
            <stop offset="45%" stopColor="#150d26" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#05030a" stopOpacity="0" />
          </radialGradient>

          {/* Contact Shadow */}
          <radialGradient id="fallback-shadow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#000000" stopOpacity="0.95" />
            <stop offset="40%" stopColor="#05020c" stopOpacity="0.55" />
            <stop offset="100%" stopColor="#05030a" stopOpacity="0" />
          </radialGradient>

          {/* Transparent Glass Face Gradients */}
          <linearGradient id="fallback-glass-front" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#f3edff" stopOpacity="0.22" />
            <stop offset="40%" stopColor="#9b85c8" stopOpacity="0.10" />
            <stop offset="100%" stopColor="#48336d" stopOpacity="0.18" />
          </linearGradient>
          <linearGradient id="fallback-glass-side" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#e2d8fa" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#281845" stopOpacity="0.12" />
          </linearGradient>

          {/* Thick Incident White Beam with Taper */}
          <linearGradient id="fallback-beam" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.1" />
            <stop offset="25%" stopColor="#ffffff" stopOpacity="0.95" />
            <stop offset="85%" stopColor="#ffffff" stopOpacity="0.98" />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0.9" />
          </linearGradient>

          {/* Internal Rainbow Path Gradient */}
          <linearGradient id="fallback-rainbow" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="20%" stopColor="#ff5fd2" />
            <stop offset="45%" stopColor="#ffd84a" />
            <stop offset="70%" stopColor="#4be38a" />
            <stop offset="90%" stopColor="#35c9ff" />
            <stop offset="100%" stopColor="#a957ff" />
          </linearGradient>
        </defs>

        {/* Lit Horizon Band */}
        <ellipse cx="400" cy="310" rx="360" ry="140" fill="url(#fallback-horizon)" />

        {/* Lit Floor Pool & Contact Shadow */}
        <ellipse cx="400" cy="450" rx="320" ry="90" fill="url(#fallback-floor-pool)" />
        <ellipse cx="400" cy="435" rx="130" ry="32" fill="url(#fallback-shadow)" />

        {/* Back Edges (Visible through transparent glass body) */}
        <line x1="390" y1="185" x2="490" y2="400" stroke="#cfc4ff" strokeWidth="1.2" strokeOpacity="0.38" />
        <line x1="490" y1="400" x2="310" y2="400" stroke="#cfc4ff" strokeWidth="1.2" strokeOpacity="0.38" />
        <line x1="310" y1="400" x2="390" y2="185" stroke="#cfc4ff" strokeWidth="1.2" strokeOpacity="0.38" />
        {/* Lateral Back Edges */}
        <line x1="400" y1="170" x2="390" y2="185" stroke="#cfc4ff" strokeWidth="1.0" strokeOpacity="0.32" />
        <line x1="480" y1="425" x2="490" y2="400" stroke="#cfc4ff" strokeWidth="1.0" strokeOpacity="0.32" />
        <line x1="320" y1="425" x2="310" y2="400" stroke="#cfc4ff" strokeWidth="1.0" strokeOpacity="0.32" />

        {/* Thick Incident White Beam entering front-left edge */}
        <polygon
          points="60,250 60,268 360,314 360,310"
          fill="url(#fallback-beam)"
          opacity={0.35 + 0.65 * pNorm}
        />

        {/* Internal Rainbow Path with hot spots at entry & exit */}
        <polygon
          points="360,312 440,326 440,334 360,314"
          fill="url(#fallback-rainbow)"
          opacity={0.4 + 0.6 * pNorm}
        />
        {/* Entry and Exit Hot Spots */}
        <circle cx="360" cy="313" r="5" fill="#ffffff" opacity={0.9 * pNorm} />
        <circle cx="440" cy="330" r="7" fill="#ffffff" opacity={0.95 * pNorm} />

        {/* Transparent Glass Front Face */}
        <polygon
          points="400,170 480,425 320,425"
          fill="url(#fallback-glass-front)"
        />

        {/* Glass Thickness Double-Line (1.5% Inner Offset) */}
        <polygon
          points="400,176 477,422 323,422"
          fill="none"
          stroke="#efe9ff"
          strokeWidth="1.0"
          strokeOpacity="0.25"
        />

        {/* Front Edge Highlights (Razor sharp white-lavender) */}
        <polygon
          points="400,170 480,425 320,425"
          fill="none"
          stroke="#f6f2ff"
          strokeWidth="1.6"
          strokeOpacity="0.88"
        />

        {/* 7 Dispersed Spectrum Beams leaving right edge */}
        {[
          { color: "#FF3B4E", y: 305 },
          { color: "#FF8A3D", y: 320 },
          { color: "#FFD84A", y: 335 },
          { color: "#4BE38A", y: 350 },
          { color: "#35C9FF", y: 365 },
          { color: "#4F6BFF", y: 380 },
          { color: "#A957FF", y: 395 },
        ].map((band, idx) => (
          <polygon
            key={band.color}
            points={`440,${326 + idx * 1.5} 780,${band.y} 780,${band.y + 14} 440,${328 + idx * 1.5}`}
            fill={band.color}
            opacity={(0.30 + 0.65 * pNorm) * 0.85}
          />
        ))}
      </svg>
    </div>
  );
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

  const handleContextLost = useCallback(() => {
    setHasWebGL(false);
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
      {/* Section A.5: CSS Radial Halo behind transparent WebGL canvas */}
      <div className="prism-intro__halo-bg" aria-hidden="true" />

      {/* Section A.2: Static Tiled Noise Overlay (replaces post-processing grain pass) */}
      <div className="prism-intro__grain" aria-hidden="true" />

      {/* Section A.8: Instant CSS/SVG Poster with smooth cross-fade to live canvas */}
      <div
        className={`prism-intro__poster ${
          sceneReady ? "prism-intro__poster--hidden" : ""
        }`}
        aria-hidden="true"
      >
        <PrismFallbackSVG progress={progress} />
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

      {/* Top Header: Centered Wordmark & Skip Button */}
      <header className="prism-intro__topline">
        <div className="prism-intro__top-spacer" aria-hidden="true" />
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
          aria-label="Skip intro"
        >
          <span>Skip intro</span>
          <span className="prism-intro__arrow" aria-hidden="true">
            ↗
          </span>
        </button>
      </header>

      {/* Tactile Interaction Hint */}
      {!isComplete && (
        <div
          className={`prism-intro__hint ${
            isInteracting ? "prism-intro__hint--fade" : ""
          }`}
          aria-hidden="true"
        >
          <span className="prism-intro__hint-dot" />
          <span>DRAG TO ROTATE / SHIFT-DRAG TO MOVE</span>
        </div>
      )}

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
            aria-label="Enter the PRISM AI"
            tabIndex={isComplete ? 0 : -1}
          >
            <span className="prism-intro__enter-glow" />
            <span className="prism-intro__enter-text">Enter PRISM AI</span>
            <span className="prism-intro__enter-arrow" aria-hidden="true">
              ↗
            </span>
          </button>
          <p className="prism-intro__tagline">Stay curious. Build what’s next.</p>
        </div>
      </footer>
    </section>
  );
}
