"use client";

// Audio SFX system using Web Audio API
// Generates sounds programmatically — no external files needed
// Sounds: tap, select, reward, error, victory, defeat, pull, legendary, boss_kill, combo

let audioCtx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioCtx) {
    try {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    } catch {
      return null;
    }
  }
  return audioCtx;
}

// Play a simple tone with frequency, duration, and type
function playTone(freq: number, duration: number, type: OscillatorType = "sine", volume: number = 0.1, delay: number = 0) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0, ctx.currentTime + delay);
  gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + delay + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + delay + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(ctx.currentTime + delay);
  osc.stop(ctx.currentTime + delay + duration);
}

// Play a chord (multiple frequencies)
function playChord(freqs: number[], duration: number, type: OscillatorType = "sine", volume: number = 0.08) {
  freqs.forEach(f => playTone(f, duration, type, volume));
}

// Play a sweep (frequency changes over time)
function playSweep(startFreq: number, endFreq: number, duration: number, type: OscillatorType = "sawtooth", volume: number = 0.08) {
  const ctx = getCtx();
  if (!ctx) return;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(startFreq, ctx.currentTime);
  osc.frequency.exponentialRampToValueAtTime(endFreq, ctx.currentTime + duration);
  gain.gain.setValueAtTime(volume, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start();
  osc.stop(ctx.currentTime + duration);
}

export const sfx = {
  // UI sounds
  tap: () => playTone(800, 0.05, "square", 0.05),
  select: () => playTone(600, 0.08, "sine", 0.08),
  back: () => playTone(400, 0.06, "sine", 0.06),

  // Reward sounds
  reward: () => {
    playTone(523, 0.1, "sine", 0.1, 0);
    playTone(659, 0.1, "sine", 0.1, 0.08);
    playTone(784, 0.15, "sine", 0.1, 0.16);
  },

  // Error
  error: () => {
    playTone(200, 0.15, "sawtooth", 0.1);
    playTone(180, 0.15, "sawtooth", 0.1, 0.05);
  },

  // Victory fanfare
  victory: () => {
    playTone(523, 0.12, "triangle", 0.12, 0);
    playTone(659, 0.12, "triangle", 0.12, 0.1);
    playTone(784, 0.12, "triangle", 0.12, 0.2);
    playTone(1047, 0.3, "triangle", 0.15, 0.3);
  },

  // Defeat
  defeat: () => {
    playSweep(400, 100, 0.5, "sawtooth", 0.1);
  },

  // Gacha pull
  pull: () => {
    playSweep(200, 800, 0.3, "sine", 0.08);
  },

  // Legendary pull
  legendary: () => {
    playTone(523, 0.1, "triangle", 0.12, 0);
    playTone(659, 0.1, "triangle", 0.12, 0.08);
    playTone(784, 0.1, "triangle", 0.12, 0.16);
    playTone(1047, 0.1, "triangle", 0.12, 0.24);
    playTone(1319, 0.3, "triangle", 0.15, 0.32);
    playChord([523, 659, 784], 0.4, "triangle", 0.08);
  },

  // Boss kill
  bossKill: () => {
    playSweep(800, 100, 0.4, "sawtooth", 0.12);
    playTone(100, 0.3, "square", 0.1, 0.1);
  },

  // Combo
  combo: (level: number = 1) => {
    const freq = 400 + level * 50;
    playTone(freq, 0.08, "square", 0.06);
  },

  // Hit (tower attacks enemy)
  hit: () => {
    playTone(300 + Math.random() * 100, 0.04, "square", 0.03);
  },

  // Enemy death
  enemyDeath: () => {
    playSweep(200, 50, 0.1, "sawtooth", 0.05);
  },

  // Tower placed
  towerPlaced: () => {
    playTone(600, 0.1, "sine", 0.08);
    playTone(800, 0.1, "sine", 0.08, 0.05);
  },

  // Skill activated
  skill: () => {
    playSweep(400, 1200, 0.2, "sine", 0.1);
  },

  // Level up
  levelUp: () => {
    playTone(523, 0.1, "triangle", 0.1, 0);
    playTone(659, 0.1, "triangle", 0.1, 0.08);
    playTone(784, 0.2, "triangle", 0.12, 0.16);
  },

  // Coin/reward collect
  coin: () => {
    playTone(988, 0.05, "square", 0.06);
    playTone(1319, 0.1, "square", 0.06, 0.03);
  },
};

// Initialize audio context on first user interaction (required by browsers)
export function initAudio() {
  const ctx = getCtx();
  if (ctx && ctx.state === "suspended") {
    ctx.resume();
  }
}
