import { useEffect } from "react";
import type { RefObject } from "react";

/** Native reveals on every screen; the desktop engine loads only where it is used. */
export function useCinematicMotion(root: RefObject<HTMLElement | null>) {
  useEffect(() => {
    const scope = root.current;
    if (!scope) return;
    const desktop = matchMedia("(min-width: 1000px) and (min-height: 900px)");
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    let generation = 0;
    let disposeScene = () => {};
    let disposeReveals = () => {};

    function setup() {
      const current = ++generation;
      disposeScene();
      disposeReveals();
      if (!motion.matches || !scope) return;

      const targets = [...scope.querySelectorAll<HTMLElement>("[data-reveal]")];
      const observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            entry.target.classList.add("reveal-shown");
            observer.unobserve(entry.target);
          }
        },
        { threshold: 0.06 },
      );
      // Read geometry together before any class writes. Interleaving these
      // operations forces a full layout for every reveal on slower phones.
      const belowViewport = targets.filter(
        (target) => target.getBoundingClientRect().top >= innerHeight,
      );
      for (const target of belowViewport) {
        target.classList.add("reveal-pending");
        observer.observe(target);
      }
      disposeReveals = () => {
        observer.disconnect();
        targets.forEach((target) =>
          target.classList.remove("reveal-pending", "reveal-shown"),
        );
      };
      if (!desktop.matches) return;

      Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
        .then(([{ gsap }, { ScrollTrigger }]) => {
          if (current !== generation) return;
          gsap.registerPlugin(ScrollTrigger);
          const context = gsap.context(() => {
            gsap.to(".hero-landscape", {
              yPercent: 13,
              scale: 1.06,
              ease: "none",
              scrollTrigger: {
                trigger: ".hero",
                start: "top top",
                end: "bottom top",
                scrub: 0.6,
              },
            });
            gsap.utils
              .toArray<HTMLElement>(".clubhouse-tile", scope)
              .forEach((tile, index) => {
                gsap.from(tile, {
                  y: 70 + index * 18,
                  rotation: index === 0 ? -12 : 10,
                  ease: "none",
                  scrollTrigger: {
                    trigger: ".clubhouse",
                    start: "top bottom",
                    end: "center center",
                    scrub: 0.8,
                  },
                });
              });
          }, scope);
          disposeScene = () => context.revert();
        })
        .catch(() => {
          /* The optional engine never blocks static content. */
        });
    }
    desktop.addEventListener("change", setup);
    motion.addEventListener("change", setup);
    if (document.documentElement.dataset.prismIntroActive === "true") {
      const onIntroDismissed = () => {
        window.removeEventListener("prism-intro-dismissed", onIntroDismissed);
        setup();
      };
      window.addEventListener("prism-intro-dismissed", onIntroDismissed);
    } else {
      setup();
    }
    return () => {
      generation++;
      desktop.removeEventListener("change", setup);
      motion.removeEventListener("change", setup);
      disposeReveals();
      disposeScene();
    };
  }, [root]);
}
