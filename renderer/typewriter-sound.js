'use strict';
// Typewriter sounds, synthesized live with Web Audio (no sound files, no licences).
// Plays only for "type", "space" or "enter", never anything about which key.
// Each strike gets a little random pitch, level and timing so it never sounds looped.

const TypewriterSound = (() => {
  let ctx = null;
  let master = null;
  let noise = null;
  let volume = 0.35;

  function ensure() {
    if (ctx) return ctx;
    ctx = new AudioContext();
    master = ctx.createGain();
    master.gain.value = volume;
    // gentle compressor keeps fast typing from getting harsh
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18;
    comp.ratio.value = 4;
    master.connect(comp).connect(ctx.destination);
    // one second of white noise, reused for every strike
    noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = noise.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    return ctx;
  }

  const rand = (a, b) => a + Math.random() * (b - a);

  function burst(t, { freq, q, dur, gain, type = 'bandpass' }) {
    const src = ctx.createBufferSource();
    src.buffer = noise;
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f).connect(g).connect(master);
    src.start(t, Math.random() * 0.5, dur + 0.02);
  }

  function tone(t, { freq, dur, gain, type = 'sine', attack = 0.002 }) {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(master);
    o.start(t);
    o.stop(t + dur + 0.05);
  }

  // a light, crisp key strike: bright tick + short woody body
  function key() {
    const t = ensure().currentTime + rand(0, 0.006);
    const p = rand(0.92, 1.08);
    burst(t, { freq: 3200 * p, q: 1.4, dur: 0.028, gain: rand(0.5, 0.7) });
    burst(t + 0.004, { freq: 1100 * p, q: 2.5, dur: 0.045, gain: rand(0.22, 0.32) });
    tone(t, { freq: 190 * p, dur: 0.04, gain: 0.12 });
  }

  // the space bar: a softer, lower thunk
  function space() {
    const t = ensure().currentTime;
    const p = rand(0.95, 1.05);
    burst(t, { freq: 700 * p, q: 1.2, dur: 0.07, gain: 0.45 });
    burst(t + 0.006, { freq: 2200 * p, q: 1.5, dur: 0.02, gain: 0.2 });
    tone(t, { freq: 120 * p, dur: 0.08, gain: 0.18 });
  }

  return {
    play(kind) {
      // key sounds only: letters click, space and Enter thunk; no bell or milestone sounds
      if (kind === 'type') key();
      else if (kind === 'space' || kind === 'enter') space();
    },
    setVolume(v) {
      volume = Math.max(0, Math.min(1, Number(v) || 0));
      if (master) master.gain.value = volume;
    },
  };
})();
