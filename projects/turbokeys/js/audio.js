(function () {
  let enabled = true;
  let audioCtx = null;

  function getContext() {
    if (!audioCtx && (window.AudioContext || window.webkitAudioContext)) {
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      audioCtx = new AudioContextClass();
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playTone(frequency, duration, type = "sine", volume = 0.08) {
    if (!enabled) return;
    const ctx = getContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(frequency, ctx.currentTime);

    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + duration);
  }

  window.TypingRacerAudio = {
    isEnabled: () => enabled,
    toggle() {
      enabled = !enabled;
      return enabled;
    },
    playWordComplete() {
      playTone(587.33, 0.08, "triangle", 0.08);
      setTimeout(() => playTone(880, 0.11, "triangle", 0.07), 50);
    },
    playError() {
      playTone(185, 0.12, "sawtooth", 0.045);
    },
    playCountdownTick(isGo = false) {
      playTone(isGo ? 880 : 440, isGo ? 0.22 : 0.1, "triangle", 0.08);
    },
    playVictory() {
      [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
        setTimeout(() => playTone(freq, 0.16, "triangle", 0.09), idx * 90);
      });
    }
  };
})();
