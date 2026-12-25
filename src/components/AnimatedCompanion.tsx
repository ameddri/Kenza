"use client";

import { useEffect, useRef } from "react";
import { portraitSrc, type SignatureLookId } from "@/lib/portrait";

type Landmark = { x: number; y: number };

type FaceMap = {
  leftEye: Landmark;
  rightEye: Landmark;
  mouth: Landmark;
  eyeW: number;
  eyeH: number;
  mouthW: number;
};

const FACES: Record<SignatureLookId, FaceMap> = {
  burgundy: {
    leftEye: { x: 0.376, y: 0.222 },
    rightEye: { x: 0.496, y: 0.210 },
    mouth: { x: 0.458, y: 0.334 },
    eyeW: 0.046,
    eyeH: 0.016,
    mouthW: 0.052,
  },
  black: {
    leftEye: { x: 0.455, y: 0.248 },
    rightEye: { x: 0.575, y: 0.236 },
    mouth: { x: 0.522, y: 0.330 },
    eyeW: 0.05,
    eyeH: 0.016,
    mouthW: 0.056,
  },
  arabian: {
    leftEye: { x: 0.412, y: 0.248 },
    rightEye: { x: 0.530, y: 0.236 },
    mouth: { x: 0.478, y: 0.338 },
    eyeW: 0.048,
    eyeH: 0.016,
    mouthW: 0.054,
  },
};

function faceFor(look?: string | null): FaceMap {
  if (look === "black" || look === "arabian" || look === "burgundy") return FACES[look];
  return FACES.burgundy;
}

function blinkAmount(now: number, blinkStarted: number): number {
  if (now < blinkStarted) return 0;
  const elapsed = now - blinkStarted;
  if (elapsed > 160) return 0;
  if (elapsed < 70) return elapsed / 70;
  return 1 - (elapsed - 70) / 90;
}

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
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const image = new Image();
    image.decoding = "async";
    image.src = portraitSrc(look);
    let frame = 0;
    let running = true;
    let nextBlink = performance.now() + 900 + Math.random() * 700;
    let blinkStarted = 0;
    let skin = "rgb(168, 112, 82)";
    let lip = "rgb(168, 92, 86)";
    let mouthDark = "rgb(62, 28, 28)";
    let sampled = false;

    let lastWidth = 0;
    let lastHeight = 0;
    const resize = () => {
      const parent = canvas.parentElement;
      const width = Math.max(1, parent?.clientWidth || canvas.clientWidth || window.innerWidth);
      const height = Math.max(1, parent?.clientHeight || canvas.clientHeight || Math.round(window.innerHeight * 0.82));
      if (width === lastWidth && height === lastHeight && canvas.width > 1 && canvas.height > 1) return;
      lastWidth = width;
      lastHeight = height;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    const sampleColors = () => {
      if (!image.naturalWidth) return;
      const probe = document.createElement("canvas");
      probe.width = image.naturalWidth;
      probe.height = image.naturalHeight;
      const probeCtx = probe.getContext("2d");
      if (!probeCtx) return;
      try {
        probeCtx.drawImage(image, 0, 0);
      } catch {
        sampled = true;
        return;
      }
      const face = faceFor(look);
      const read = (x: number, y: number) => {
        const px = Math.max(0, Math.min(probe.width - 1, Math.round(x * probe.width)));
        const py = Math.max(0, Math.min(probe.height - 1, Math.round(y * probe.height)));
        try {
          const data = probeCtx.getImageData(px, py, 1, 1).data;
          return { css: `rgb(${data[0]}, ${data[1]}, ${data[2]})`, light: data[0] + data[1] + data[2] };
        } catch {
          return { css: "rgb(176, 118, 86)", light: 380 };
        }
      };
      const cheek = [
        read(face.leftEye.x - 0.02, face.leftEye.y + 0.055),
        read(face.rightEye.x + 0.02, face.rightEye.y + 0.055),
        read(face.mouth.x, face.mouth.y + 0.045),
      ].sort((a, b) => b.light - a.light)[0];
      skin = cheek.light > 180 ? cheek.css : "rgb(176, 118, 86)";
      lip = read(face.mouth.x, face.mouth.y).css;
      mouthDark = "rgb(72, 32, 30)";
      sampled = true;
    };

    const draw = (now: number) => {
      if (!running) return;
      try {
      resize();
      const width = lastWidth || canvas.clientWidth;
      const height = lastHeight || canvas.clientHeight;
      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = "#090807";
      ctx.fillRect(0, 0, width, height);

      if ((image.complete || image.naturalWidth) && image.naturalWidth) {
        if (!sampled) sampleColors();
        const scale = Math.max(width / image.naturalWidth, height / image.naturalHeight);
        const drawW = image.naturalWidth * scale;
        const drawH = image.naturalHeight * scale;
        const dx = (width - drawW) / 2;
        const faceFocus = 0.3;
        let dy = height * 0.34 - faceFocus * drawH;
        dy = Math.min(0, Math.max(height - drawH, dy));
        const t = now / 1000;
        const breathe = 1.02 + Math.sin(t * 1.35) * 0.028;
        const sway = Math.sin(t * 0.7) * 0.038;
        const bob = Math.sin(t * 1.35) * 16;
        const drift = Math.sin(t * 0.55) * 12;

        ctx.save();
        ctx.translate(width / 2 + drift, height / 2 + bob);
        ctx.rotate(sway);
        ctx.scale(breathe, breathe);
        ctx.translate(-width / 2, -height / 2);
        ctx.drawImage(image, dx, dy, drawW, drawH);

        const face = faceFor(look);
        const map = (point: Landmark) => ({
          x: dx + point.x * drawW,
          y: dy + point.y * drawH,
        });
        const left = map(face.leftEye);
        const right = map(face.rightEye);
        const mouth = map(face.mouth);
        const eyeW = face.eyeW * drawW;
        const eyeH = face.eyeH * drawH;
        const mouthW = face.mouthW * drawW;

        if (now >= nextBlink && blinkStarted === 0) blinkStarted = now;
        const lids = blinkAmount(now, blinkStarted);
        if (blinkStarted && now - blinkStarted > 170) {
          blinkStarted = 0;
          nextBlink = now + 2500 + Math.random() * 2000;
        }
        if (lids > 0.02) {
          ctx.fillStyle = skin;
          for (const eye of [left, right]) {
            ctx.beginPath();
            ctx.ellipse(eye.x, eye.y, eyeW * 1.05, eyeH * (0.45 + lids * 1.25), 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.strokeStyle = "rgba(40, 24, 18, 0.55)";
            ctx.lineWidth = 1.2;
            ctx.beginPath();
            ctx.moveTo(eye.x - eyeW, eye.y);
            ctx.quadraticCurveTo(eye.x, eye.y + eyeH * lids * 0.8, eye.x + eyeW, eye.y);
            ctx.stroke();
          }
        }

        let open = 0;
        const energy = amplitudeRef.current();
        const synthSpeaking = typeof window !== "undefined" && Boolean(window.speechSynthesis?.speaking);
        if (speakingRef.current || synthSpeaking || energy > 0.04) {
          const cadence = 0.34 + Math.abs(Math.sin(t * 12.2)) * 0.46 + Math.abs(Math.sin(t * 18.6)) * 0.2;
          open = Math.min(1, energy > 0.04 ? Math.max(energy, cadence * 0.55) : cadence);
        }
        if (open > 0.04) {
          const openH = 3.2 + open * Math.max(11, drawH * 0.02);
          ctx.save();
          ctx.globalAlpha = 0.92;
          ctx.fillStyle = mouthDark;
          ctx.beginPath();
          ctx.ellipse(mouth.x, mouth.y + openH * 0.08, mouthW * 0.62, openH, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 0.72;
          ctx.fillStyle = lip;
          ctx.beginPath();
          ctx.ellipse(mouth.x, mouth.y - openH * 0.42, mouthW * 0.78, Math.max(1.6, openH * 0.22), 0, Math.PI, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.ellipse(mouth.x, mouth.y + openH * 0.62, mouthW * 0.7, Math.max(1.8, openH * 0.26), 0, 0, Math.PI);
          ctx.fill();
          ctx.restore();
        }
        ctx.restore();
      }
      } catch {
        // Keep the call portrait alive even if one frame fails on mobile Chrome.
      }

      frame = window.requestAnimationFrame(draw);
    };

    resize();
    const observer = new ResizeObserver(resize);
    if (canvas.parentElement) observer.observe(canvas.parentElement);
    image.onload = () => {
      sampled = false;
    };
    image.onerror = () => {
      sampled = true;
    };
    if (image.complete && image.naturalWidth) sampled = false;
    frame = window.requestAnimationFrame(draw);

    return () => {
      running = false;
      window.cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [look]);

  return <canvas ref={canvasRef} className="parlor-call-canvas" role="img" aria-label={alt} />;
}
