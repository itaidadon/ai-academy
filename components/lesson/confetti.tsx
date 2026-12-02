"use client";

import * as React from "react";

/** True when the learner asked for less motion: the OS setting, or (from #21) <html data-motion="reduce">. */
export function wantsLessMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.motion === "reduce";
}

type Bit = { x: number; y: number; vx: number; vy: number; r: number; rot: number; vr: number; color: string; w: number; h: number };
const MS = 1500;

/**
 * A short confetti burst (about 1.5 s) in the brand colours, drawn on a canvas behind the lesson-end
 * sheet. Decorative: aria-hidden, no pointer events, no sound, no outside files. Not drawn at all
 * with reduced motion. `big` (a badge was earned) throws about twice as many pieces.
 */
export function Confetti({ run, big }: { run: number; big: boolean }) {
  const ref = React.useRef<HTMLCanvasElement>(null);

  React.useEffect(() => {
    if (!run || wantsLessMotion()) return;
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const show = (on: boolean) => {
      canvas.hidden = !on;
      canvas.dataset.confetti = on ? "on" : "off";
    };
    show(true);
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = window.innerWidth;
    const H = window.innerHeight;
    canvas.width = W * dpr;
    canvas.height = H * dpr;
    ctx.scale(dpr, dpr);
    const css = getComputedStyle(document.documentElement);
    const colors = ["--primary", "--gold", "--streak", "--xp"].map((v) => css.getPropertyValue(v).trim() || "#3CD6BA");
    const n = big ? 160 : 80;
    canvas.dataset.pieces = String(n);
    const bits: Bit[] = Array.from({ length: n }, (_, i) => {
      const a = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI * 1.1;
      const sp = (big ? 9 : 7) * (0.55 + Math.random() * 0.6);
      return {
        x: W / 2 + (Math.random() - 0.5) * 80,
        y: H * 0.45,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp,
        r: 0,
        rot: Math.random() * Math.PI,
        vr: (Math.random() - 0.5) * 0.3,
        color: colors[i % colors.length],
        w: 6 + Math.random() * 4,
        h: 3 + Math.random() * 3,
      };
    });
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const t = now - start;
      ctx.clearRect(0, 0, W, H);
      const fade = t > MS - 400 ? Math.max(0, (MS - t) / 400) : 1;
      for (const b of bits) {
        b.vy += 0.22;
        b.vx *= 0.99;
        b.x += b.vx;
        b.y += b.vy;
        b.rot += b.vr;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(b.x, b.y);
        ctx.rotate(b.rot);
        ctx.fillStyle = b.color;
        ctx.fillRect(-b.w / 2, -b.h / 2, b.w, b.h);
        ctx.restore();
      }
      if (t < MS) raf = requestAnimationFrame(tick);
      else {
        ctx.clearRect(0, 0, W, H);
        show(false);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      show(false);
    };
  }, [run, big]);

  return <canvas ref={ref} aria-hidden="true" hidden data-confetti="off" className="pointer-events-none absolute inset-0 z-0 h-full w-full" />;
}
