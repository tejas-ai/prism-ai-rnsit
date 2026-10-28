import { useEffect, useRef, useState } from "react";

export default function HeroVideoBackground() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [videoReady, setVideoReady] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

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

    const handleVisibility = () => {
      if (document.hidden) {
        video.pause();
      } else {
        void video.play().catch(() => {});
      }
    };

    video.muted = true;
    void video.play().catch(() => {});

    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, [reducedMotion]);

  // Clean unmount: release hardware decoder pipeline
  useEffect(() => {
    const video = videoRef.current;
    return () => {
      if (video) {
        video.pause();
        video.removeAttribute("src");
        video.load();
      }
    };
  }, []);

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
          autoPlay
          muted
          loop
          playsInline
          preload={isMobile ? "metadata" : "auto"}
          onPlaying={() => setVideoReady(true)}
          onError={() => setVideoReady(false)}
        >
          <source
            media="(max-width: 768px)"
            src="/art/hero/metal-human-mobile.mp4"
            type="video/mp4"
          />
          <source
            media="(min-width: 1921px)"
            src="/art/hero/metal-human-4k.mp4"
            type="video/mp4"
          />
          <source
            src="/art/hero/metal-human-desktop.mp4"
            type="video/mp4"
          />
        </video>
      )}
    </div>
  );
}
