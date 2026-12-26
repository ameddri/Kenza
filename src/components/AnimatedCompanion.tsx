"use client";

import { useEffect, useRef } from "react";
import { DEFAULT_LOOK, lookById, portraitHdSrc, type SignatureLookId } from "@/lib/portrait";

// The portrait itself is never redrawn. Life comes from slow camera movement, flickering
// light, drifting embers, and light that follows her voice.

type Flame = { x: number; y: number; r: number };

const IMAGE_RATIO = 864 / 1152;
const FOCUS_Y = 0.18;

// Candles and lanterns in each picture, as fractions of its width and height.
const FLAMES: Record<SignatureLookId, Flame[]> = {
  burgundy: [
    { x: 0.03, y: 0.508, r: 0.09 },
    { x: 0.04, y: 0.715, r: 0.12 },
    { x: 0.03, y: 0.905, r: 0.13 },
    { x: 0.93, y: 0.31, r: 0.07 },
  ],
  black: [
    { x: 0.022, y: 0.462, r: 0.1 },
    { x: 0.957, y: 0.538, r: 0.08 },
    { x: 0.012, y: 0.3, r: 0.06 },
  ],
  arabian: [
    { x: 0.03, y: 0.128, r: 0.14 },
    { x: 0.31, y: 0.095, r: 0.09 },
    { x: 0.66, y: 0.094, r: 0.1 },
    { x: 0.059, y: 0.548, r: 0.1 },
    { x: 0.15, y: 0.5, r: 0.1 },
    { x: 0.985, y: 0.485, r: 0.09 },
  ],
};

const EMBERS = Array.from({ length: 16 }, (_, i) => ({
  // Keep to the edges: over her face they look like spots.
  x: (i % 2 ? 0.88 : 0) + ((i * 0.618034) % 1) * 0.12,
  phase: (i * 0.381966) % 1,
  speed: 0.018 + ((i * 7) % 5) * 0.005,
  size: 0.8 + ((i * 3) % 4) * 0.45,
}));

const BARS = 21;

export function AnimatedCompanion({
  look,
  speaking,
  getAmplitude,
  alt,
}: {
  look?: string | null;
  speaking: boolean;
  getAmplitude: () => number;
  alt: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const speakingRef = useRef(speaking);
  const amplitudeRef = useRef(getAmplitude);
  speakingRef.current = speaking;
  amplitudeRef.current = getAmplitude;

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const flames = FLAMES[lookById(look ?? "")?.id ?? DEFAULT_LOOK];
    const still = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let width = 0;
    let height = 0;
    let level = 0;

    const resize = () => {
      width = canvas.clientWidth;
      height = canvas.clientHeight;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const voiceLevel = (t: number) => {
      const energy = amplitudeRef.current();
      if (energy > 0.04) return Math.min(1, energy);
      // The phone's own voice gives no loudness, so follow a speaking rhythm instead.
      if (speakingRef.current || window.speechSynthesis?.speaking) {
        return 0.35 + Math.abs(Math.sin(t * 5.1)) * 0.3 + Math.abs(Math.sin(t * 8.3)) * 0.2;
      }
      return 0;
    };

    const draw = (now: number) => {
      const t = still.matches ? 0 : now / 1000;
      level += (voiceLevel(now / 1000) - level) * 0.18;
      ctx.clearRect(0, 0, width, height);

      // Same maths as object-fit: cover, so each glow sits on its candle.
      const drawH = Math.max(height, width / IMAGE_RATIO);
      const drawW = drawH * IMAGE_RATIO;
      const dx = (width - drawW) / 2;
      const dy = (height - drawH) * FOCUS_Y;

      ctx.globalCompositeOperation = "lighter";
      flames.forEach((flame, i) => {
        const flicker = 0.5 + 0.22 * Math.sin(t * 5.3 + i * 2.1) + 0.16 * Math.sin(t * 9.7 + i * 4.7) + 0.12 * Math.sin(t * 2.1 + i);
        const x = dx + flame.x * drawW;
        const y = dy + flame.y * drawH;
        const r = flame.r * drawW * (1.1 + flicker * 0.5);
        const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
        glow.addColorStop(0, `rgba(255, 186, 92, ${0.34 * flicker})`);
        glow.addColorStop(1, "rgba(255, 140, 40, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      });

      if (!still.matches) {
        for (const ember of EMBERS) {
          const life = (ember.phase + t * ember.speed) % 1;
          const x = (ember.x + Math.sin(t * 0.4 + ember.phase * 9) * 0.02) * width;
          ctx.fillStyle = `rgba(255, 196, 120, ${0.55 * Math.sin(life * Math.PI)})`;
          ctx.beginPath();
          ctx.arc(x, height * (1 - life), ember.size, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      if (level > 0.02) {
        const rise = height * 0.3;
        const light = ctx.createLinearGradient(0, height, 0, height - rise);
        light.addColorStop(0, `rgba(230, 178, 104, ${0.42 * level})`);
        light.addColorStop(1, "rgba(230, 178, 104, 0)");
        ctx.fillStyle = light;
        ctx.fillRect(0, height - rise, width, rise);

        ctx.globalCompositeOperation = "source-over";
        ctx.fillStyle = `rgba(246, 220, 176, ${Math.min(0.95, level * 2.4)})`;
        const gap = 8;
        const base = height - 104;
        for (let i = 0; i < BARS; i += 1) {
          const fromMiddle = Math.abs(i - (BARS - 1) / 2) / (BARS / 2);
          const wave = 0.45 + 0.55 * Math.abs(Math.sin((still.matches ? 0 : now / 1000) * 7 + i * 0.9));
          const barH = 4 + 34 * level * wave * (1 - fromMiddle * 0.75);
          ctx.beginPath();
          ctx.roundRect(width / 2 + (i - (BARS - 1) / 2) * gap - 1.75, base - barH / 2, 3.5, barH, 1.75);
          ctx.fill();
        }
      }
      ctx.globalCompositeOperation = "source-over";
      frame = window.requestAnimationFrame(draw);
    };

    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    frame = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [look]);

  return (
    <div className="parlor-call-portrait">
      <div className="parlor-call-camera">
        <img src={portraitHdSrc(look)} alt={alt} draggable={false} />
      </div>
      <canvas ref={canvasRef} aria-hidden="true" />
    </div>
  );
}
