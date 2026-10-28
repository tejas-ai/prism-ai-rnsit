import { useEffect, useRef, useState } from 'react';

/** One media element shared by the DOM fallback and the Three.js video texture. */
export default function PrismVideoWallpaper({ enabled }: { enabled: boolean }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const [playing, setPlaying] = useState(false);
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
    let cancelled = false;
    const update = () => {
      if (!enabled || restricted || paused || document.hidden) {
        video.pause();
        return;
      }
      if (!video.getAttribute('src')) {
        video.src = window.matchMedia('(max-width: 650px), (pointer: coarse)').matches
          ? '/art/intro/purple-desert-mobile.mp4' : '/art/intro/purple-desert.mp4';
      }
      void video.play().catch(() => { if (!cancelled) setPlaying(false); });
    };
    update();
    document.addEventListener('visibilitychange', update);
    return () => { cancelled = true; video.pause(); document.removeEventListener('visibilitychange', update); };
  }, [enabled, restricted, paused]);

  useEffect(() => {
    const video = videoRef.current;
    return () => { if (video) { video.pause(); video.removeAttribute('src'); video.load(); } };
  }, []);

  return <>
    <div className="prism-intro__wallpaper" aria-hidden="true">
      <video ref={videoRef} className="prism-intro__wallpaper-video" muted loop playsInline
        preload="none" poster="/art/intro/purple-desert.webp" tabIndex={-1}
        onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)}
        onError={() => setPlaying(false)} />
    </div>
    {!restricted && (playing || paused) && <button type="button" className="prism-intro__wallpaper-toggle"
      onClick={() => setPaused(value => !value)} aria-label={paused ? 'Play wallpaper' : 'Pause wallpaper'}>
      <span aria-hidden="true">{paused ? '▷' : 'Ⅱ'}</span> {paused ? 'Play wallpaper' : 'Pause wallpaper'}
    </button>}
  </>;
}
