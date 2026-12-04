import { useEffect, useRef } from 'react';
import { EUROPEAN_WHEEL_ORDER, getEuroPocketColor } from '@/lib/europeanRoulette';
import { normalizeDeg } from '@/lib/destinyWheel';
import { playPegTick, playWheelWhoosh } from '@/lib/sfx';
import type { Language } from '@/types';

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = ((deg - 90) * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function describeRingSlice(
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

export interface EuropeanWheelAnimatedProps {
  spinTrigger: number;
  winningNumber: number | null;
  instant: boolean;
  spinning: boolean;
  noAnimation: boolean;
  soundEnabled: boolean;
  lang: Language;
  onSpinFinished: () => void;
}

const SLICE_37 = 360 / 37;

export function EuropeanWheelAnimated({
  spinTrigger,
  winningNumber,
  instant,
  spinning,
  noAnimation,
  soundEnabled,
  lang,
  onSpinFinished,
}: EuropeanWheelAnimatedProps) {
  const rotorRef = useRef<SVGGElement | null>(null);
  const ballGroupRef = useRef<SVGGElement | null>(null);
  const ballDotRef = useRef<SVGCircleElement | null>(null);
  const trailDotsRef = useRef<Array<SVGCircleElement | null>>([]);
  const rafRef = useRef<number>(0);
  const wheelAngleRef = useRef<number>(0);
  const resolvedRef = useRef<boolean>(true);
  const onFinishRef = useRef(onSpinFinished);
  onFinishRef.current = onSpinFinished;

  useEffect(() => {
    if (spinTrigger === 0 || winningNumber === null) return;

    const idx = EUROPEAN_WHEEL_ORDER.indexOf(winningNumber as never);
    const sectorDeg = idx >= 0 ? idx * SLICE_37 : 0;
    const desiredMod = normalizeDeg(360 - sectorDeg);
    const curMod = normalizeDeg(wheelAngleRef.current);
    let delta = desiredMod - curMod;
    if (delta <= 0) delta += 360;

    const startWheel = wheelAngleRef.current;
    const targetWheel = startWheel + 4 * 360 + delta;

    // Instant or reduced-motion snap
    if (instant || noAnimation) {
      wheelAngleRef.current = targetWheel;
      if (rotorRef.current) {
        rotorRef.current.style.transform = `rotate(${targetWheel.toFixed(2)}deg)`;
      }
      if (ballGroupRef.current && ballDotRef.current) {
        ballGroupRef.current.style.transform = 'rotate(0deg)';
        ballDotRef.current.setAttribute('cy', '99'); // pocket center r=151 => 250-151=99
      }
      trailDotsRef.current.forEach((dot) => dot?.setAttribute('opacity', '0'));
      resolvedRef.current = true;
      onFinishRef.current();
      return;
    }

    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    resolvedRef.current = false;
    playWheelWhoosh(soundEnabled);

    const DURATION = 4.2;
    const POCKET_R = 151; // center of inner pocket well (132..170)
    const RIM_R = 226;
    const startTime = performance.now();
    let lastTime = startTime;
    let lastSectorTick = -1;
    let ballDeg = 0;
    let ballVel = -920; // fast counter-clockwise orbit
    const ballHistory: Array<{ deg: number; r: number }> = [];

    const tick = (now: number) => {
      if (document.hidden) {
        lastTime = now;
        rafRef.current = requestAnimationFrame(tick);
        return;
      }

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      const elapsed = (now - startTime) / 1000;
      const t = Math.min(1, elapsed / DURATION);

      // Smooth wheel ease-out with gentle finish
      const wheelEase = 1 - Math.pow(1 - t, 3.3);
      const curWheel = startWheel + (targetWheel - startWheel) * wheelEase;
      wheelAngleRef.current = curWheel;

      if (rotorRef.current) {
        rotorRef.current.style.transform = `rotate(${curWheel.toFixed(2)}deg)`;
      }

      // Multi-stage ball movement:
      // Stage 1 (0..0.52): Fast counter-clockwise outer rim orbit
      // Stage 2 (0.52..0.82): Decelerate + spiral inward across deflectors + 2 radial pocket bounces
      // Stage 3 (0.82..1.0): Ball drops & locks inside exact winning pocket moving WITH the wheel!
      let ballR = RIM_R;
      const winningPocketScreenDeg = normalizeDeg(curWheel + sectorDeg);

      if (t < 0.52) {
        ballDeg += ballVel * dt;
        ballVel *= Math.pow(0.76, dt);
        ballR = RIM_R - Math.sin(t * 28) * 1.2;
      } else if (t < 0.84) {
        const dropT = (t - 0.52) / 0.32;
        const dropEase = 1 - Math.pow(1 - dropT, 2.2);
        // Smoothly steer ball angular position into the winning pocket as it drops
        ballDeg += ballVel * (1 - dropEase * 0.88) * dt;
        const angleDiff = ((winningPocketScreenDeg - normalizeDeg(ballDeg) + 540) % 360) - 180;
        ballDeg += angleDiff * Math.min(1, dt * (4 + dropEase * 12));

        // Radial spiral + 2 crisp bounces inside the pocket well
        const bounce = Math.abs(Math.sin(dropT * Math.PI * 2.4)) * (1 - dropT) * 20;
        ballR = RIM_R - (RIM_R - POCKET_R) * dropEase + bounce;
      } else {
        // Locked into the winning pocket, riding smoothly with the wheel to final rest!
        ballDeg = winningPocketScreenDeg;
        const settleT = (t - 0.84) / 0.16;
        ballR = POCKET_R + Math.sin(settleT * Math.PI) * (1 - settleT) * 3.5;
      }

      if (ballGroupRef.current && ballDotRef.current) {
        ballGroupRef.current.style.transform = `rotate(${ballDeg.toFixed(2)}deg)`;
        ballDotRef.current.setAttribute('cy', (250 - ballR).toFixed(1));
      }

      // Glowing ball motion trail
      ballHistory.unshift({ deg: ballDeg, r: ballR });
      if (ballHistory.length > 8) ballHistory.pop();
      trailDotsRef.current.forEach((dot, i) => {
        if (!dot) return;
        const pt = ballHistory[i + 1];
        if (!pt || t >= 0.92) {
          dot.setAttribute('opacity', '0');
          return;
        }
        const pos = polar(250, 250, pt.r, pt.deg);
        dot.setAttribute('cx', pos.x.toFixed(1));
        dot.setAttribute('cy', pos.y.toFixed(1));
        dot.setAttribute('opacity', ((1 - i / 8) * 0.45 * (1 - t)).toFixed(2));
      });

      // Synthesized fret tick based on relative ball/wheel angular crossing
      const relSlot = Math.floor(normalizeDeg(ballDeg - curWheel) / SLICE_37);
      if (lastSectorTick !== -1 && relSlot !== lastSectorTick && t < 0.86) {
        playPegTick(soundEnabled, Math.max(0.12, 1 - t));
      }
      lastSectorTick = relSlot;

      if (t >= 1) {
        wheelAngleRef.current = targetWheel;
        if (rotorRef.current) {
          rotorRef.current.style.transform = `rotate(${targetWheel.toFixed(2)}deg)`;
        }
        if (ballGroupRef.current && ballDotRef.current) {
          ballGroupRef.current.style.transform = 'rotate(0deg)';
          ballDotRef.current.setAttribute('cy', '99');
        }
        trailDotsRef.current.forEach((dot) => dot?.setAttribute('opacity', '0'));
        rafRef.current = 0;
        if (!resolvedRef.current) {
          resolvedRef.current = true;
          onFinishRef.current();
        }
        return;
      }

      rafRef.current = requestAnimationFrame(tick);
    };

    rafRef.current = requestAnimationFrame(tick);
    return () => {
      if (rafRef.current) {
        cancelAnimationFrame(rafRef.current);
        rafRef.current = 0;
      }
      if (!resolvedRef.current) {
        resolvedRef.current = true;
        onFinishRef.current();
      }
    };
  }, [spinTrigger, winningNumber, instant, noAnimation, soundEnabled]);

  const activeColor = winningNumber !== null ? getEuroPocketColor(winningNumber) : null;

  return (
    <div style={{ position: 'relative', width: 'min(460px, 100%)', aspectRatio: '1/1' }}>
      <div
        aria-hidden="true"
        style={{
          position: 'absolute',
          top: '-6px',
          left: '50%',
          transform: 'translateX(-50%)',
          zIndex: 6,
          width: 0,
          height: 0,
          borderLeft: '12px solid transparent',
          borderRight: '12px solid transparent',
          borderTop: '22px solid #fde047',
          filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.8))',
        }}
      />
      <svg
        viewBox="0 0 500 500"
        role="img"
        aria-label={lang === 'fr' ? 'Roulette Européenne 0 à 36' : 'European Roulette 0 to 36'}
        style={{ width: '100%', height: '100%', filter: 'drop-shadow(0 18px 34px rgba(0,0,0,0.65))' }}
      >
        <defs>
          <radialGradient id="euroRimGrad2" cx="50%" cy="50%" r="50%">
            <stop offset="76%" stopColor="#1e130c" />
            <stop offset="88%" stopColor="#3c1e12" />
            <stop offset="96%" stopColor="#140c08" />
            <stop offset="100%" stopColor="#d6a84f" />
          </radialGradient>
          <radialGradient id="euroHubGrad2" cx="42%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#262e4d" />
            <stop offset="75%" stopColor="#0b1020" />
            <stop offset="100%" stopColor="#060913" />
          </radialGradient>
          <radialGradient id="ivoryBall2" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="65%" stopColor="#f3ecd6" />
            <stop offset="100%" stopColor="#bfa97a" />
          </radialGradient>
          <linearGradient id="euroSpecGloss" x1="15%" y1="10%" x2="85%" y2="90%">
            <stop offset="0%" stopColor="rgba(255,255,255,0.18)" />
            <stop offset="45%" stopColor="rgba(255,255,255,0)" />
            <stop offset="100%" stopColor="rgba(0,0,0,0.28)" />
          </linearGradient>
        </defs>

        <circle cx="250" cy="250" r="245" fill="url(#euroRimGrad2)" stroke="#d6a84f" strokeWidth="5" />
        <circle cx="250" cy="250" r="222" fill="none" stroke="rgba(214,168,79,0.55)" strokeWidth="2" />

        {Array.from({ length: 8 }).map((_, i) => {
          const p = polar(250, 250, 232, i * 45 + 22.5);
          return <circle key={`def-${i}`} cx={p.x} cy={p.y} r="4.2" fill="#f6cf7c" stroke="#7c5617" strokeWidth="1" />;
        })}

        {/* Rotating 37-pocket rotor */}
        <g ref={rotorRef} style={{ transformOrigin: '250px 250px' }}>
          {EUROPEAN_WHEEL_ORDER.map((num, idx) => {
            const start = idx * SLICE_37 - SLICE_37 / 2;
            const end = start + SLICE_37;
            const mid = idx * SLICE_37;
            const col = getEuroPocketColor(num);
            const fillHex = col === 'green' ? '#16a34a' : col === 'red' ? '#dc2626' : '#1e293b';
            const innerHex = col === 'green' ? '#15803d' : col === 'red' ? '#b91c1c' : '#0f172a';
            const numPos = polar(250, 250, 194, mid);
            const isWin = !spinning && winningNumber === num;

            return (
              <g key={num}>
                <path d={describeRingSlice(250, 250, 170, 217, start, end)} fill={fillHex} stroke={isWin ? '#fde047' : '#e5c171'} strokeWidth={isWin ? '2.5' : '1.1'} />
                <path d={describeRingSlice(250, 250, 132, 170, start, end)} fill={innerHex} stroke="#d6a84f" strokeWidth="1" />
                <text
                  x={numPos.x}
                  y={numPos.y}
                  fill="#ffffff"
                  fontSize="13.5"
                  fontWeight="800"
                  textAnchor="middle"
                  dominantBaseline="middle"
                  transform={`rotate(${mid}, ${numPos.x}, ${numPos.y})`}
                >
                  {num}
                </text>
              </g>
            );
          })}

          <circle cx="250" cy="250" r="132" fill="url(#euroHubGrad2)" stroke="#d6a84f" strokeWidth="3.5" />
          {[0, 90, 180, 270].map((deg) => {
            const tip = polar(250, 250, 126, deg);
            return (
              <g key={deg}>
                <line x1="250" y1="250" x2={tip.x} y2={tip.y} stroke="#d6a84f" strokeWidth="4.5" strokeLinecap="round" />
                <circle cx={tip.x} cy={tip.y} r="6.5" fill="#f6cf7c" stroke="#5c3d0c" strokeWidth="1.5" />
              </g>
            );
          })}
        </g>

        {/* Stationary lighting sheen */}
        <circle cx="250" cy="250" r="218" fill="url(#euroSpecGloss)" pointerEvents="none" />

        {/* Ball Motion Trail */}
        {Array.from({ length: 8 }).map((_, i) => (
          <circle
            key={`tr-${i}`}
            ref={(el) => { trailDotsRef.current[i] = el; }}
            cx="250"
            cy="24"
            r={Math.max(2, 7.5 - i * 0.7)}
            fill="#fde68a"
            opacity="0"
            pointerEvents="none"
          />
        ))}

        {/* Animated Ivory Ball */}
        <g ref={ballGroupRef} style={{ transformOrigin: '250px 250px', pointerEvents: 'none' }}>
          <circle
            ref={ballDotRef}
            cx="250"
            cy="99"
            r="9.5"
            fill="url(#ivoryBall2)"
            stroke="#fde047"
            strokeWidth="1.5"
            style={{ filter: 'drop-shadow(0 3px 6px rgba(0,0,0,0.8))' }}
          />
        </g>

        {/* Center Stationary Cap */}
        <circle cx="250" cy="250" r="52" fill="#0b1020" stroke="#d6a84f" strokeWidth="3.5" />
        <circle
          cx="250"
          cy="250"
          r="42"
          fill={
            activeColor === 'green'
              ? '#15803d'
              : activeColor === 'red'
                ? '#b91c1c'
                : activeColor === 'black'
                  ? '#111827'
                  : '#151c32'
          }
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.5"
        />
        <text x="250" y="253" fill="#fde047" fontSize="28" fontWeight="900" textAnchor="middle" dominantBaseline="middle">
          {spinning ? '✦' : winningNumber !== null ? winningNumber : '0–36'}
        </text>
      </svg>
    </div>
  );
}
