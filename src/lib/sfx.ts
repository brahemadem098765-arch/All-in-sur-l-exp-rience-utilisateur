let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainVal = 0.055
) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ctx.currentTime);
  gain.gain.setValueAtTime(gainVal, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + durationSec);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + durationSec);
}

export type SfxKind = 'coin' | 'chip' | 'flip' | 'shuffle' | 'spin' | 'lever' | 'jackpot';

export function playPegTick(soundEnabled: boolean, speedRatio = 0.5): void {
  if (!soundEnabled) return;
  try {
    const clamped = Math.max(0.08, Math.min(1, speedRatio));
    const freq = 580 + clamped * 540;
    const vol = 0.018 + clamped * 0.035;
    playTone(freq, 0.028, 'triangle', vol);
  } catch {
    // Ignore autoplay errors cleanly
  }
}

export function playWheelWhoosh(soundEnabled: boolean): void {
  if (!soundEnabled) return;
  try {
    [220, 330, 440].forEach((f, i) => {
      setTimeout(() => playTone(f, 0.14, 'sine', 0.032), i * 45);
    });
  } catch {
    // Ignore autoplay errors cleanly
  }
}

export function playSuspensePulse(soundEnabled: boolean): void {
  if (!soundEnabled) return;
  try {
    playTone(290, 0.22, 'sine', 0.024);
  } catch {
    // Ignore autoplay errors cleanly
  }
}

export function playSfx(kind: SfxKind, soundEnabled: boolean): void {
  if (!soundEnabled) return;
  try {
    if (kind === 'coin' || kind === 'chip') {
      playTone(920, 0.09, 'triangle', 0.05);
      setTimeout(() => playTone(1380, 0.14, 'triangle', 0.05), 65);
    } else if (kind === 'flip') {
      playTone(540, 0.07, 'sine', 0.04);
    } else if (kind === 'shuffle') {
      [260, 320, 290, 350].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.05, 'triangle', 0.03), i * 40);
      });
    } else if (kind === 'spin') {
      [340, 410, 480, 560].forEach((f, i) => {
        setTimeout(() => playTone(f, 0.07, 'sine', 0.035), i * 75);
      });
    } else if (kind === 'lever') {
      playTone(240, 0.12, 'sawtooth', 0.03);
      setTimeout(() => playTone(460, 0.14, 'triangle', 0.04), 90);
    } else if (kind === 'jackpot') {
      [523, 659, 784, 1046, 1318].forEach((f, idx) => {
        setTimeout(() => playTone(f, 0.22, 'triangle', 0.06), idx * 85);
      });
    }
  } catch {
    // Ignore autoplay blocks gracefully
  }
}
