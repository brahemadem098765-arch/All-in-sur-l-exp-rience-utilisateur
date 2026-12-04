import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  angleToSegment,
  computeTargetStopAngle,
  weightedPick,
  type DestinySegment,
} from '@/lib/destinyWheel';
import {
  createInitialWheelPhysics,
  launchWheelPhysics,
  stepWheelPhysics,
  type WheelPhysicsState,
} from '@/lib/wheelPhysics';
import { playPegTick, playSuspensePulse, playWheelWhoosh } from '@/lib/sfx';
import type { Language } from '@/types';

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function sectorPath(
  cx: number,
  cy: number,
  rInner: number,
  rOuter: number,
  startDeg: number,
  endDeg: number
) {
  const p1 = polar(cx, cy, rOuter, startDeg);
  const p2 = polar(cx, cy, rOuter, endDeg);
  const p3 = polar(cx, cy, rInner, endDeg);
  const p4 = polar(cx, cy, rInner, startDeg);
  const large = endDeg - startDeg <= 180 ? '0' : '1';
  return [
    `M ${p1.x} ${p1.y}`,
    `A ${rOuter} ${rOuter} 0 ${large} 1 ${p2.x} ${p2.y}`,
    `L ${p3.x} ${p3.y}`,
    `A ${rInner} ${rInner} 0 ${large} 0 ${p4.x} ${p4.y}`,
    'Z',
  ].join(' ');
}

interface BurstParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  size: number;
  color: string;
}

export interface DestinyWheelProps {
  segments: DestinySegment[];
  lang: Language;
  magicEffects: boolean;
  reducedMotion: boolean;
  soundEnabled: boolean;
  hapticsEnabled?: boolean;
  ballMode: boolean;
  canSpin: boolean;
  spinning: boolean;
  winningSegmentId: string | null;
  onSpinStart: (predecided: DestinySegment) => boolean;
  onSpinComplete: (winner: DestinySegment) => void;
  rng?: () => number;
}

export function DestinyWheel({
  segments,
  lang,
  magicEffects,
  reducedMotion,
  soundEnabled,
  hapticsEnabled = false,
  ballMode,
  canSpin,
  spinning,
  winningSegmentId,
  onSpinStart,
  onSpinComplete,
  rng = Math.random,
}: DestinyWheelProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const rotorRef = useRef<SVGGElement | null>(null);
  const flapperRef = useRef<SVGGElement | null>(null);
  const ballRef = useRef<SVGGElement | null>(null);
  const ballCircleRef = useRef<SVGCircleElement | null>(null);
  const labelsGroupRef = useRef<SVGGElement | null>(null);
  const burstCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const physicsRef = useRef<WheelPhysicsState>(createInitialWheelPhysics(ballMode));
  const rafRef = useRef<number>(0);
  const activeSpinTargetRef = useRef<DestinySegment | null>(null);
  const spinResolvedRef = useRef<boolean>(true);
  const suspensePlayedRef = useRef<boolean>(false);
  const burstRef = useRef<BurstParticle[]>([]);
  const dragRef = useRef<{
    active: boolean;
    lastAngle: number;
    lastTime: number;
    angVel: number;
    movedDeg: number;
  }>({ active: false, lastAngle: 0, lastTime: 0, angVel: 0, movedDeg: 0 });

  const [hoveredSeg, setHoveredSeg] = useState<DestinySegment | null>(null);
  const [anticipationTick, setAnticipationTick] = useState(0);
  const [inAnticipation, setInAnticipation] = useState(false);

  const pegAngles = useMemo(() => segments.map((s) => s.startAngle), [segments]);
  const noAnimation = reducedMotion || !magicEffects;

  const applyTransforms = useCallback((state: WheelPhysicsState) => {
    if (rotorRef.current) {
      rotorRef.current.style.transform = `rotate(${state.angle.toFixed(2)}deg)`;
    }
    if (flapperRef.current) {
      flapperRef.current.style.transform = `rotate(${state.flapperAngle.toFixed(2)}deg)`;
    }
    if (ballRef.current && ballCircleRef.current) {
      ballRef.current.style.transform = `rotate(${state.ballAngle.toFixed(2)}deg)`;
      ballCircleRef.current.setAttribute('cy', String((250 - state.ballRadius).toFixed(1)));
    }
    if (labelsGroupRef.current) {
      // Motion blur illusion at high speed -> sharp when slow
      const speedBlur = Math.min(1, state.angularVelocity / 900);
      labelsGroupRef.current.style.opacity = String((1 - speedBlur * 0.42).toFixed(2));
    }
  }, []);

  const spawnCelebrationBurst = useCallback(() => {
    if (noAnimation) return;
    const pts: BurstParticle[] = [];
    const palette = ['#fde047', '#d6a84f', '#00d9ff', '#c084fc'];
    for (let i = 0; i < 32; i++) {
      const ang = (i / 32) * Math.PI * 2 + Math.random() * 0.25;
      const spd = 70 + Math.random() * 140;
      pts.push({
        x: 250,
        y: 86,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 30,
        life: 0.75 + Math.random() * 0.35,
        maxLife: 1.1,
        size: 2.5 + Math.random() * 3,
        color: palette[i % palette.length],
      });
    }
    burstRef.current = pts;
  }, [noAnimation]);

  const commitSpinOutcome = useCallback(() => {
    if (spinResolvedRef.current) return;
    spinResolvedRef.current = true;
    const target = activeSpinTargetRef.current;
    activeSpinTargetRef.current = null;
    setInAnticipation(false);
    if (!target) return;

    if (hapticsEnabled && typeof navigator !== 'undefined' && navigator.vibrate) {
      try {
        navigator.vibrate(35);
      } catch {
        // ignore unsupported vibration
      }
    }
    spawnCelebrationBurst();
    onSpinComplete(target);
  }, [hapticsEnabled, onSpinComplete, spawnCelebrationBurst]);

  const stopLoop = useCallback(() => {
    if (rafRef.current) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = 0;
    }
  }, []);

  const startLoop = useCallback(() => {
    stopLoop();
    let lastT = performance.now();
    let chaseClock = 0;

    const tick = (now: number) => {
      if (document.hidden) {
        lastT = now;
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
      lastT = now;

      const step = stepWheelPhysics(physicsRef.current, dt, pegAngles);
      applyTransforms(physicsRef.current);

      if (step.crossedPeg) {
        playPegTick(soundEnabled, step.speedRatio);
      }

      if (step.inAnticipation) {
        chaseClock += dt;
        if (!suspensePlayedRef.current) {
          suspensePlayedRef.current = true;
          playSuspensePulse(soundEnabled);
        }
        setInAnticipation(true);
        if (chaseClock >= 0.36) {
          chaseClock = 0;
          setAnticipationTick((t) => (t + 1) % 16);
        }
      }

      // Draw celebration burst overlay if active
      const cvs = burstCanvasRef.current;
      if (cvs) {
        const ctx = cvs.getContext('2d');
        if (ctx) {
          ctx.clearRect(0, 0, cvs.width, cvs.height);
          const list = burstRef.current;
          for (let i = list.length - 1; i >= 0; i--) {
            const p = list[i];
            p.life -= dt;
            if (p.life <= 0) {
              list.splice(i, 1);
              continue;
            }
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            p.vy += 120 * dt;
            ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
            ctx.fillStyle = p.color;
            ctx.beginPath();
            ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.globalAlpha = 1;
        }
      }

      if (step.finished && !spinResolvedRef.current) {
        // Snap exact final verification
        const finalSeg = angleToSegment(physicsRef.current.angle, segments);
        if (!activeSpinTargetRef.current) activeSpinTargetRef.current = finalSeg;
        commitSpinOutcome();
      }

      const stillAnimating =
        physicsRef.current.phase !== 'idle' && physicsRef.current.phase !== 'done';
      const flapperMoving =
        Math.abs(physicsRef.current.flapperAngle) > 0.25 ||
        Math.abs(physicsRef.current.flapperVelocity) > 1;
      const burstActive = burstRef.current.length > 0;

      if (stillAnimating || flapperMoving || burstActive) {
        rafRef.current = requestAnimationFrame(tick);
      } else {
        rafRef.current = 0;
      }
    };

    rafRef.current = requestAnimationFrame(tick);
  }, [applyTransforms, commitSpinOutcome, pegAngles, segments, soundEnabled, stopLoop]);

  // Triggered externally or by drag release
  const triggerWheelSpin = useCallback(
    (opts: { instant?: boolean; flickVelocity?: number } = {}) => {
      if (spinning || !canSpin || !spinResolvedRef.current) return;

      // 1. FAIRNESS FIRST: pick winner using pure weightedPick before animation starts
      const weights = segments.map((s) => s.weight);
      const { item: winner } = weightedPick(segments, weights, rng);

      if (!onSpinStart(winner)) return;

      activeSpinTargetRef.current = winner;
      spinResolvedRef.current = false;
      suspensePlayedRef.current = false;
      setHoveredSeg(null);

      const extraSpins = opts.flickVelocity
        ? Math.min(8, Math.max(4, Math.round(Math.abs(opts.flickVelocity) / 220)))
        : 5 + Math.floor(rng() * 2);
      const stopAngle = computeTargetStopAngle(winner, physicsRef.current.angle, extraSpins, rng);

      if (opts.instant || noAnimation) {
        physicsRef.current.angle = stopAngle;
        physicsRef.current.angularVelocity = 0;
        physicsRef.current.phase = 'done';
        physicsRef.current.flapperAngle = 0;
        physicsRef.current.ballAngle = 0;
        physicsRef.current.ballRadius = 172;
        applyTransforms(physicsRef.current);
        commitSpinOutcome();
        return;
      }

      playWheelWhoosh(soundEnabled);
      physicsRef.current = launchWheelPhysics(physicsRef.current, {
        targetAngle: stopAngle,
        initialVelocity: opts.flickVelocity
          ? Math.max(850, Math.min(1600, Math.abs(opts.flickVelocity)))
          : 960 + rng() * 280,
        durationSec: 4.3 + rng() * 1.2,
        overshootDeg: 2.1 + rng() * 1.6,
        ballMode,
      });
      startLoop();
    },
    [
      applyTransforms,
      ballMode,
      canSpin,
      commitSpinOutcome,
      noAnimation,
      onSpinStart,
      rng,
      segments,
      soundEnabled,
      spinning,
      startLoop,
    ]
  );

  // Clean up mid-spin unmount cleanly (cancel rAF and still grant decided result ONCE)
  useEffect(() => {
    return () => {
      stopLoop();
      if (!spinResolvedRef.current && activeSpinTargetRef.current) {
        commitSpinOutcome();
      }
    };
  }, [commitSpinOutcome, stopLoop]);

  // Listen to custom parent spin trigger events cleanly
  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;
    const onCustomSpin = (ev: Event) => {
      const detail = (ev as CustomEvent<{ instant?: boolean }>).detail;
      triggerWheelSpin({ instant: Boolean(detail?.instant) });
    };
    node.addEventListener('destiny-spin', onCustomSpin);
    return () => node.removeEventListener('destiny-spin', onCustomSpin);
  }, [triggerWheelSpin]);

  // Pointer drag-to-spin handlers
  const getPointerDeg = (clientX: number, clientY: number): number => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return 0;
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI;
  };

  const handlePointerDown = (e: React.PointerEvent<SVGSVGElement>) => {
    if (spinning || !canSpin || noAnimation) return;
    const deg = getPointerDeg(e.clientX, e.clientY);
    dragRef.current = {
      active: true,
      lastAngle: deg,
      lastTime: performance.now(),
      angVel: 0,
      movedDeg: 0,
    };
    physicsRef.current.isDragging = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!dragRef.current.active || spinning) return;
    const now = performance.now();
    const deg = getPointerDeg(e.clientX, e.clientY);
    let delta = deg - dragRef.current.lastAngle;
    if (delta > 180) delta -= 360;
    if (delta < -180) delta += 360;

    const dt = Math.max(0.008, (now - dragRef.current.lastTime) / 1000);
    dragRef.current.angVel = delta / dt;
    dragRef.current.lastAngle = deg;
    dragRef.current.lastTime = now;
    dragRef.current.movedDeg += Math.abs(delta);

    physicsRef.current.angle += delta;
    applyTransforms(physicsRef.current);
  };

  const handlePointerUp = () => {
    if (!dragRef.current.active) return;
    const flick = dragRef.current.angVel;
    const moved = dragRef.current.movedDeg;
    dragRef.current.active = false;
    physicsRef.current.isDragging = false;
    if (moved > 12 && Math.abs(flick) > 120 && canSpin && !spinning) {
      triggerWheelSpin({ flickVelocity: flick });
    }
  };

  const wheelLabel = lang === 'fr'
    ? `Roue du Destin à ${segments.length} segments`
    : `Wheel of Destiny with ${segments.length} segments`;

  return (
    <div
      ref={containerRef}
      data-destiny-wheel="true"
      style={{
        position: 'relative',
        width: 'min(460px, 100%)',
        aspectRatio: '1/1',
        margin: '0 auto',
        userSelect: 'none',
        touchAction: 'none',
      }}
    >
      {/* Celebration Particle Canvas */}
      <canvas
        ref={burstCanvasRef}
        width={500}
        height={500}
        aria-hidden="true"
        style={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          pointerEvents: 'none',
          zIndex: 8,
        }}
      />

      {/* Hover Segment Tooltip (visual only, text table handles screen readers) */}
      {hoveredSeg && !spinning && (
        <div
          aria-hidden="true"
          style={{
            position: 'absolute',
            left: '50%',
            bottom: '10px',
            transform: 'translateX(-50%)',
            zIndex: 9,
            background: 'rgba(9, 13, 28, 0.86)',
            backdropFilter: 'blur(10px)',
            border: '1px solid var(--nx-gold)',
            borderRadius: '999px',
            padding: '0.28rem 0.75rem',
            fontSize: '0.8rem',
            fontWeight: 700,
            color: '#fde047',
            whiteSpace: 'nowrap',
            pointerEvents: 'none',
          }}
        >
          {hoveredSeg.icon} {hoveredSeg.label[lang]} · {(hoveredSeg.probability * 100).toFixed(1)}%
        </div>
      )}

      <svg
        viewBox="0 0 500 500"
        role="img"
        aria-label={wheelLabel}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{
          width: '100%',
          height: '100%',
          cursor: spinning ? 'wait' : noAnimation ? 'default' : 'grab',
          filter: 'drop-shadow(0 20px 36px rgba(0, 0, 0, 0.65))',
        }}
      >
        <defs>
          <radialGradient id="destinyBrassRim" cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="52%" stopColor="#d6a84f" />
            <stop offset="88%" stopColor="#784f14" />
            <stop offset="100%" stopColor="#3a2307" />
          </radialGradient>
          <radialGradient id="destinyHubVelvet" cx="42%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#262e4d" />
            <stop offset="65%" stopColor="#10152b" />
            <stop offset="100%" stopColor="#070a15" />
          </radialGradient>
          <linearGradient id="destinyFixedGloss" x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stopColor="rgba(255, 255, 255, 0.22)" />
            <stop offset="38%" stopColor="rgba(255, 255, 255, 0.04)" />
            <stop offset="65%" stopColor="rgba(0, 0, 0, 0.0)" />
            <stop offset="100%" stopColor="rgba(0, 0, 0, 0.28)" />
          </linearGradient>
          <radialGradient id="destinyBallGrad" cx="32%" cy="28%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#f3e8cf" />
            <stop offset="100%" stopColor="#9d8553" />
          </radialGradient>
        </defs>

        {/* Outer Art-Deco Brass Rim & Studs */}
        <circle cx="250" cy="250" r="244" fill="url(#destinyBrassRim)" stroke="#fde68a" strokeWidth="2.5" />
        <circle cx="250" cy="250" r="224" fill="#090d1c" stroke="#b38224" strokeWidth="2.5" />

        {Array.from({ length: 16 }).map((_, idx) => {
          const pos = polar(250, 250, 234, idx * 22.5);
          const lit = inAnticipation && (idx === anticipationTick || idx === (anticipationTick + 8) % 16);
          return (
            <circle
              key={`stud-${idx}`}
              cx={pos.x}
              cy={pos.y}
              r={lit ? '5.2' : '3.6'}
              fill={lit ? '#00d9ff' : '#fff4bd'}
              stroke="#593a0b"
              strokeWidth="1"
            />
          );
        })}

        {/* Rotating Rotor Group */}
        <g ref={rotorRef} style={{ transformOrigin: '250px 250px' }}>
          {segments.map((seg) => {
            const isWin = winningSegmentId === seg.id && !spinning;
            const isHov = hoveredSeg?.id === seg.id && !spinning;
            const mid = (seg.startAngle + seg.endAngle) / 2;
            const lift = isWin ? 1.045 : isHov ? 1.03 : 1;

            return (
              <g
                key={seg.id}
                onPointerEnter={() => !spinning && setHoveredSeg(seg)}
                onPointerLeave={() => setHoveredSeg((cur) => (cur?.id === seg.id ? null : cur))}
                style={{
                  transformOrigin: '250px 250px',
                  transform: `scale(${lift})`,
                  transition: noAnimation ? 'none' : 'transform 0.18s ease',
                }}
              >
                <path
                  d={sectorPath(250, 250, 56, 218, seg.startAngle, seg.endAngle)}
                  fill={seg.colorHex}
                  stroke={isWin ? '#fde047' : '#e5c171'}
                  strokeWidth={isWin ? '3.5' : '1.6'}
                />
                {/* Star pocket recess near outer rim */}
                <circle
                  cx={polar(250, 250, 198, mid).x}
                  cy={polar(250, 250, 198, mid).y}
                  r="4.5"
                  fill="rgba(9, 13, 28, 0.55)"
                  stroke="rgba(253, 224, 71, 0.5)"
                  strokeWidth="1"
                />
              </g>
            );
          })}

          {/* Rotating Segment Icons & Short Labels (aria-hidden so SVG stays crisp and concise for a11y) */}
          <g ref={labelsGroupRef} aria-hidden="true">
            {segments.map((seg) => {
              const mid = (seg.startAngle + seg.endAngle) / 2;
              const iconPt = polar(250, 250, 162, mid);
              const txtPt = polar(250, 250, 118, mid);
              return (
                <g key={`lbl-${seg.id}`}>
                  <text
                    x={iconPt.x}
                    y={iconPt.y}
                    fontSize="20"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${mid}, ${iconPt.x}, ${iconPt.y})`}
                  >
                    {seg.icon}
                  </text>
                  <text
                    x={txtPt.x}
                    y={txtPt.y}
                    fill="#ffffff"
                    fontSize={seg.sweepAngle < 28 ? '9.5' : '11.5'}
                    fontWeight="800"
                    textAnchor="middle"
                    dominantBaseline="middle"
                    transform={`rotate(${mid + 90 > 180 ? mid - 90 : mid + 90}, ${txtPt.x}, ${txtPt.y})`}
                  >
                    {seg.shortLabel[lang]}
                  </text>
                </g>
              );
            })}
          </g>

          {/* Brass Boundary Pegs */}
          {pegAngles.map((deg, idx) => {
            const peg = polar(250, 250, 214, deg);
            return (
              <circle
                key={`peg-${idx}`}
                cx={peg.x}
                cy={peg.y}
                r="4.4"
                fill="#fde68a"
                stroke="#4a2e06"
                strokeWidth="1.2"
              />
            );
          })}
        </g>

        {/* Stationary Specular Light-Source Highlight Reflection */}
        <circle
          cx="250"
          cy="250"
          r="218"
          fill="url(#destinyFixedGloss)"
          pointerEvents="none"
        />

        {/* Optional Counter-Orbiting Ivory Ball */}
        {ballMode && (
          <g ref={ballRef} style={{ transformOrigin: '250px 250px', pointerEvents: 'none' }}>
            <circle
              ref={ballCircleRef}
              cx="250"
              cy="78"
              r="8.5"
              fill="url(#destinyBallGrad)"
              stroke="#fde047"
              strokeWidth="1.4"
            />
          </g>
        )}

        {/* Center Velvet Hub */}
        <circle cx="250" cy="250" r="56" fill="url(#destinyHubVelvet)" stroke="#d6a84f" strokeWidth="4" />
        <circle cx="250" cy="250" r="44" fill="none" stroke="rgba(0, 217, 255, 0.4)" strokeWidth="1.5" strokeDasharray="5 5" />
        <polygon points="250,224 257,243 276,250 257,257 250,276 243,257 224,250 243,243" fill="#fde047" />

        {/* Spring-Loaded Brass Flapper Pointer at 12 O'Clock */}
        <g ref={flapperRef} style={{ transformOrigin: '250px 14px', pointerEvents: 'none' }}>
          <polygon
            points="250,48 236,12 264,12"
            fill="#fde047"
            stroke="#5c3d0c"
            strokeWidth="2.2"
          />
          <circle cx="250" cy="14" r="6" fill="#d6a84f" stroke="#2d1a04" strokeWidth="1.5" />
        </g>
      </svg>
    </div>
  );
}
