import { useEffect, useRef } from 'react';

type ParticleKind = 'spark' | 'star' | 'mote' | 'smoke';

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  angle: number;
  spin: number;
  seed: number;
  kind: ParticleKind;
  rgb: string;
  alpha: number;
}

interface RingBurst {
  x: number;
  y: number;
  age: number;
  maxAge: number;
  maxRadius: number;
}

interface TrailPoint {
  x: number;
  y: number;
  age: number;
}

// Custom cropped wand asset: 728x780, tip located at (724, 2)
const WAND_WIDTH = 112;
const WAND_HEIGHT = 120;
const TIP_OFFSET_X = (724 / 728) * WAND_WIDTH; // ~111.38px (top-right tip)
const TIP_OFFSET_Y = (2 / 780) * WAND_HEIGHT; // ~0.31px

const SPARK_COLORS = ['255,232,140', '214,168,79', '255,248,220'];
const MOTE_COLORS = ['0,217,255', '112,64,232', '168,85,247', '96,165,250'];
const STAR_COLORS = ['253,224,71', '125,211,252', '233,213,255'];
const SMOKE_COLORS = ['147,95,235', '214,168,79', '56,189,248'];

function drawFourPointStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  angle: number,
  rgb: string,
  alpha: number
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = `rgba(${rgb},${alpha.toFixed(3)})`;
  ctx.beginPath();
  const inner = radius * 0.24;
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? radius : inner;
    const a = (i * Math.PI) / 4;
    if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = `rgba(255,255,255,${Math.min(1, alpha * 1.1).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(0, 0, Math.max(0.8, radius * 0.22), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export default function WandCanvas({
  touchOnly,
  onLowFpsDisable,
}: {
  touchOnly: boolean;
  onLowFpsDisable: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const wandImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wandImg = wandImgRef.current;
    if (!canvas || !wandImg) return;
    const ctx = canvas.getContext('2d', { alpha: true });
    if (!ctx) return;

    let vw = window.innerWidth;
    let vh = window.innerHeight;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resizeCanvas = () => {
      vw = window.innerWidth;
      vh = window.innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(1, Math.floor(vw * dpr));
      canvas.height = Math.max(1, Math.floor(vh * dpr));
      canvas.style.width = `${vw}px`;
      canvas.style.height = `${vh}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeCanvas();

    // Object pool (zero GC churn)
    const HARD_MAX = 280;
    const isLowHardware = (navigator.hardwareConcurrency || 4) <= 2;
    let maxParticles = isLowHardware ? 130 : HARD_MAX;
    const pool: Particle[] = Array.from({ length: HARD_MAX }, () => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      life: 0,
      maxLife: 1,
      size: 2,
      angle: 0,
      spin: 0,
      seed: Math.random() * 10,
      kind: 'spark',
      rgb: SPARK_COLORS[0],
      alpha: 0,
    }));
    let cursor = 0;

    const TRAIL_MAX = 20;
    const trail: TrailPoint[] = [];
    const rings: RingBurst[] = [];

    const spawn = (
      x: number,
      y: number,
      vx: number,
      vy: number,
      kind: ParticleKind,
      life: number,
      size: number,
      alpha = 1
    ) => {
      const p = pool[cursor % maxParticles];
      cursor = (cursor + 1) % maxParticles;
      p.x = x;
      p.y = y;
      p.vx = vx;
      p.vy = vy;
      p.kind = kind;
      p.life = life;
      p.maxLife = life;
      p.size = size;
      p.angle = Math.random() * Math.PI * 2;
      p.spin = (Math.random() - 0.5) * 4.5;
      p.seed = Math.random() * 12;
      p.alpha = alpha;

      const palette =
        kind === 'spark'
          ? SPARK_COLORS
          : kind === 'star'
            ? STAR_COLORS
            : kind === 'smoke'
              ? SMOKE_COLORS
              : MOTE_COLORS;
      p.rgb = palette[Math.floor(Math.random() * palette.length)];
    };

    const emitExplosion = (x: number, y: number, isTouch: boolean) => {
      rings.push({ x, y, age: 0, maxAge: 0.48, maxRadius: isTouch ? 42 : 56 });
      if (rings.length > 8) rings.shift();

      const total = isTouch ? 18 : 30;
      for (let i = 0; i < total; i++) {
        const ang = (i / total) * Math.PI * 2 + (Math.random() - 0.5) * 0.35;
        const speed = 55 + Math.random() * 155;
        const kind: ParticleKind =
          i % 5 === 0 ? 'star' : i % 4 === 0 ? 'smoke' : i % 2 === 0 ? 'spark' : 'mote';
        const life =
          kind === 'smoke'
            ? 0.55 + Math.random() * 0.25
            : kind === 'star'
              ? 0.45 + Math.random() * 0.3
              : 0.36 + Math.random() * 0.28;
        const size =
          kind === 'smoke'
            ? 14 + Math.random() * 12
            : kind === 'star'
              ? 5 + Math.random() * 4.5
              : 2 + Math.random() * 2.5;
        spawn(
          x,
          y,
          Math.cos(ang) * speed,
          Math.sin(ang) * speed,
          kind,
          life,
          size,
          kind === 'smoke' ? 0.14 : 0.95
        );
      }
    };

    // Pointer & interaction state (pure mutable refs -> zero React re-renders)
    let pointerSeen = false;
    let targetX = vw * 0.5;
    let targetY = vh * 0.5;
    let curX = targetX;
    let curY = targetY;
    let prevX = targetX;
    let prevY = targetY;
    let rotDeg = 0;
    let velRot = 0;
    let lastMoveTime = 0;
    let lastTouchEmit = 0;
    let isPointerInside = true;
    let isTextInputHovered = false;
    let hoveredEl: HTMLElement | null = null;
    let hoveredKind: string | null = null;
    let clickFlash = 0;

    const updateTextCursorState = (target: EventTarget | null) => {
      const el = target as HTMLElement | null;
      const isText = Boolean(
        el?.closest('input:not([type="button"]):not([type="submit"]):not([type="checkbox"]):not([type="radio"]), textarea, select, [contenteditable="true"]')
      );
      if (isText !== isTextInputHovered) {
        isTextInputHovered = isText;
        if (isText) {
          document.documentElement.setAttribute('data-wand-text', 'true');
        } else {
          document.documentElement.removeAttribute('data-wand-text');
        }
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') {
        if (e.timeStamp - lastTouchEmit > 26) {
          lastTouchEmit = e.timeStamp;
          spawn(e.clientX, e.clientY, (Math.random() - 0.5) * 30, -25 - Math.random() * 25, 'spark', 0.45, 2.6, 0.85);
          spawn(e.clientX, e.clientY, (Math.random() - 0.5) * 20, -15, 'mote', 0.55, 3.2, 0.65);
        }
        return;
      }

      pointerSeen = true;
      isPointerInside = true;
      targetX = e.clientX;
      targetY = e.clientY;
      lastMoveTime = performance.now();
      updateTextCursorState(e.target);
      document.documentElement.setAttribute('data-wand-pointer', 'true');
    };

    const onPointerDown = (e: PointerEvent) => {
      const isTouch = e.pointerType === 'touch';
      if (!isTouch) {
        pointerSeen = true;
        isPointerInside = true;
        targetX = e.clientX;
        targetY = e.clientY;
        curX = e.clientX;
        curY = e.clientY;
        document.documentElement.setAttribute('data-wand-pointer', 'true');
      }
      clickFlash = 1;
      emitExplosion(e.clientX, e.clientY, isTouch);
    };

    const onPointerOver = (e: Event) => {
      updateTextCursorState(e.target);
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        'button, a, [role="button"], [data-magic], input[type="button"], input[type="submit"]'
      );
      if (!el) return;
      if (hoveredEl && hoveredEl !== el) {
        hoveredEl.removeAttribute('data-magic-hover');
      }
      hoveredEl = el;
      hoveredKind = el.getAttribute('data-magic') || 'button';
      el.setAttribute('data-magic-hover', 'true');
    };

    const onPointerOut = (e: Event) => {
      const el = (e.target as HTMLElement | null)?.closest<HTMLElement>(
        'button, a, [role="button"], [data-magic], input[type="button"], input[type="submit"]'
      );
      if (el && el === hoveredEl) {
        el.removeAttribute('data-magic-hover');
        hoveredEl = null;
        hoveredKind = null;
      }
    };

    const onPointerLeaveWindow = () => {
      isPointerInside = false;
      wandImg.style.opacity = '0';
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Tab') {
        document.documentElement.removeAttribute('data-wand-pointer');
        wandImg.style.opacity = '0';
      }
    };

    window.addEventListener('pointermove', onPointerMove, { passive: true });
    window.addEventListener('pointerdown', onPointerDown, { passive: true });
    document.addEventListener('pointerover', onPointerOver, { passive: true });
    document.addEventListener('pointerout', onPointerOut, { passive: true });
    document.addEventListener('mouseleave', onPointerLeaveWindow, { passive: true });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', resizeCanvas);

    // Animation loop + adaptive FPS guard
    let raf = 0;
    let lastT = performance.now();
    let fpsFrames = 0;
    let fpsStart = performance.now();
    let lowFpsStrikes = 0;

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      if (document.hidden) {
        lastT = now;
        return;
      }
      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;

      // FPS safeguard
      fpsFrames += 1;
      if (now - fpsStart >= 1500) {
        const fps = (fpsFrames * 1000) / (now - fpsStart);
        fpsFrames = 0;
        fpsStart = now;
        if (fps < 36) {
          lowFpsStrikes += 1;
          maxParticles = 110;
          if (lowFpsStrikes >= 4) {
            onLowFpsDisable();
            return;
          }
        } else {
          lowFpsStrikes = 0;
        }
      }

      // Responsive 1:1 tip tracking with zero perceived pointer lag
      prevX = curX;
      prevY = curY;
      const followRate = Math.min(1, dt * 52);
      curX += (targetX - curX) * followRate;
      curY += (targetY - curY) * followRate;

      const moveDx = curX - prevX;
      const moveDy = curY - prevY;
      const dist = Math.hypot(moveDx, moveDy);
      const speed = dist / dt;
      const isIdle = now - lastMoveTime > 95;

      // Natural physical rotation around the tip pivot
      const targetTilt = isIdle
        ? 0
        : Math.max(-14, Math.min(14, moveDx * 0.34 - moveDy * 0.14));
      const tiltSpring = (targetTilt - rotDeg) * 18;
      velRot = velRot * 0.74 + tiltSpring * dt;
      rotDeg += velRot;
      if (isIdle && Math.abs(rotDeg) < 0.08 && Math.abs(velRot) < 0.08) {
        rotDeg = 0;
        velRot = 0;
      }

      // Position wand DOM image cleanly on exact cursor hotspot
      const showWand = !touchOnly && pointerSeen && isPointerInside && !isTextInputHovered && document.documentElement.getAttribute('data-wand-pointer') === 'true';
      if (showWand) {
        wandImg.style.opacity = '1';
        wandImg.style.transform = `translate3d(${(curX - TIP_OFFSET_X).toFixed(2)}px, ${(curY - TIP_OFFSET_Y).toFixed(2)}px, 0) rotate(${rotDeg.toFixed(2)}deg)`;
      } else {
        wandImg.style.opacity = '0';
      }

      // Trail ribbon points
      if (showWand && dist > 0.6) {
        trail.unshift({ x: curX, y: curY, age: 0 });
        if (trail.length > TRAIL_MAX) trail.pop();
      }
      for (let i = trail.length - 1; i >= 0; i--) {
        trail[i].age += dt * 4.2;
        if (trail[i].age >= 1) trail.splice(i, 1);
      }

      // Emit velocity-scaled magic trail from wand tip
      if (showWand && !isIdle && dist > 0.4) {
        const intensity = Math.min(7, Math.max(1, Math.floor(speed / 190) + 1));
        for (let i = 0; i < intensity; i++) {
          const frac = i / intensity;
          const sx = prevX + moveDx * frac + (Math.random() - 0.5) * 3;
          const sy = prevY + moveDy * frac + (Math.random() - 0.5) * 3;
          const backVx = -moveDx * 4.5 + (Math.random() - 0.5) * 38;
          const backVy = -moveDy * 4.5 + (Math.random() - 0.5) * 38 - 10;

          const roll = Math.random();
          if (roll < 0.44) {
            spawn(sx, sy, backVx, backVy, 'spark', 0.35 + Math.random() * 0.35, 1.5 + Math.random() * 2.2, 0.95);
          } else if (roll < 0.72) {
            spawn(sx, sy, backVx * 0.7, backVy * 0.7 - 12, 'mote', 0.5 + Math.random() * 0.45, 2 + Math.random() * 2.4, 0.78);
          } else if (roll < 0.88) {
            spawn(sx, sy, backVx * 0.5, backVy * 0.5, 'star', 0.42 + Math.random() * 0.32, 3.8 + Math.random() * 3.5, 0.9);
          } else {
            spawn(sx, sy, backVx * 0.28, backVy * 0.28 - 14, 'smoke', 0.55 + Math.random() * 0.35, 11 + Math.random() * 10, 0.11);
          }
        }
      } else if (showWand && hoveredKind && Math.random() < 0.28) {
        const ang = now * 0.006 + Math.random() * 1.4;
        const orbitR = 6 + Math.random() * 8;
        spawn(
          curX + Math.cos(ang) * orbitR,
          curY + Math.sin(ang) * orbitR,
          -Math.sin(ang) * 14,
          Math.cos(ang) * 14 - 8,
          Math.random() < 0.35 ? 'star' : 'mote',
          0.42,
          hoveredKind === 'coin' ? 4.2 : 3.2,
          0.75
        );
      }

      // Clear & Draw Particle Overlay
      ctx.clearRect(0, 0, vw, vh);
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';

      // Soft Glowing Light Ribbon
      if (trail.length >= 2) {
        for (let i = 0; i < trail.length - 1; i++) {
          const p0 = trail[i];
          const p1 = trail[i + 1];
          const tAlpha = Math.max(0, 1 - p0.age) * (1 - i / trail.length);
          if (tAlpha <= 0.01) continue;

          ctx.strokeStyle = `rgba(112, 64, 232, ${(tAlpha * 0.26).toFixed(3)})`;
          ctx.lineWidth = Math.max(1.5, (1 - i / trail.length) * 9);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();

          ctx.strokeStyle = `rgba(253, 224, 115, ${(tAlpha * 0.45).toFixed(3)})`;
          ctx.lineWidth = Math.max(0.8, (1 - i / trail.length) * 3.2);
          ctx.beginPath();
          ctx.moveTo(p0.x, p0.y);
          ctx.lineTo(p1.x, p1.y);
          ctx.stroke();
        }
      }

      // Tip Glow Halo (brighter on movement, click, or hover)
      clickFlash = Math.max(0, clickFlash - dt * 4.5);
      if (showWand) {
        const hoverMult = hoveredKind ? 1.4 : 1;
        const speedMult = isIdle ? 0.65 : Math.min(1.45, 0.9 + speed / 1400);
        const haloRadius = (16 + clickFlash * 16) * hoverMult * speedMult;
        const haloAlpha = (0.34 + clickFlash * 0.38) * (hoveredKind ? 1.25 : 1);
        const grad = ctx.createRadialGradient(curX, curY, 0.5, curX, curY, haloRadius);
        grad.addColorStop(0, `rgba(255, 250, 224, ${Math.min(0.95, haloAlpha + 0.25).toFixed(3)})`);
        grad.addColorStop(
          0.35,
          hoveredKind === 'portal' || hoveredKind === 'card'
            ? `rgba(0, 217, 255, ${(haloAlpha * 0.72).toFixed(3)})`
            : `rgba(214, 168, 79, ${(haloAlpha * 0.72).toFixed(3)})`
        );
        grad.addColorStop(0.75, `rgba(112, 64, 232, ${(haloAlpha * 0.26).toFixed(3)})`);
        grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(curX, curY, haloRadius, 0, Math.PI * 2);
        ctx.fill();
      }

      // Click Shockwave Rings
      for (let i = rings.length - 1; i >= 0; i--) {
        const r = rings[i];
        r.age += dt;
        if (r.age >= r.maxAge) {
          rings.splice(i, 1);
          continue;
        }
        const prog = r.age / r.maxAge;
        const ease = 1 - Math.pow(1 - prog, 3);
        const radius = 6 + ease * r.maxRadius;
        const ringAlpha = (1 - prog) * 0.68;

        ctx.strokeStyle = `rgba(253, 224, 115, ${ringAlpha.toFixed(3)})`;
        ctx.lineWidth = Math.max(0.8, (1 - prog) * 2.6);
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.strokeStyle = `rgba(0, 217, 255, ${(ringAlpha * 0.55).toFixed(3)})`;
        ctx.lineWidth = Math.max(0.6, (1 - prog) * 1.6);
        ctx.beginPath();
        ctx.arc(r.x, r.y, radius * 0.74, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Particle Pool Update + Render
      for (let i = 0; i < HARD_MAX; i++) {
        const p = pool[i];
        if (p.life <= 0 || i >= maxParticles) continue;

        p.life -= dt;
        if (p.life <= 0) continue;

        // Subtle organic turbulence & drag
        const drag = p.kind === 'smoke' ? 0.94 : 0.97;
        p.vx = p.vx * drag + Math.sin(now * 0.005 + p.seed) * 6 * dt;
        p.vy = p.vy * drag + (p.kind === 'smoke' ? -18 : 16) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.angle += p.spin * dt;

        const ratio = Math.max(0, p.life / p.maxLife);
        const fade = ratio < 0.25 ? ratio / 0.25 : ratio > 0.85 ? (1 - ratio) / 0.15 : 1;
        const a = p.alpha * fade * ratio;
        if (a <= 0.005) continue;

        if (p.kind === 'smoke') {
          const r = p.size * (1 + (1 - ratio) * 0.9);
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r);
          g.addColorStop(0, `rgba(${p.rgb},${a.toFixed(3)})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r, 0, Math.PI * 2);
          ctx.fill();
        } else if (p.kind === 'star') {
          const twinkle = 0.72 + 0.28 * Math.sin(now * 0.022 + p.seed);
          drawFourPointStar(ctx, p.x, p.y, p.size * ratio, p.angle, p.rgb, a * twinkle);
        } else if (p.kind === 'spark') {
          const sx = p.x - p.vx * 0.032;
          const sy = p.y - p.vy * 0.032;
          ctx.strokeStyle = `rgba(${p.rgb},${a.toFixed(3)})`;
          ctx.lineWidth = Math.max(0.8, p.size * ratio);
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();

          ctx.fillStyle = `rgba(255,255,255,${Math.min(1, a * 1.15).toFixed(3)})`;
          ctx.beginPath();
          ctx.arc(p.x, p.y, Math.max(0.6, p.size * 0.45 * ratio), 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Soft glowing mote
          const r = Math.max(1.2, p.size * (0.55 + ratio * 0.55));
          const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 2.2);
          g.addColorStop(0, `rgba(255,255,255,${Math.min(1, a * 0.9).toFixed(3)})`);
          g.addColorStop(0.35, `rgba(${p.rgb},${a.toFixed(3)})`);
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(p.x, p.y, r * 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      ctx.restore();
    };

    raf = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('pointerover', onPointerOver);
      document.removeEventListener('pointerout', onPointerOut);
      document.removeEventListener('mouseleave', onPointerLeaveWindow);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', resizeCanvas);
      if (hoveredEl) hoveredEl.removeAttribute('data-magic-hover');
      document.documentElement.removeAttribute('data-wand-pointer');
      document.documentElement.removeAttribute('data-wand-text');
    };
  }, [touchOnly, onLowFpsDisable]);

  return (
    <div
      aria-hidden="true"
      style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 9999, overflow: 'hidden' }}
    >
      <canvas
        ref={canvasRef}
        style={{ position: 'fixed', inset: 0, width: '100%', height: '100%', pointerEvents: 'none' }}
      />
      <img
        ref={wandImgRef}
        src="/images/custom-wand.png"
        alt=""
        draggable={false}
        style={{
          position: 'fixed',
          left: 0,
          top: 0,
          width: `${WAND_WIDTH}px`,
          height: `${WAND_HEIGHT}px`,
          transformOrigin: `${TIP_OFFSET_X}px ${TIP_OFFSET_Y}px`,
          pointerEvents: 'none',
          opacity: 0,
          willChange: 'transform, opacity',
          filter: 'drop-shadow(0 6px 14px rgba(0, 0, 0, 0.65))',
          userSelect: 'none',
        }}
      />
    </div>
  );
}
