let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) audioCtx = new Ctx();
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = 'sine',
  gainVal = 0.06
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

export function playSfx(
  kind: 'coin' | 'flip' | 'spin' | 'jackpot',
  soundEnabled: boolean
): void {
  if (!soundEnabled) return;
  try {
    if (kind === 'coin') {
      playTone(880, 0.12, 'triangle', 0.05);
      setTimeout(() => playTone(1318, 0.16, 'triangle', 0.05), 75);
    } else if (kind === 'flip') {
      playTone(520, 0.08, 'sine', 0.04);
    } else if (kind === 'spin') {
      playTone(340, 0.1, 'triangle', 0.04);
    } else if (kind === 'jackpot') {
      [523, 659, 784, 1046].forEach((f, idx) => {
        setTimeout(() => playTone(f, 0.22, 'triangle', 0.06), idx * 90);
      });
    }
  } catch {
    // Audio playback can fail silently if blocked by autoplay policy
  }
}
