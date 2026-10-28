import { useEffect } from "react";
import type { RefObject } from "react";

/**
 * Lightweight, 60/120 FPS reactive optical lighting controller.
 * Directly updates CSS custom properties on the hero section without triggering React re-renders.
 * Reacts subtly to scrolling progress and mouse pointer coordinates.
 */
export function useHeroLighting(heroRef: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const hero = heroRef.current;
    if (!hero || typeof window === "undefined") return;

    // Respect user's motion preferences
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");

    let rafId = 0;
    let ticking = false;
    let currentScrollY = window.scrollY;
    let targetPointerX = 0;
    let targetPointerY = 0;
    let currentPointerX = 0;
    let currentPointerY = 0;
    let isHeroInView = true;

    const isPhone = () => window.innerWidth <= 768;

    // Only animate when the hero section is in the viewport
    const observer = new IntersectionObserver(
      ([entry]) => {
        isHeroInView = entry.isIntersecting;
        if (isHeroInView) requestUpdate();
      },
      { rootMargin: "80px 0px" },
    );
    observer.observe(hero);

    const updateLighting = () => {
      ticking = false;
      if (!isHeroInView) return;

      const heroHeight = hero.offsetHeight || window.innerHeight;
      const scrollProgress = Math.min(Math.max(currentScrollY / heroHeight, 0), 1);

      // Smooth pointer interpolation (lerp)
      currentPointerX += (targetPointerX - currentPointerX) * 0.08;
      currentPointerY += (targetPointerY - currentPointerY) * 0.08;

      if (isPhone()) {
        // Mobile: Centered responsive lighting following scroll on shifted sculpture
        const lightX = 50;
        const lightY = (74 + scrollProgress * 12).toFixed(2);
        const specularY = (88 + scrollProgress * 6).toFixed(2);
        const intensity = Math.max(0.4, 1 - scrollProgress * 0.65).toFixed(3);

        hero.style.setProperty("--hero-light-x", `${lightX}%`);
        hero.style.setProperty("--hero-light-y", `${lightY}%`);
        hero.style.setProperty("--hero-specular-y", `${specularY}%`);
        hero.style.setProperty("--hero-light-intensity", intensity);
      } else {
        // Desktop: Right-anchored on 3D sculpture with subtle pointer and scroll reactivity
        const lightX = (70 + currentPointerX * 2.5 - scrollProgress * 2.5).toFixed(2);
        const lightY = (67 + scrollProgress * 11 + currentPointerY * 3.2).toFixed(2);
        const specularY = (84 + scrollProgress * 7 + currentPointerY * 2.2).toFixed(2);
        const intensity = Math.max(0.4, 1 - scrollProgress * 0.68).toFixed(3);

        hero.style.setProperty("--hero-light-x", `${lightX}%`);
        hero.style.setProperty("--hero-light-y", `${lightY}%`);
        hero.style.setProperty("--hero-specular-y", `${specularY}%`);
        hero.style.setProperty("--hero-light-intensity", intensity);
      }

      // Keep updating while pointer settles
      if (
        Math.abs(targetPointerX - currentPointerX) > 0.001 ||
        Math.abs(targetPointerY - currentPointerY) > 0.001
      ) {
        requestUpdate();
      }
    };

    const requestUpdate = () => {
      if (!ticking && !motion.matches) {
        ticking = true;
        rafId = requestAnimationFrame(updateLighting);
      }
    };

    const onScroll = () => {
      currentScrollY = window.scrollY;
      requestUpdate();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === "touch") return; // Touch uses natural scroll reaction
      const rect = hero.getBoundingClientRect();
      targetPointerX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      targetPointerY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      requestUpdate();
    };

    const onPointerLeave = () => {
      targetPointerX = 0;
      targetPointerY = 0;
      requestUpdate();
    };

    const onMotionChange = () => {
      cancelAnimationFrame(rafId);
      ticking = false;
      if (motion.matches) {
        for (const property of ["--hero-light-x", "--hero-light-y", "--hero-specular-y", "--hero-light-intensity"])
          hero.style.removeProperty(property);
      } else requestUpdate();
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", requestUpdate, { passive: true });
    motion.addEventListener("change", onMotionChange);
    hero.addEventListener("pointermove", onPointerMove, { passive: true });
    hero.addEventListener("pointerleave", onPointerLeave, { passive: true });

    // Initial pass
    requestUpdate();

    return () => {
      cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", requestUpdate);
      motion.removeEventListener("change", onMotionChange);
      hero.removeEventListener("pointermove", onPointerMove);
      hero.removeEventListener("pointerleave", onPointerLeave);
    };
  }, [heroRef]);
}
