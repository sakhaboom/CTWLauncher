import { useEffect, useRef, useState } from "react";

const REVEAL_AT = 4140;
const END_AT = 5080;
const SKIP_END_AT = 660;
const SOUND_VOLUME = 0.88;
const GRID = 46;

type MosaicBlock = {
  fx: number;
  fy: number;
  sx: number;
  sy: number;
  size: number;
  delay: number;
  duration: number;
  r: number;
  g: number;
  b: number;
  alpha: number;
  phase: number;
};

type Ember = {
  x: number;
  y: number;
  size: number;
  speed: number;
  drift: number;
  phase: number;
  alpha: number;
};

type IntroProps = {
  onReveal: () => void;
  onDone: () => void;
};

const clamp255 = (value: number) => Math.max(0, Math.min(255, Math.round(value)));

function easeOutCubic(value: number): number {
  return 1 - Math.pow(1 - value, 3);
}

function easeOutQuart(value: number): number {
  return 1 - Math.pow(1 - value, 4);
}

/**
 * «Ember Gate»: пиксельная мозаика собирается из искр под звук,
 * на втором акценте вспыхивает, а затем рассыпается и открывает лаунчер.
 * Звук синхронизирован с ключевыми вспышками (0.30 c и 1.98 c).
 */
export default function CinematicIntro({ onReveal, onDone }: IntroProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const audioRef = useRef<HTMLAudioElement>(null);
  const [leaving, setLeaving] = useState(false);
  const skipRef = useRef(false);
  const timersRef = useRef<number[]>([]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio) {
      audio.volume = SOUND_VOLUME;
      audio.currentTime = 0;
      const played = audio.play();
      if (played && typeof played.catch === "function") {
        played.catch(() => {
          // If autoplay is blocked by an unusual environment, the visual
          // sequence still runs; the next click/keypress will be handled by
          // Electron's autoplay-policy switch in normal installations.
        });
      }
    }

    const clearTimers = () => {
      for (const timer of timersRef.current) window.clearTimeout(timer);
      timersRef.current = [];
    };

    const skip = () => {
      if (skipRef.current) return;
      skipRef.current = true;
      clearTimers();
      audio?.pause();
      setLeaving(true);
      onReveal();
      timersRef.current.push(
        window.setTimeout(() => {
          onDone();
        }, SKIP_END_AT)
      );
    };

    timersRef.current.push(
      window.setTimeout(() => {
        if (skipRef.current) return;
        setLeaving(true);
        onReveal();
      }, REVEAL_AT)
    );
    timersRef.current.push(
      window.setTimeout(() => {
        if (skipRef.current) return;
        skipRef.current = true;
        onDone();
      }, END_AT)
    );

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        skip();
      }
    };
    window.addEventListener("keydown", onKeyDown);

    return () => {
      clearTimers();
      window.removeEventListener("keydown", onKeyDown);
      audio?.pause();
    };
    // The sequence runs once per mounted intro; callbacks are stable enough
    // for this one-shot overlay and must not restart timers on parent updates.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;

    const startedAt = performance.now();
    const image = new Image();
    let blocks: MosaicBlock[] = [];
    let embers: Ember[] = [];
    let width = 0;
    let height = 0;
    let dpr = 1;
    let raf = 0;
    let cancelled = false;

    const buildEmbers = () => {
      embers = [];
      const count = Math.min(90, Math.max(35, Math.round((width * height) / 19000)));
      for (let i = 0; i < count; i++) {
        embers.push({
          x: Math.random() * width,
          y: Math.random() * height,
          size: 1 + Math.floor(Math.random() * 3),
          speed: 0.012 + Math.random() * 0.04,
          drift: 0.35 + Math.random() * 1.5,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.16 + Math.random() * 0.44,
        });
      }
    };

    const buildBlocks = () => {
      if (!image.naturalWidth || !image.naturalHeight) return;

      const logoSize = Math.min(width * 0.44, height * 0.44, 360);
      const pixel = logoSize / GRID;
      const gap = Math.max(0.55, pixel * 0.1);
      const originX = (width - logoSize) / 2;
      const centerY = height * 0.39;
      const originY = centerY - logoSize / 2;
      const sample = document.createElement("canvas");
      sample.width = GRID;
      sample.height = GRID;
      const sampleCtx = sample.getContext("2d", { willReadFrequently: true });
      if (!sampleCtx) return;
      sampleCtx.imageSmoothingEnabled = true;
      sampleCtx.drawImage(image, 0, 0, GRID, GRID);
      const pixels = sampleCtx.getImageData(0, 0, GRID, GRID).data;

      const next: MosaicBlock[] = [];
      const half = GRID / 2;
      for (let gy = 0; gy < GRID; gy++) {
        for (let gx = 0; gx < GRID; gx++) {
          const index = (gy * GRID + gx) * 4;
          const alpha = pixels[index + 3];
          if (alpha < 48) continue;

          const red = pixels[index];
          const green = pixels[index + 1];
          const blue = pixels[index + 2];
          // Warm the grey/blue CTW cube into ember gold while keeping its
          // shading and the white CTW letters readable.
          const warmR = clamp255(red * 1.07 + 8);
          const warmG = clamp255(green * 0.95 + 2);
          const warmB = clamp255(blue * 0.78);

          const dx = gx + 0.5 - half;
          const dy = gy + 0.5 - half;
          const distance = Math.min(1, Math.hypot(dx, dy) / (half * Math.SQRT2));
          const angle = Math.random() * Math.PI * 2;
          const radius = Math.max(width, height) * (0.42 + Math.random() * 0.42);

          next.push({
            fx: originX + gx * pixel,
            fy: originY + gy * pixel,
            sx: width / 2 + Math.cos(angle) * radius,
            sy: centerY + Math.sin(angle) * radius * 0.66,
            size: pixel - gap,
            delay: 250 + distance * 650 + Math.random() * 225,
            duration: 520 + Math.random() * 230,
            r: warmR,
            g: warmG,
            b: warmB,
            alpha: alpha / 255,
            phase: Math.random() * Math.PI * 2,
          });
        }
      }
      blocks = next;
    };

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildEmbers();
      buildBlocks();
    };

    const drawPixelRing = (
      now: number,
      start: number,
      strength: number,
      centerY: number,
      logoSize: number
    ) => {
      const progress = (now - start) / 900;
      if (progress <= 0 || progress >= 1) return;
      const radius = logoSize * (0.31 + progress * 1.18);
      const points = Math.max(34, Math.round(radius * 0.42));
      const alpha = Math.pow(1 - progress, 2) * 0.72 * strength;
      const dot = 1.7 + (1 - progress) * 2.2;
      ctx.fillStyle = `rgba(255, 179, 99, ${alpha.toFixed(3)})`;
      for (let i = 0; i < points; i++) {
        const angle = (i / points) * Math.PI * 2 + progress * 0.35;
        const x = width / 2 + Math.cos(angle) * radius;
        const y = centerY + Math.sin(angle) * radius * 0.74;
        ctx.fillRect(Math.round(x - dot / 2), Math.round(y - dot / 2), Math.ceil(dot), Math.ceil(dot));
      }
    };

    const draw = (frameNow: number) => {
      if (cancelled) return;
      const now = frameNow - startedAt;
      ctx.clearRect(0, 0, width, height);

      const logoSize = Math.min(width * 0.44, height * 0.44, 360);
      const centerY = height * 0.39;
      const pulseOne = Math.exp(-Math.pow((now - 330) / 180, 2));
      const pulseTwo = Math.exp(-Math.pow((now - 1985) / 250, 2));
      const breathe = 0.5 + 0.5 * Math.sin(now * 0.0014);

      // Halo behind the pixel mosaic.
      const glow = ctx.createRadialGradient(
        width / 2,
        centerY,
        logoSize * 0.04,
        width / 2,
        centerY,
        logoSize * 1.26
      );
      const glowAlpha = 0.12 + pulseOne * 0.15 + pulseTwo * 0.33 + breathe * 0.035;
      glow.addColorStop(0, `rgba(255, 151, 58, ${glowAlpha.toFixed(3)})`);
      glow.addColorStop(0.38, `rgba(255, 112, 22, ${(glowAlpha * 0.48).toFixed(3)})`);
      glow.addColorStop(1, "rgba(255, 90, 0, 0)");
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, width, height);

      // Tiny square embers drifting upward through the whole frame.
      for (const ember of embers) {
        const y = ((ember.y - now * ember.speed) % height + height) % height;
        const x = ember.x + Math.sin(now * 0.0009 + ember.phase) * 14 * ember.drift;
        const flicker = 0.55 + 0.45 * Math.sin(now * 0.0023 + ember.phase);
        ctx.fillStyle = `rgba(255, 151, 68, ${(ember.alpha * flicker).toFixed(3)})`;
        ctx.fillRect(Math.round(x), Math.round(y), ember.size, ember.size);
      }

      drawPixelRing(now, 270, 0.9, centerY, logoSize);
      drawPixelRing(now, 1900, 1.32, centerY, logoSize);

      // The mosaic: each sampled logo pixel flies in from the dark and snaps
      // onto a slightly warm, glowing square grid.
      const leavingNow = Math.max(0, now - REVEAL_AT);
      for (const block of blocks) {
        const elapsed = now - block.delay;
        if (elapsed <= 0) continue;

        const linear = Math.min(1, elapsed / block.duration);
        const eased = Math.round(easeOutCubic(linear) * 32) / 32;
        const restingX = block.fx;
        const restingY = block.fy;
        let x = block.sx + (restingX - block.sx) * eased;
        let y = block.sy + (restingY - block.sy) * eased;
        let size = block.size * (0.22 + 0.78 * eased);
        let alpha = block.alpha * Math.min(1, 0.2 + linear * 1.12);

        if (linear >= 1) {
          y += Math.sin(now * 0.0019 + block.phase) * 0.65;
          const flash = 1 + pulseTwo * 0.3 * (0.6 + 0.4 * Math.sin(block.phase));
          x = restingX;
          y = block.fy + Math.sin(now * 0.0019 + block.phase) * 0.65;
          size = block.size * flash;
        }

        if (leavingNow > 0) {
          const exit = Math.min(1.2, leavingNow / 880);
          const dx = block.fx - width / 2;
          const dy = block.fy - centerY;
          const d = Math.hypot(dx, dy) || 1;
          x = block.fx + (dx / d) * exit * exit * logoSize * 1.45;
          y = block.fy + (dy / d) * exit * exit * logoSize * 1.45;
          alpha *= Math.max(0, 1 - exit * 1.05);
        }

        if (alpha <= 0.004 || linear <= 0) continue;
        ctx.globalAlpha = Math.min(1, alpha);
        ctx.fillStyle = `rgb(${block.r}, ${block.g}, ${block.b})`;
        ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(size)), Math.max(1, Math.round(size)));
      }
      ctx.globalAlpha = 1;

      // A thin warm scanline running across the logo on the second accent.
      if (now > 1910 && now < 3160) {
        const scan = (now - 1910) / 1250;
        const scanY = centerY - logoSize * 0.46 + easeOutQuart(scan) * logoSize * 0.92;
        const scanAlpha = Math.sin(Math.PI * Math.min(1, scan)) * 0.7;
        const scanGrad = ctx.createLinearGradient(width / 2 - logoSize * 0.7, 0, width / 2 + logoSize * 0.7, 0);
        scanGrad.addColorStop(0, "rgba(255, 210, 153, 0)");
        scanGrad.addColorStop(0.5, `rgba(255, 237, 208, ${scanAlpha.toFixed(3)})`);
        scanGrad.addColorStop(1, "rgba(255, 210, 153, 0)");
        ctx.fillStyle = scanGrad;
        ctx.fillRect(width / 2 - logoSize * 0.72, Math.round(scanY), logoSize * 1.44, 2);
      }

      raf = requestAnimationFrame(draw);
    };

    image.onload = () => {
      if (!cancelled) buildBlocks();
    };
    image.src = "./logo.png";
    resize();
    raf = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);

    return () => {
      cancelled = true;
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
    };
  }, []);

  // The click/Esc path is installed in the mount effect above; exposing the
  // button keeps the shortcut discoverable without changing the cinematic.
  return (
    <div
      className={`cinematic-intro${leaving ? " is-leaving" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-label="Заставка CTW"
    >
      <audio ref={audioRef} src="./intro.mp3" preload="auto" />
      <canvas ref={canvasRef} className="cinematic-intro__canvas" aria-hidden="true" />
      <div className="cinematic-intro__scanlines" aria-hidden="true" />
      <div className="cinematic-intro__vignette" aria-hidden="true" />
      <div className="cinematic-intro__flash cinematic-intro__flash--first" aria-hidden="true" />
      <div className="cinematic-intro__flash cinematic-intro__flash--second" aria-hidden="true" />
      <div className="cinematic-intro__flare" aria-hidden="true" />
      <div className="cinematic-intro__text">
        <p className="cinematic-intro__title">Create The World</p>
        <div className="cinematic-intro__rule" aria-hidden="true" />
        <p className="cinematic-intro__sub">Minecraft · Сезон 3 · твой мир ждёт</p>
      </div>
      <button
        type="button"
        className="cinematic-intro__skip"
        onClick={() => {
          // Dispatch Escape through the same handler installed in the effect
          // so audio, timers and parent reveal stay in sync.
          window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
        }}
      >
        Пропустить <span aria-hidden="true">Esc</span>
      </button>
    </div>
  );
}
