// Harbour audio: every sound is synthesized with WebAudio — countdown beeps,
// the auction bell, item chimes, gull cries, splash and a puttering engine.
// No audio files, no network. M toggles mute.

export function createHarbourAudio() {
  let context = null;
  let engineOscillator = null;
  let engineGain = null;
  const audio = { muted: false };

  function ensureContext() {
    if (context || typeof window === "undefined") return context;
    const Factory = window.AudioContext || window.webkitAudioContext;
    if (!Factory) return null;
    context = new Factory();
    return context;
  }

  function tone(frequency, seconds, type = "sine", volume = 0.12, slideTo = null) {
    if (audio.muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + seconds);
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + seconds);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + seconds);
  }

  audio.countdownBeep = (final) => tone(final ? 880 : 440, final ? 0.5 : 0.18, "square", 0.08);
  audio.auctionBell = () => { tone(1318, 0.9, "sine", 0.16); tone(1975, 0.7, "sine", 0.08); };
  audio.itemPickup = () => { tone(784, 0.12, "triangle", 0.12); tone(1175, 0.18, "triangle", 0.12); };
  audio.gullCry = () => tone(1500, 0.35, "sawtooth", 0.05, 900);
  audio.splashStall = () => tone(300, 0.5, "sine", 0.14, 90);
  audio.driftBoost = () => tone(520, 0.35, "triangle", 0.1, 1040);
  audio.refitClank = () => tone(220, 0.2, "square", 0.07, 160);

  audio.setEngineSpeed = (speedFraction) => {
    if (audio.muted) return;
    const ctx = ensureContext();
    if (!ctx) return;
    if (!engineOscillator) {
      engineOscillator = ctx.createOscillator();
      engineGain = ctx.createGain();
      engineOscillator.type = "sawtooth";
      engineGain.gain.value = 0.015;
      engineOscillator.connect(engineGain).connect(ctx.destination);
      engineOscillator.start();
    }
    engineOscillator.frequency.setTargetAtTime(55 + speedFraction * 130, ctx.currentTime, 0.08);
  };

  audio.toggleMute = () => {
    audio.muted = !audio.muted;
    if (engineGain) engineGain.gain.value = audio.muted ? 0 : 0.015;
    return audio.muted;
  };

  return audio;
}
