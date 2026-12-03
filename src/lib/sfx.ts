"use client";

let audioCtx: AudioContext | null = null;
let muted = false;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined" || muted) return null;
  if (!audioCtx) {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext })
        .webkitAudioContext;
    if (AudioContextClass) {
      audioCtx = new AudioContextClass();
    }
  }
  if (audioCtx && audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function setSfxMuted(val: boolean): void {
  muted = val;
}

export function isSfxMuted(): boolean {
  return muted;
}

function playTone(
  freq: number,
  duration: number,
  type: OscillatorType = "sine",
  gainPeak = 0.08,
  delay = 0
): void {
  const ctx = getCtx();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.03);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function playNightfallSfx(): void {
  playTone(220, 0.6, "triangle", 0.07, 0);
  playTone(196, 0.7, "sine", 0.06, 0.18);
  playTone(146.8, 1.0, "sine", 0.07, 0.36);
}

export function playDawnSfx(): void {
  playTone(392, 0.4, "sine", 0.06, 0);
  playTone(493.9, 0.45, "sine", 0.06, 0.14);
  playTone(587.3, 0.7, "triangle", 0.07, 0.28);
}

export function playVoteSfx(): void {
  playTone(330, 0.18, "triangle", 0.06, 0);
  playTone(440, 0.22, "triangle", 0.06, 0.1);
}

export function playVictorySfx(): void {
  const notes = [392, 493.9, 587.3, 784];
  notes.forEach((n, idx) => playTone(n, 0.5, "triangle", 0.07, idx * 0.12));
}
