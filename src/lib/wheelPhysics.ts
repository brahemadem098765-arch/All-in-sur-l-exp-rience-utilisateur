import { normalizeDeg } from './destinyWheel';

export type WheelPhase = 'idle' | 'windup' | 'spinning' | 'approaching' | 'settling' | 'done';

export interface WheelPhysicsState {
  phase: WheelPhase;
  angle: number;
  angularVelocity: number;
  friction: number;
  isDragging: boolean;
  elapsed: number;
  totalDuration: number;
  windupDuration: number;
  startAngle: number;
  targetAngle: number;
  overshootDeg: number;
  approachStartTime: number;
  approachStartAngle: number;
  flapperAngle: number;
  flapperVelocity: number;
  lastPegIndex: number;
  ballMode: boolean;
  ballAngle: number;
  ballAngularVelocity: number;
  ballRadius: number;
  ballBounceVel: number;
}

export interface PhysicsStepOutput {
  crossedPeg: boolean;
  speedRatio: number;
  progress: number;
  inAnticipation: boolean;
  finished: boolean;
}

export function createInitialWheelPhysics(ballMode = false): WheelPhysicsState {
  return {
    phase: 'idle',
    angle: 0,
    angularVelocity: 0,
    friction: 0.56,
    isDragging: false,
    elapsed: 0,
    totalDuration: 4.8,
    windupDuration: 0.22,
    startAngle: 0,
    targetAngle: 0,
    overshootDeg: 2.6,
    approachStartTime: 2.9,
    approachStartAngle: 0,
    flapperAngle: 0,
    flapperVelocity: 0,
    lastPegIndex: -1,
    ballMode,
    ballAngle: 0,
    ballAngularVelocity: 0,
    ballRadius: 218,
    ballBounceVel: 0,
  };
}

export function launchWheelPhysics(
  state: WheelPhysicsState,
  params: {
    targetAngle: number;
    initialVelocity?: number;
    durationSec?: number;
    overshootDeg?: number;
    ballMode?: boolean;
  }
): WheelPhysicsState {
  const duration = Math.max(4.0, Math.min(6.0, params.durationSec ?? 4.8));
  const v0 = Math.max(760, Math.min(1650, params.initialVelocity ?? 1080));
  const windup = params.initialVelocity && params.initialVelocity > 1180 ? 0.14 : 0.22;

  return {
    ...state,
    phase: 'windup',
    isDragging: false,
    elapsed: 0,
    totalDuration: duration,
    windupDuration: windup,
    startAngle: state.angle,
    targetAngle: params.targetAngle,
    overshootDeg: params.overshootDeg ?? 2.8,
    angularVelocity: v0,
    approachStartTime: duration * 0.62,
    approachStartAngle: state.angle,
    ballMode: params.ballMode ?? state.ballMode,
    ballAngle: normalizeDeg(state.angle),
    ballAngularVelocity: -1250,
    ballRadius: 222,
    ballBounceVel: 0,
  };
}

function easeOutQuint(t: number): number {
  const u = 1 - Math.max(0, Math.min(1, t));
  return 1 - u * u * u * u * u;
}

function findPegSlot(wheelAngleDeg: number, pegAngles: number[]): number {
  if (pegAngles.length === 0) return -1;
  const localDeg = normalizeDeg(360 - normalizeDeg(wheelAngleDeg));
  let slot = 0;
  for (let i = 0; i < pegAngles.length; i++) {
    if (localDeg >= pegAngles[i]) slot = i;
  }
  return slot;
}

/**
 * Advances wheel physics by `dt` seconds (frame-rate independent for 60/120/144Hz).
 */
export function stepWheelPhysics(
  state: WheelPhysicsState,
  dt: number,
  pegAngles: number[]
): PhysicsStepOutput {
  const safeDt = Math.max(0.001, Math.min(0.05, dt));
  let crossedPeg = false;

  if (state.phase === 'done' || state.phase === 'idle') {
    // Damped settle on flapper even when idle
    state.flapperVelocity += (-state.flapperAngle * 220 - state.flapperVelocity * 14) * safeDt;
    state.flapperAngle += state.flapperVelocity * safeDt;
    return {
      crossedPeg: false,
      speedRatio: 0,
      progress: state.phase === 'done' ? 1 : 0,
      inAnticipation: false,
      finished: state.phase === 'done',
    };
  }

  state.elapsed += safeDt;
  const progress = Math.min(1, state.elapsed / state.totalDuration);

  if (state.phase === 'windup') {
    const wProg = Math.min(1, state.elapsed / state.windupDuration);
    const back = Math.sin(wProg * Math.PI) * 14;
    state.angle = state.startAngle - back;
    if (state.elapsed >= state.windupDuration) {
      state.phase = 'spinning';
      state.angle = state.startAngle;
    }
  } else if (state.phase === 'spinning') {
    const prevAngle = state.angle;
    state.angle += state.angularVelocity * safeDt;
    state.angularVelocity *= Math.pow(state.friction, safeDt);

    // Prevent overshooting past target before final approach
    if (state.angle > state.targetAngle - 220) {
      state.phase = 'approaching';
      state.approachStartTime = state.elapsed;
      state.approachStartAngle = state.angle;
    } else if (state.elapsed >= state.approachStartTime) {
      state.phase = 'approaching';
      state.approachStartTime = state.elapsed;
      state.approachStartAngle = state.angle;
    }
    if (state.angle < prevAngle) state.angle = prevAngle;
  } else if (state.phase === 'approaching') {
    const settleStart = state.totalDuration * 0.91;
    if (state.elapsed >= settleStart) {
      state.phase = 'settling';
    } else {
      const span = Math.max(0.2, settleStart - state.approachStartTime);
      const t = (state.elapsed - state.approachStartTime) / span;
      const eased = easeOutQuint(t);
      const peakTarget = state.targetAngle + state.overshootDeg;
      const nextAngle =
        state.approachStartAngle + (peakTarget - state.approachStartAngle) * eased;
      state.angularVelocity = Math.max(12, (nextAngle - state.angle) / safeDt);
      state.angle = nextAngle;
    }
  }

  if (state.phase === 'settling') {
    const settleSpan = Math.max(0.15, state.totalDuration * 0.09);
    const t = Math.min(1, (state.elapsed - state.totalDuration * 0.91) / settleSpan);
    const peakTarget = state.targetAngle + state.overshootDeg;
    // Smooth cosine settle back from tiny overshoot onto exact targetAngle
    const eased = 0.5 - 0.5 * Math.cos(t * Math.PI);
    state.angle = peakTarget + (state.targetAngle - peakTarget) * eased;
    state.angularVelocity = Math.abs((state.targetAngle - peakTarget) / settleSpan) * Math.sin(t * Math.PI);

    if (t >= 1) {
      state.angle = state.targetAngle;
      state.angularVelocity = 0;
      state.phase = 'done';
    }
  }

  // Optional Ball Physics (opposite rotation, drop into pocket, 2 soft bounces)
  if (state.ballMode) {
    const pocketR = 172;
    const outerR = 222;
    if (progress < 0.72) {
      state.ballAngle += state.ballAngularVelocity * safeDt;
      state.ballAngularVelocity *= Math.pow(0.68, safeDt);
      state.ballRadius = outerR - Math.max(0, (progress - 0.48) / 0.24) * 28;
    } else if (progress < 0.93) {
      // Spiral & drop toward the exact winning segment angle (at 0 deg top pointer on landing)
      const dropT = (progress - 0.72) / 0.21;
      const targetLocal = 0;
      const diff = ((targetLocal - normalizeDeg(state.ballAngle) + 540) % 360) - 180;
      state.ballAngle += diff * Math.min(1, safeDt * 9);
      const bounce = Math.abs(Math.sin(dropT * Math.PI * 2.5)) * (1 - dropT) * 14;
      state.ballRadius = outerR - 28 - dropT * (outerR - 28 - pocketR) + bounce;
    } else {
      state.ballAngle = 0;
      state.ballRadius = pocketR;
    }
  }

  // Peg Flapper collision + spring restore
  const slot = findPegSlot(state.angle, pegAngles);
  if (state.lastPegIndex !== -1 && slot !== state.lastPegIndex && state.phase !== 'windup') {
    crossedPeg = true;
    const kick = Math.min(34, Math.max(8, state.angularVelocity * 0.032));
    state.flapperAngle = -kick;
    state.flapperVelocity = 90;
  }
  state.lastPegIndex = slot;

  state.flapperVelocity += (-state.flapperAngle * 260 - state.flapperVelocity * 15) * safeDt;
  state.flapperAngle += state.flapperVelocity * safeDt;

  return {
    crossedPeg,
    speedRatio: Math.min(1, state.angularVelocity / 1100),
    progress,
    inAnticipation: progress >= 0.88 && progress < 1,
    finished: state.phase === 'done',
  };
}
