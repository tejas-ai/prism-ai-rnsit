import { useEffect, useRef, useState } from 'react';

/** One media element shared by the DOM fallback and the Three.js video texture. */
export default function PrismVideoWallpaper({ enabled, hiddenByCanvas = false }: { enabled: boolean; hiddenByCanvas?: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [restricted, setRestricted] = useState(() =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
    Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData));

  useEffect(() => {
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setRestricted(motion.matches || Boolean(
      (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData));
    motion.addEventListener('change', update);
    return () => motion.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;
    const update = () => {
      if (!enabled || restricted || document.hidden) {
        video.pause();
        return;
      }
      if (!video.getAttribute('src')) {
        video.src = window.matchMedia('(max-width: 650px), (pointer: coarse)').matches
          ? '/art/intro/purple-desert-mobile.mp4' : '/art/intro/purple-desert.mp4';
      }
      void video.play().catch(() => { /* Blocked autoplay retains the poster. */ });
    };
    update();
    document.addEventListener('visibilitychange', update);
    return () => { video.pause(); document.removeEventListener('visibilitychange', update); };
  }, [enabled, restricted]);

  useEffect(() => {
    const video = videoRef.current;
    return () => { if (video) { video.pause(); video.removeAttribute('src'); video.load(); } };
  }, []);

  return <>
    <div className="prism-intro__wallpaper" aria-hidden="true">
      <video ref={videoRef} className="prism-intro__wallpaper-video" muted loop playsInline
        style={{ opacity: hiddenByCanvas ? 0 : 1 }}
        preload="none" poster="/art/intro/purple-desert.webp" tabIndex={-1} />
    </div>
  </>;
}
