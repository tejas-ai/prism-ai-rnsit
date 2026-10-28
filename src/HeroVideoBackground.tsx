import { useEffect, useRef, useState } from "react";

export default function HeroVideoBackground() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  // Start with the same poster on the server and client. Do not fetch video
  // before the visitor's motion/data preferences have been read.
  const [reducedMotion, setReducedMotion] = useState(true);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const checkViewport = () => {
      const phone =
        window.innerWidth <= 768 ||
        window.matchMedia("(max-width: 768px), (pointer: coarse)").matches;
      setIsMobile(phone);

      const motion =
        window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
        Boolean(
          (navigator as Navigator & { connection?: { saveData?: boolean } })
            .connection?.saveData,
        );
      setReducedMotion(motion);
    };

    checkViewport();

    const mobileQuery = window.matchMedia("(max-width: 768px)");
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");

    mobileQuery.addEventListener("change", checkViewport);
    motionQuery.addEventListener("change", checkViewport);
    window.addEventListener("resize", checkViewport);

    return () => {
      mobileQuery.removeEventListener("change", checkViewport);
      motionQuery.removeEventListener("change", checkViewport);
      window.removeEventListener("resize", checkViewport);
    };
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video || reducedMotion) return;

    const phone =
      window.innerWidth <= 768 ||
      window.matchMedia("(max-width: 768px), (pointer: coarse)").matches;
    const uhd =
      window.innerWidth > 1920 ||
      window.matchMedia("(min-width: 1921px)").matches;

    const desiredSrc = phone
      ? "/art/hero/metal-human-mobile.mp4"
      : uhd
        ? "/art/hero/metal-human-4k.mp4"
        : "/art/hero/metal-human-desktop.mp4";

    const currentSrc = video.currentSrc || video.src || "";
    if (!currentSrc.endsWith(desiredSrc)) {
      video.src = desiredSrc;
      video.load();
    }

    let inView = true;
    const handleVisibility = () => {
      if (document.hidden || !inView) {
        video.pause();
      } else {
        void video.play().catch(() => {});
      }
    };

    video.muted = true;
    handleVisibility();
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      handleVisibility();
    });
    observer.observe(video);

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      video.pause();
      video.removeAttribute("src");
      video.load();
      observer.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [reducedMotion, isMobile]);

  const posterSrc = isMobile
    ? "/art/hero/metal-human-poster-mobile.webp"
    : "/art/hero/metal-human-poster.webp";

  return (
    <div className="hero-landscape" aria-hidden="true">
      {reducedMotion ? (
        <picture>
          <source
            media="(max-width: 768px)"
            srcSet="/art/hero/metal-human-poster-mobile.webp"
          />
          <img
            src="/art/hero/metal-human-poster.webp"
            alt=""
            width="1920"
            height="1434"
            className="hero-media-element"
            fetchPriority="high"
          />
        </picture>
      ) : (
        <video
          ref={videoRef}
          className={`hero-media-element ${videoReady ? "hero-media-element--ready" : ""}`}
          poster={posterSrc}
          muted
          loop
          playsInline
          preload="none"
          onPlaying={() => setVideoReady(true)}
          onError={() => setVideoReady(false)}
        />
      )}
    </div>
  );
}
