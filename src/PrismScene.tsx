import { useEffect, useRef } from "react";

type V3 = [number, number, number];
export default function PrismScene() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let width = 0,
      height = 0,
      frame = 0,
      visible = false,
      pointer = { x: 0, y: 0 },
      eased = { x: 0, y: 0 };
    let ticks = 0;
    const vertices: V3[] = [
      [0, -1.17, -0.3],
      [-1.01, 0.78, -0.3],
      [1.01, 0.78, -0.3],
      [0, -1.17, 0.3],
      [-1.01, 0.78, 0.3],
      [1.01, 0.78, 0.3],
    ];
    const faces = [
      [0, 1, 2],
      [3, 5, 4],
      [0, 3, 4, 1],
      [0, 2, 5, 3],
      [1, 4, 5, 2],
    ];
    const project = (v: V3, ry: number, rx: number) => {
      const x = v[0] * Math.cos(ry) + v[2] * Math.sin(ry);
      const z0 = -v[0] * Math.sin(ry) + v[2] * Math.cos(ry);
      const y = v[1] * Math.cos(rx) - z0 * Math.sin(rx);
      const z = v[1] * Math.sin(rx) + z0 * Math.cos(rx);
      const scale = (Math.min(width * 0.32, height * 0.32) * 3.8) / (3.8 + z);
      return { x: width * 0.52 + x * scale, y: height * 0.49 + y * scale, z };
    };
    const line = (
      x1: number,
      y1: number,
      x2: number,
      y2: number,
      color: string,
      weight = 1,
    ) => {
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.stroke();
    };
    const draw = () => {
      if (!visible || document.hidden) return;
      ctx.clearRect(0, 0, width, height);
      const time = motion.matches ? 0 : ticks * 0.008;
      eased.x += (pointer.x - eased.x) * 0.035;
      eased.y += (pointer.y - eased.y) * 0.035;
      const rotation = -0.38 + Math.sin(time * 0.35) * 0.11 + eased.x * 0.32;
      const tilt = 0.12 + Math.cos(time * 0.3) * 0.035 + eased.y * 0.12;
      const ps = vertices.map((v) => project(v, rotation, tilt));
      const center = { x: width * 0.52, y: height * 0.48 };
      const glow = ctx.createRadialGradient(
        center.x,
        center.y,
        0,
        center.x,
        center.y,
        width * 0.5,
      );
      glow.addColorStop(0, "rgba(104,35,196,.22)");
      glow.addColorStop(0.5, "rgba(80,27,130,.12)");
      glow.addColorStop(1, "rgba(16,16,28,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);
      ctx.save();
      ctx.translate(center.x, height * 0.8);
      ctx.scale(1, 0.2);
      const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, width * 0.32);
      shadow.addColorStop(0, "rgba(111,49,231,.28)");
      shadow.addColorStop(1, "rgba(111,49,231,0)");
      ctx.fillStyle = shadow;
      ctx.beginPath();
      ctx.arc(0, 0, width * 0.32, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Slow orbital traces give depth without a heavyweight rendering engine.
      for (let ring = 0; ring < 3; ring++) {
        ctx.save();
        ctx.translate(center.x, center.y);
        ctx.rotate(-0.3 + ring * 0.2);
        ctx.strokeStyle = `rgba(171,136,231,${0.1 - ring * 0.02})`;
        ctx.setLineDash(ring === 1 ? [2, 9] : []);
        ctx.beginPath();
        ctx.ellipse(
          0,
          0,
          width * (0.4 + ring * 0.045),
          height * (0.3 + ring * 0.03),
          0,
          0,
          Math.PI * 2,
        );
        ctx.stroke();
        ctx.restore();
      }
      // Incoming light and seven refracted spectral rays.
      const inY = center.y + height * 0.03;
      const beam = ctx.createLinearGradient(0, inY, center.x, inY);
      beam.addColorStop(0, "rgba(218,225,255,0)");
      beam.addColorStop(1, "rgba(238,244,255,.9)");
      ctx.shadowColor = "#dbeaff";
      ctx.shadowBlur = 9;
      ctx.beginPath();
      ctx.moveTo(0, inY + height * 0.07);
      ctx.lineTo(center.x - width * 0.08, inY);
      ctx.strokeStyle = beam;
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.shadowBlur = 0;
      const colors = [
        "#12d9ee",
        "#46a1ff",
        "#9139f4",
        "#c45afa",
        "#e339ce",
        "#ff547e",
        "#ff8a28",
      ];
      colors.forEach((color, i) => {
        const endY = height * (0.36 + i * 0.055);
        const ray = ctx.createLinearGradient(center.x, inY, width, endY);
        ray.addColorStop(0, `${color}b0`);
        ray.addColorStop(0.65, `${color}88`);
        ray.addColorStop(1, `${color}00`);
        ctx.beginPath();
        ctx.moveTo(center.x, inY - 3);
        ctx.lineTo(width, endY - 5);
        ctx.lineTo(width, endY + 9);
        ctx.lineTo(center.x, inY + 3);
        ctx.closePath();
        ctx.fillStyle = ray;
        ctx.fill();
        ctx.shadowColor = color;
        ctx.shadowBlur = 12;
        ctx.beginPath();
        ctx.moveTo(center.x, inY);
        ctx.lineTo(width, endY);
        ctx.strokeStyle = ray;
        ctx.lineWidth = 1.2;
        ctx.stroke();
        ctx.shadowBlur = 0;
      });
      const sorted = faces
        .map((ids) => ({
          ids,
          depth: ids.reduce((sum, id) => sum + ps[id].z, 0) / ids.length,
        }))
        .sort((a, b) => b.depth - a.depth);
      sorted.forEach(({ ids }, index) => {
        ctx.beginPath();
        ids.forEach((id, i) =>
          i === 0
            ? ctx.moveTo(ps[id].x, ps[id].y)
            : ctx.lineTo(ps[id].x, ps[id].y),
        );
        ctx.closePath();
        const glass = ctx.createLinearGradient(
          ps[ids[0]].x,
          ps[ids[0]].y,
          ps[ids[2]].x,
          ps[ids[2]].y,
        );
        glass.addColorStop(
          0,
          index % 2 ? "rgba(228,234,255,.36)" : "rgba(156,179,245,.13)",
        );
        glass.addColorStop(0.25, "rgba(122,88,210,.06)");
        glass.addColorStop(0.65, "rgba(36,23,71,.26)");
        glass.addColorStop(1, "rgba(196,153,255,.2)");
        ctx.fillStyle = glass;
        ctx.fill();
        ctx.strokeStyle =
          index > 2 ? "rgba(227,222,255,.8)" : "rgba(196,192,247,.28)";
        ctx.lineWidth = index > 2 ? 1.3 : 0.7;
        ctx.stroke();
      });
      // Inner bevels mimic the polished edges of a physical optical prism.
      [0, 3].forEach((start) => {
        const a = ps[start],
          b = ps[start + 1],
          c = ps[start + 2];
        const cx = (a.x + b.x + c.x) / 3,
          cy = (a.y + b.y + c.y) / 3;
        const inset = [a, b, c].map((p) => ({
          x: p.x * 0.91 + cx * 0.09,
          y: p.y * 0.91 + cy * 0.09,
        }));
        inset.forEach((p, i) =>
          line(
            p.x,
            p.y,
            inset[(i + 1) % 3].x,
            inset[(i + 1) % 3].y,
            "rgba(219,206,255,.25)",
            0.8,
          ),
        );
        [a, b, c].forEach((p, i) =>
          line(p.x, p.y, inset[i].x, inset[i].y, "rgba(235,226,255,.55)"),
        );
      });
      for (let i = 0; i < 45; i++) {
        const x = (Math.sin(i * 91.7) * 0.5 + 0.5) * width;
        const y =
          ((Math.cos(i * 37.3) * 0.5 + 0.5) * height + time * ((i % 3) + 1)) %
          height;
        const alpha = 0.15 + (Math.sin(time + i) * 0.5 + 0.5) * 0.3;
        ctx.fillStyle = `rgba(204,188,255,${alpha})`;
        ctx.beginPath();
        ctx.arc(x, y, i % 8 === 0 ? 1.3 : 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!motion.matches && visible && !document.hidden) {
        ticks++;
        frame = requestAnimationFrame(draw);
      }
    };
    const start = () => {
      cancelAnimationFrame(frame);
      draw();
    };
    const resize = () => {
      const box = canvas.getBoundingClientRect();
      width = box.width;
      height = box.height;
      const dpr = Math.min(devicePixelRatio || 1, 1.5);
      canvas.width = width * dpr;
      canvas.height = height * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      start();
    };
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointer = {
        x: (e.clientX - r.left) / r.width - 0.5,
        y: (e.clientY - r.top) / r.height - 0.5,
      };
    };
    const leave = () => {
      pointer = { x: 0, y: 0 };
    };
    const observer = new IntersectionObserver((entries) => {
      visible = entries[0].isIntersecting;
      start();
    });
    observer.observe(canvas);
    const sizeObserver = new ResizeObserver(resize);
    sizeObserver.observe(canvas);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    document.addEventListener("visibilitychange", start);
    motion.addEventListener("change", start);
    resize();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      sizeObserver.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
      document.removeEventListener("visibilitychange", start);
      motion.removeEventListener("change", start);
    };
  }, []);
  return (
    <div className="prism-scene">
      <canvas ref={ref} aria-hidden="true" />
      <div className="prism-coordinate top">
        REFRACTING POSSIBILITIES <span>↗</span>
      </div>
      <div className="prism-coordinate bottom">
        <span className="tiny-cross">+</span> ONE IDEA. INFINITE DIRECTIONS.
      </div>
      <div className="prism-orbit-label">
        λ <span>THE PRISM EFFECT</span>
      </div>
    </div>
  );
}
