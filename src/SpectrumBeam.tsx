import { useEffect, useRef, type MutableRefObject } from "react";

type SpectrumBeamProps = {
  progressRef: MutableRefObject<number>;
  activeRef: MutableRefObject<number>;
  directionRef: MutableRefObject<number>;
};

type Point = { x: number; y: number };
type Vertex = [number, number, number];

const SPECTRUM = [
  "18,217,238",
  "88,132,255",
  "145,57,244",
  "188,62,242",
  "227,57,206",
  "245,91,142",
  "255,138,40",
];
const CHAPTER_COLORS = ["145,57,244", "18,217,238", "227,57,206"];
const CHAPTERS = ["EXPLORE", "INNOVATE", "IMPACT"];
const clamp = (value: number, min = 0, max = 1) =>
  Math.min(max, Math.max(min, value));
const rgba = (color: string, alpha: number) => `rgba(${color},${clamp(alpha)})`;

/** The optical artwork stays outside React's render loop; the journey supplies its scroll state. */
export default function SpectrumBeam({
  progressRef,
  activeRef,
  directionRef,
}: SpectrumBeamProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const scene = sceneRef.current;
    const canvas = canvasRef.current;
    if (!scene || !canvas) return;
    const ctx = canvas.getContext("2d", { alpha: true });
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finePointer = window.matchMedia("(hover: hover) and (pointer: fine)");
    let width = 1;
    let height = 1;
    let frame = 0;
    let visible = false;
    let contextLost = false;
    let disposed = false;
    let previousTime = 0;
    let elapsed = 0;
    let drift = 0;
    let velocity = 0;
    let progress = clamp(progressRef.current);
    let pointerX = 0;
    let pointerY = 0;
    let easedX = 0;
    let easedY = 0;
    const illumination = [0, 0, 0];
    illumination[clamp(activeRef.current, 0, 2)] = 1;

    // Stable positions avoid both random frame noise and layout-dependent particle movement.
    let seed = 3271;
    const random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const dust = Array.from({ length: 34 }, () => ({
      x: random(),
      y: random(),
      radius: 0.35 + random() * 0.7,
      phase: random() * Math.PI * 2,
      alpha: 0.08 + random() * 0.2,
    }));

    const pathPoint = (t: number, spread = 0): Point => {
      const opening = Math.sin(Math.min(1, t * 2.3) * Math.PI * 0.5);
      const bend = Math.sin(t * Math.PI * 2.35) * Math.exp(-t * 0.8);
      return {
        x:
          width * (0.555 + bend * 0.14 + spread * opening * 0.085) +
          easedX * 7 * t,
        y: height * (0.27 + t * 0.7) + spread * Math.sin(t * Math.PI) * 6,
      };
    };

    const trace = (spread = 0, from = 0, to = 1, steps = 96) => {
      ctx.beginPath();
      for (let i = 0; i <= steps; i++) {
        const point = pathPoint(from + (to - from) * (i / steps), spread);
        if (i === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      }
    };

    const glow = (
      point: Point,
      radius: number,
      color: string,
      alpha: number,
    ) => {
      const gradient = ctx.createRadialGradient(
        point.x,
        point.y,
        0,
        point.x,
        point.y,
        radius,
      );
      gradient.addColorStop(0, rgba(color, alpha));
      gradient.addColorStop(0.22, rgba(color, alpha * 0.46));
      gradient.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = gradient;
      ctx.fillRect(point.x - radius, point.y - radius, radius * 2, radius * 2);
    };

    const line = (
      a: Point,
      b: Point,
      color: string | CanvasGradient,
      weight = 1,
    ) => {
      ctx.beginPath();
      ctx.moveTo(a.x, a.y);
      ctx.lineTo(b.x, b.y);
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.stroke();
    };

    const drawPrism = () => {
      const rotation =
        -0.43 + easedX * 0.065 + Math.sin(elapsed * 0.19) * 0.025;
      const tilt = 0.12 + easedY * 0.045;
      const scale = Math.min(width * 0.282, height * 0.1884);
      const vertices: Vertex[] = [
        [0, -1.0, -0.31],
        [-0.88, 0.62, -0.31],
        [0.88, 0.62, -0.31],
        [0, -1.0, 0.31],
        [-0.88, 0.62, 0.31],
        [0.88, 0.62, 0.31],
      ];
      const projected = vertices.map(([x, y, z]) => {
        const rx = x * Math.cos(rotation) + z * Math.sin(rotation);
        const rz = -x * Math.sin(rotation) + z * Math.cos(rotation);
        const ry = y * Math.cos(tilt) - rz * Math.sin(tilt);
        const depth = y * Math.sin(tilt) + rz * Math.cos(tilt);
        const perspective = 3.8 / (3.8 + depth);
        return {
          x: width * 0.48 + rx * scale * perspective,
          y: height * 0.205 + ry * scale * perspective,
          z: depth,
        };
      });
      const faces = [
        [0, 1, 2],
        [0, 3, 4, 1],
        [0, 2, 5, 3],
        [1, 4, 5, 2],
        [3, 5, 4],
      ];
      faces.sort(
        (a, b) =>
          b.reduce((sum, index) => sum + projected[index].z, 0) / b.length -
          a.reduce((sum, index) => sum + projected[index].z, 0) / a.length,
      );
      for (const face of faces) {
        ctx.beginPath();
        face.forEach((index, i) => {
          const point = projected[index];
          if (i === 0) ctx.moveTo(point.x, point.y);
          else ctx.lineTo(point.x, point.y);
        });
        ctx.closePath();
        const surface = ctx.createLinearGradient(
          width * 0.27,
          height * 0.09,
          width * 0.69,
          height * 0.32,
        );
        surface.addColorStop(0, "rgba(240,246,255,.26)");
        surface.addColorStop(0.2, "rgba(212,225,255,.045)");
        surface.addColorStop(0.43, "rgba(176,193,230,.018)");
        surface.addColorStop(0.64, "rgba(183,156,244,.055)");
        surface.addColorStop(0.83, "rgba(18,217,238,.075)");
        surface.addColorStop(1, "rgba(225,247,255,.24)");
        ctx.fillStyle = surface;
        ctx.fill();
        ctx.strokeStyle = "rgba(211,225,245,.33)";
        ctx.lineWidth = 0.8;
        ctx.stroke();
      }

      // Broad, clipped reflections sit on the glass rather than turning it opaque.
      const front = [projected[3], projected[4], projected[5]];
      const center = {
        x: (front[0].x + front[1].x + front[2].x) / 3,
        y: (front[0].y + front[1].y + front[2].y) / 3,
      };
      const inset = front.map((point) => ({
        x: center.x + (point.x - center.x) * 0.915,
        y: center.y + (point.y - center.y) * 0.915,
      }));
      ctx.save();
      ctx.beginPath();
      front.forEach((point, i) => {
        if (i === 0) ctx.moveTo(point.x, point.y);
        else ctx.lineTo(point.x, point.y);
      });
      ctx.closePath();
      ctx.clip();
      const reflection = ctx.createLinearGradient(
        width * 0.27 + easedX * 5,
        height * 0.13,
        width * 0.7 + easedX * 5,
        height * 0.27,
      );
      reflection.addColorStop(0, "rgba(238,249,255,0)");
      reflection.addColorStop(0.16, "rgba(238,249,255,.015)");
      reflection.addColorStop(0.27, "rgba(238,249,255,.16)");
      reflection.addColorStop(0.34, "rgba(223,238,255,.035)");
      reflection.addColorStop(0.48, "rgba(223,238,255,0)");
      reflection.addColorStop(0.61, "rgba(200,176,255,.015)");
      reflection.addColorStop(0.74, "rgba(215,191,255,.12)");
      reflection.addColorStop(0.83, "rgba(167,225,255,.025)");
      reflection.addColorStop(1, "rgba(167,225,255,0)");
      ctx.fillStyle = reflection;
      ctx.fillRect(width * 0.2, 0, width * 0.6, height * 0.4);
      glow(
        { x: width * 0.43, y: height * 0.217 },
        scale * 0.75,
        "216,239,255",
        0.08,
      );
      ctx.restore();

      // Narrow bevel facets catch different wavelengths along each physical edge.
      const edgeColors = ["228,244,255", "181,156,244", "176,238,255"];
      front.forEach((a, index) => {
        const next = (index + 1) % 3;
        const b = front[next];
        const facet = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        facet.addColorStop(0, rgba(edgeColors[index], 0.3));
        facet.addColorStop(0.48, rgba(edgeColors[index], 0.035));
        facet.addColorStop(1, rgba(edgeColors[index], 0.23));
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.lineTo(inset[next].x, inset[next].y);
        ctx.lineTo(inset[index].x, inset[index].y);
        ctx.closePath();
        ctx.fillStyle = facet;
        ctx.fill();

        const glint = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
        glint.addColorStop(0, "rgba(244,252,255,.74)");
        glint.addColorStop(0.32, "rgba(232,246,255,.23)");
        glint.addColorStop(0.72, "rgba(232,246,255,.13)");
        glint.addColorStop(1, "rgba(244,252,255,.83)");
        line(a, b, glint, 1.05);
        line(inset[index], inset[next], rgba(edgeColors[index], 0.22), 0.6);
      });
      line(projected[0], projected[3], "rgba(255,255,255,.76)", 1.25);
      glow(projected[3], 18, "218,239,255", 0.25);
    };

    const paint = (timestamp: number, force = false) => {
      frame = 0;
      if (
        disposed ||
        contextLost ||
        (!visible && !force) ||
        document.hidden ||
        width < 2 ||
        height < 2
      )
        return;
      const dt = previousTime
        ? Math.min((timestamp - previousTime) / 1000, 0.04)
        : 1 / 60;
      previousTime = timestamp;
      const motionAllowed = !reducedMotion.matches;
      const ease = motionAllowed ? 1 - Math.exp(-dt * 7.5) : 1;
      progress += (clamp(progressRef.current) - progress) * ease;
      easedX += (pointerX - easedX) * ease * 0.45;
      easedY += (pointerY - easedY) * ease * 0.45;
      const selected = Math.round(clamp(activeRef.current, 0, 2));
      illumination.forEach((value, i) => {
        illumination[i] = value + ((i === selected ? 1 : 0) - value) * ease;
      });
      if (motionAllowed) {
        elapsed += dt;
        const signedDirection =
          directionRef.current < 0 ? -1 : directionRef.current > 0 ? 1 : 0;
        velocity += (signedDirection * 0.09 - velocity) * ease;
        drift += velocity * dt;
      }
      const pulse = (((progress * 1.34 + drift + 0.1) % 1) + 1) % 1;
      ctx.clearRect(0, 0, width, height);
      ctx.lineCap = "round";
      ctx.lineJoin = "round";

      glow(
        { x: width * 0.5, y: height * 0.22 },
        width * 0.45,
        "88,37,154",
        0.12,
      );
      glow(pathPoint(0.5), width * 0.36, CHAPTER_COLORS[selected], 0.035);

      // Barely visible optical construction lines give the scene depth without visual noise.
      ctx.save();
      ctx.translate(width * 0.48, height * 0.2);
      ctx.rotate(-0.32);
      ctx.strokeStyle = "rgba(190,181,225,.065)";
      ctx.lineWidth = 0.7;
      ctx.beginPath();
      ctx.ellipse(0, 0, width * 0.34, height * 0.105, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([1, 12]);
      ctx.beginPath();
      ctx.ellipse(0, 0, width * 0.41, height * 0.13, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();

      dust.forEach((particle) => {
        const flicker = 0.7 + Math.sin(elapsed * 0.45 + particle.phase) * 0.3;
        ctx.fillStyle = `rgba(220,217,244,${particle.alpha * flicker})`;
        ctx.beginPath();
        ctx.arc(
          particle.x * width,
          particle.y * height,
          particle.radius,
          0,
          Math.PI * 2,
        );
        ctx.fill();
      });

      // The incident beam resolves from a soft shaft into a very fine white core.
      const entry = { x: width * 0.43, y: height * 0.217 };
      const incident = ctx.createLinearGradient(
        0,
        height * 0.19,
        entry.x,
        entry.y,
      );
      incident.addColorStop(0, "rgba(225,237,255,0)");
      incident.addColorStop(0.64, "rgba(225,237,255,.14)");
      incident.addColorStop(1, "rgba(246,248,255,.84)");
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      [12, 4, 1].forEach((weight, i) => {
        ctx.globalAlpha = [0.08, 0.18, 0.8][i];
        line({ x: -10, y: height * 0.184 }, entry, incident, weight);
      });
      ctx.restore();

      // Seven refracted wavelengths form a continuous, sculpted ribbon down the journey.
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      SPECTRUM.forEach((color, index) => {
        const spread = (index - 3) / 3;
        const ribbon = ctx.createLinearGradient(
          0,
          height * 0.27,
          0,
          height * 0.98,
        );
        ribbon.addColorStop(0, rgba(color, 0.9));
        ribbon.addColorStop(0.18, rgba(color, 0.58));
        ribbon.addColorStop(0.7, rgba(color, 0.5));
        ribbon.addColorStop(1, rgba(color, 0));
        [18, 5.5, 1.2].forEach((weight, layer) => {
          trace(spread);
          ctx.strokeStyle = ribbon;
          ctx.lineWidth = weight;
          ctx.globalAlpha = [0.064, 0.145, 0.75][layer];
          ctx.stroke();
        });

        if (motionAllowed) {
          const head = (pulse + index * 0.008) % 1;
          const travelDirection = directionRef.current < 0 ? -1 : 1;
          const tail = clamp(head - 0.075 * travelDirection);
          const highlight = ctx.createLinearGradient(
            0,
            pathPoint(tail).y,
            0,
            pathPoint(head + travelDirection * 0.001).y,
          );
          highlight.addColorStop(0, rgba(color, 0));
          highlight.addColorStop(0.78, rgba(color, 0.75));
          highlight.addColorStop(1, "rgba(245,243,255,.9)");
          trace(spread, tail, head, 16);
          ctx.strokeStyle = highlight;
          ctx.lineWidth = 1.6;
          ctx.globalAlpha = 0.85;
          ctx.stroke();
        }
      });
      ctx.restore();

      // A fine internal bend visibly joins the incident ray to its refracted exit.
      const exit = pathPoint(0);
      const refracted = ctx.createLinearGradient(
        entry.x,
        entry.y,
        exit.x,
        exit.y,
      );
      refracted.addColorStop(0, "rgba(241,250,255,.55)");
      refracted.addColorStop(0.5, "rgba(227,239,255,.29)");
      refracted.addColorStop(1, "rgba(227,196,255,.68)");
      ctx.beginPath();
      ctx.moveTo(entry.x, entry.y);
      ctx.lineTo(width * 0.484, height * 0.235);
      ctx.lineTo(exit.x, exit.y);
      ctx.strokeStyle = refracted;
      ctx.lineWidth = 0.9;
      ctx.stroke();

      // Render the glass over the light so refraction appears to originate inside it.
      drawPrism();
      glow(entry, 9, "223,245,255", 0.16);
      glow(exit, 28, "226,205,255", 0.18);
      glow(exit, 7, "246,239,255", 0.52);

      [0.42, 0.64, 0.84].forEach((y, index) => {
        const t = (y - 0.27) / 0.7;
        const point = pathPoint(t);
        const activation = illumination[index];
        const color = CHAPTER_COLORS[index];
        glow(point, 50 + activation * 30, color, 0.04 + activation * 0.18);

        ctx.beginPath();
        ctx.arc(point.x, point.y, 11 + activation * 4, 0, Math.PI * 2);
        ctx.strokeStyle = rgba(color, 0.12 + activation * 0.42);
        ctx.lineWidth = 0.8;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(point.x, point.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = "#10101c";
        ctx.fill();
        ctx.strokeStyle = rgba(color, 0.5 + activation * 0.5);
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(point.x, point.y, 1.7 + activation * 0.4, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(242,235,255,${0.32 + activation * 0.68})`;
        ctx.fill();

        if (width > 280) {
          const labelX = point.x + 29;
          line(
            { x: point.x + 16, y: point.y },
            { x: labelX - 7, y: point.y },
            rgba(color, 0.18 + activation * 0.35),
            0.7,
          );
          ctx.font = `500 ${Math.max(9, Math.min(10, width * 0.021))}px Inter, sans-serif`;
          ctx.textBaseline = "middle";
          ctx.fillStyle = `rgba(222,215,242,${0.24 + activation * 0.55})`;
          ctx.fillText(`0${index + 1}`, labelX, point.y - 7);
          ctx.font = `500 ${Math.max(8, Math.min(9, width * 0.018))}px Inter, sans-serif`;
          ctx.fillStyle = rgba(color, 0.35 + activation * 0.55);
          ctx.fillText(CHAPTERS[index], labelX, point.y + 7);
        }
      });

      scene.dataset.painted = "true";
      if (motionAllowed && visible) frame = requestAnimationFrame(paint);
    };

    const schedule = () => {
      if (!frame && !disposed && visible && !document.hidden)
        frame = requestAnimationFrame(paint);
    };
    const stop = () => {
      if (frame) cancelAnimationFrame(frame);
      frame = 0;
      previousTime = 0;
    };
    const resize = () => {
      // The static SVG already covers offscreen scenes. Allocate and measure
      // the canvas only as it approaches the viewport, including after a resize.
      if (!visible || document.hidden || contextLost) return;
      const rect = scene.getBoundingClientRect();
      if (rect.width < 2 || rect.height < 2) return;
      width = Math.max(1, rect.width);
      height = Math.max(1, rect.height);
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const nextWidth = Math.round(width * dpr),
        nextHeight = Math.round(height * dpr);
      if (
        canvas.width === nextWidth &&
        canvas.height === nextHeight &&
        scene.dataset.painted
      )
        return;
      stop();
      delete scene.dataset.painted;
      canvas.width = nextWidth;
      canvas.height = nextHeight;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      // Resizing clears the bitmap. Repaint visible artwork synchronously;
      // offscreen artwork keeps its SVG fallback until intersection resumes.
      if (visible) paint(performance.now(), true);
    };
    const handleContextLost = (event: Event) => {
      event.preventDefault();
      contextLost = true;
      stop();
      delete scene.dataset.painted;
    };
    const handleContextRestored = () => {
      contextLost = false;
      delete scene.dataset.painted;
      resize();
    };
    const restore = () => {
      stop();
      if (!visible) return;
      resize();
      stop();
      paint(performance.now(), true);
    };
    const handleVisibility = () => {
      if (document.hidden) stop();
      else restore();
    };
    const handleMotion = () => {
      stop();
      schedule();
    };
    const handleScroll = () => {
      // The parent's scroll sampler may write its refs in rAF. Read on the following
      // frame when reduced motion disables the normal continuous render loop.
      if (reducedMotion.matches && !frame && visible && !document.hidden) {
        frame = requestAnimationFrame(() => {
          frame = requestAnimationFrame(paint);
        });
      }
    };
    const handlePointer = (event: PointerEvent) => {
      if (!finePointer.matches || reducedMotion.matches) return;
      const rect = scene.getBoundingClientRect();
      pointerX = clamp((event.clientX - rect.left) / rect.width, 0, 1) * 2 - 1;
      pointerY = clamp((event.clientY - rect.top) / rect.height, 0, 1) * 2 - 1;
    };
    const clearPointer = () => {
      pointerX = 0;
      pointerY = 0;
    };
    const resizeObserver = new ResizeObserver(resize);
    const intersectionObserver = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) {
          if (document.documentElement.dataset.prismIntroActive === "true") {
            const onIntroDismissed = () => {
              window.removeEventListener("prism-intro-dismissed", onIntroDismissed);
              if (!disposed && visible) {
                resize();
                schedule();
              }
            };
            window.addEventListener("prism-intro-dismissed", onIntroDismissed);
            return;
          }
          resize();
          schedule();
        } else stop();
      },
      { rootMargin: "100px 0px" },
    );

    resizeObserver.observe(scene);
    intersectionObserver.observe(scene);
    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("pageshow", restore);
    canvas.addEventListener("contextlost", handleContextLost);
    canvas.addEventListener("contextrestored", handleContextRestored);
    reducedMotion.addEventListener("change", handleMotion);
    window.addEventListener("scroll", handleScroll, { passive: true });
    scene.addEventListener("pointermove", handlePointer, { passive: true });
    scene.addEventListener("pointerleave", clearPointer);
    return () => {
      disposed = true;
      stop();
      resizeObserver.disconnect();
      intersectionObserver.disconnect();
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("pageshow", restore);
      canvas.removeEventListener("contextlost", handleContextLost);
      canvas.removeEventListener("contextrestored", handleContextRestored);
      delete scene.dataset.painted;
      reducedMotion.removeEventListener("change", handleMotion);
      window.removeEventListener("scroll", handleScroll);
      scene.removeEventListener("pointermove", handlePointer);
      scene.removeEventListener("pointerleave", clearPointer);
    };
  }, [progressRef, activeRef, directionRef]);

  return (
    <div className="spectrum-beam-scene" ref={sceneRef} aria-hidden="true">
      <svg
        className="spectrum-static"
        viewBox="0 0 600 500"
        preserveAspectRatio="xMidYMid meet"
      >
        <defs>
          <linearGradient id="prism-static-glass">
            <stop stopColor="#12d9ee" stopOpacity=".1" />
            <stop offset=".5" stopColor="#c8b7ff" stopOpacity=".3" />
            <stop offset="1" stopColor="#9139f4" stopOpacity=".08" />
          </linearGradient>
        </defs>
        <path
          d="M0 124L258 116"
          stroke="#e5eafa"
          strokeWidth="2"
          opacity=".65"
        />
        <path
          d="M268 24L202 172L342 172ZM268 24L290 44L363 155L342 172M202 172L225 153L290 44M225 153L363 155"
          fill="url(#prism-static-glass)"
          stroke="#d7cff0"
          strokeWidth="1.3"
        />
        {[
          "#12D9EE",
          "#5884ff",
          "#9139F4",
          "#bc3ef2",
          "#E339CE",
          "#f55b8e",
          "#FF8A28",
        ].map((color, index) => (
          <path
            key={color}
            d={`M285 129 C${435 + index * 6} 190 ${194 + index * 6} 244 ${277 + index * 6} 304 S${376 + index * 6} 398 ${274 + index * 6} 480`}
            fill="none"
            stroke={color}
            strokeWidth="3"
            opacity=".7"
          />
        ))}
        {[220, 330, 425].map((y, index) => (
          <g key={y}>
            <circle
              cx="318"
              cy={y}
              r="6"
              fill="#10101c"
              stroke={["#9139F4", "#12D9EE", "#E339CE"][index]}
            />
            <text x="346" y={y + 4} fill="#c9c0df" fontSize="11">
              0{index + 1} / {CHAPTERS[index]}
            </text>
          </g>
        ))}
      </svg>
      <canvas
        ref={canvasRef}
        style={{ display: "block", width: "100%", height: "100%" }}
      />
    </div>
  );
}
