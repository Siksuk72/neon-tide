// All sound is synthesised live with WebAudio — no audio files, no network.
// Every effect is one tiny oscillator burst, so the game stays a few static files.
export function createAudio() {
  let context = null;
  let muted = false;

  function ensure() {
    if (context) return context;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return null;
      context = new AudioContext();
    } catch {
      context = null;
    }
    return context;
  }

  function tone(freq, seconds, type, volume, slideTo) {
    if (muted) return;
    const ctx = ensure();
    if (!ctx || ctx.state === 'suspended') return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, ctx.currentTime);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), ctx.currentTime + seconds);
      gain.gain.setValueAtTime(volume, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + seconds + 0.02);
    } catch {
      // Sound is garnish: a failed blip never stops the game.
    }
  }

  return {
    unlock() {
      const ctx = ensure();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    shoot() { tone(880, 0.07, 'square', 0.05, 440); },
    hit() { tone(220, 0.1, 'sawtooth', 0.07, 90); },
    explode() { tone(160, 0.28, 'sawtooth', 0.11, 40); },
    coin() { tone(1320, 0.09, 'sine', 0.06, 1760); },
    power() { tone(520, 0.16, 'triangle', 0.09, 1040); },
    hurt() { tone(320, 0.35, 'sawtooth', 0.12, 60); },
    wave() { tone(392, 0.22, 'triangle', 0.1, 784); tone(523, 0.3, 'triangle', 0.08, 784); },
    over() { tone(392, 0.4, 'triangle', 0.1, 196); tone(262, 0.6, 'triangle', 0.1, 131); },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
