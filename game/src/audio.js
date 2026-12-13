// Every sound in Tidebound is synthesised: water laps, the cast whoosh,
// the bobber plop, reel clicks under tension, the splash of a landed
// fish and a soft chime when the stall pays out. No audio files, so the
// game stays a handful of static files that play offline.

export function makeAudio() {
  let ctx = null;
  let master = null;
  let muted = false;
  let ambienceNodes = null;

  function ensure() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return false;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    return true;
  }

  function tone(freq, dur, type = 'sine', gain = 0.2, slideTo = null, delay = 0) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t0 + dur);
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, filterFreq, gain = 0.2, type = 'lowpass', delay = 0, sweepTo = null) {
    if (!ensure() || muted) return;
    const t0 = ctx.currentTime + delay;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(filterFreq, t0);
    if (sweepTo) filter.frequency.exponentialRampToValueAtTime(sweepTo, t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, t0);
    g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(master);
    src.start(t0);
  }

  return {
    unlock() { ensure(); },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    get muted() { return muted; },

    // A slow wash of filtered noise under everything, started once the
    // player first touches the game (browsers insist on a gesture).
    startAmbience() {
      if (!ensure() || ambienceNodes) return;
      const len = ctx.sampleRate * 4;
      const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 3.2;
      }
      const src = ctx.createBufferSource();
      src.buffer = buffer;
      src.loop = true;
      const filter = ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 420;
      const g = ctx.createGain();
      g.gain.value = 0.16;
      const lfo = ctx.createOscillator();
      lfo.frequency.value = 0.09;
      const lfoGain = ctx.createGain();
      lfoGain.gain.value = 0.07;
      lfo.connect(lfoGain).connect(g.gain);
      src.connect(filter).connect(g).connect(master);
      src.start();
      lfo.start();
      ambienceNodes = { src, lfo };
    },

    castWhoosh() { noise(0.45, 900, 0.16, 'bandpass', 0, 2400); },
    plop() {
      tone(420, 0.16, 'sine', 0.22, 90);
      noise(0.18, 700, 0.12, 'lowpass');
    },
    nibble() { tone(880, 0.07, 'triangle', 0.08, 660); },
    bite() {
      tone(1180, 0.12, 'triangle', 0.2, 1560);
      noise(0.25, 1200, 0.16, 'bandpass', 0, 500);
    },
    hookSet() { noise(0.12, 2600, 0.14, 'highpass'); tone(300, 0.1, 'square', 0.05, 520); },
    reelClick(fast = false) {
      noise(0.03, 3200, fast ? 0.10 : 0.06, 'highpass');
    },
    splash(big = false) {
      noise(big ? 0.7 : 0.4, big ? 900 : 1100, big ? 0.3 : 0.18, 'lowpass', 0, 300);
      tone(big ? 180 : 260, 0.3, 'sine', 0.12, 70);
    },
    snap() {
      noise(0.08, 4000, 0.22, 'highpass');
      tone(1400, 0.25, 'sawtooth', 0.06, 200);
    },
    land() {
      this.splash(true);
      tone(523, 0.18, 'triangle', 0.14);
      tone(659, 0.18, 'triangle', 0.14, null, 0.09);
      tone(784, 0.3, 'triangle', 0.16, null, 0.18);
    },
    coin() {
      tone(1320, 0.09, 'square', 0.05);
      tone(1760, 0.16, 'square', 0.05, null, 0.06);
    },
    buy() {
      tone(659, 0.12, 'triangle', 0.14);
      tone(880, 0.2, 'triangle', 0.14, null, 0.08);
    },
    denied() { tone(196, 0.2, 'triangle', 0.12, 147); },
    gull() {
      tone(1500, 0.35, 'sawtooth', 0.025, 900);
      tone(1400, 0.3, 'sawtooth', 0.02, 850, 0.4);
    },
    dayEnd() {
      tone(392, 0.5, 'triangle', 0.12);
      tone(330, 0.5, 'triangle', 0.12, null, 0.35);
      tone(262, 0.9, 'triangle', 0.14, null, 0.7);
    },
  };
}
