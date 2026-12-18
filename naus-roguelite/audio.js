// Sintetitzador lleuger d'efectes sonors (Web Audio API, 0 fitxers externs)
(() => {
  const MUTE_KEY = "nova_machacadron_muted";
  let ctx = null;
  let muted = localStorage.getItem(MUTE_KEY) === "1";

  function ensure() {
    if (muted) return null;
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => {});
    return ctx;
  }

  function tone(freq, endFreq, dur, type = "sine", vol = 0.08, delay = 0) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime + delay;
    const osc = c.createOscillator();
    const gain = c.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freq), now);
    if (endFreq !== freq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + dur);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(vol, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(now);
    osc.stop(now + dur + 0.02);
  }

  function noise(dur = 0.16, vol = 0.09, cutoff = 900) {
    const c = ensure();
    if (!c) return;
    const now = c.currentTime;
    const len = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, len, c.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = c.createBufferSource();
    src.buffer = buf;
    const filter = c.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(cutoff, now);
    const gain = c.createGain();
    gain.gain.setValueAtTime(vol, now);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(c.destination);
    src.start(now);
  }

  window.NovaAudio = {
    unlock: ensure,
    isMuted: () => muted,
    toggleMute() {
      muted = !muted;
      localStorage.setItem(MUTE_KEY, muted ? "1" : "0");
      if (!muted) {
        ensure();
        tone(520, 740, 0.08, "triangle", 0.06);
      }
      return muted;
    },
    shoot: () => tone(780, 320, 0.065, "triangle", 0.032),
    missile: () => tone(360, 620, 0.11, "sawtooth", 0.03),
    hit: () => tone(240, 120, 0.045, "square", 0.022),
    explode: () => {
      noise(0.16, 0.085, 760);
      tone(130, 48, 0.18, "sawtooth", 0.05);
    },
    bigExplode: () => {
      noise(0.38, 0.14, 520);
      tone(110, 32, 0.36, "sawtooth", 0.09);
    },
    xp: () => tone(660 + Math.random() * 140, 990, 0.06, "sine", 0.032),
    pickup: () => {
      tone(523, 659, 0.09, "triangle", 0.06, 0);
      tone(659, 880, 0.12, "triangle", 0.06, 0.07);
    },
    levelUp: () => {
      tone(440, 440, 0.12, "triangle", 0.075, 0);
      tone(554, 554, 0.12, "triangle", 0.075, 0.08);
      tone(659, 659, 0.12, "triangle", 0.075, 0.16);
      tone(880, 920, 0.24, "triangle", 0.08, 0.24);
    },
    dash: () => {
      noise(0.12, 0.07, 1800);
      tone(280, 640, 0.11, "sine", 0.05);
    },
    emp: () => {
      tone(520, 75, 0.42, "sawtooth", 0.09);
      tone(980, 180, 0.35, "sine", 0.06, 0.03);
      noise(0.28, 0.08, 1400);
    },
    playerHit: () => {
      noise(0.18, 0.12, 420);
      tone(160, 60, 0.2, "square", 0.08);
    },
    bossWarn: () => {
      for (let i = 0; i < 3; i++) {
        tone(220, 180, 0.24, "sawtooth", 0.07, i * 0.32);
      }
    },
    victory: () => {
      const notes = [523, 659, 784, 1046];
      notes.forEach((n, i) => tone(n, n, i === 3 ? 0.42 : 0.14, "triangle", 0.08, i * 0.12));
    },
    gameOver: () => {
      tone(320, 220, 0.22, "sawtooth", 0.07, 0);
      tone(220, 140, 0.28, "sawtooth", 0.07, 0.18);
      tone(140, 70, 0.4, "sawtooth", 0.07, 0.38);
    },
    click: () => tone(520, 620, 0.045, "triangle", 0.04)
  };
})();
