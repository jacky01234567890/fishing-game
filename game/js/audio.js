// audio.js — every sound is synthesised with WebAudio: no audio files, no
// network. The context is created lazily on the first user gesture, as
// browsers require. Press M to mute.

let audioCtx = null;
let master = null;
let ambientTimer = 0;

function ensureAudio(G) {
  if (audioCtx) {
    if (audioCtx.state === 'suspended') audioCtx.resume();
    return;
  }
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return;
  audioCtx = new AC();
  master = audioCtx.createGain();
  master.gain.value = G.muted ? 0 : 0.5;
  master.connect(audioCtx.destination);
}

function setMuted(G, muted) {
  G.muted = muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
}

function tone(freq, dur, { type = 'sine', gain = 0.2, slideTo = null, delay = 0 } = {}) {
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime + delay;
  const osc = audioCtx.createOscillator();
  const g = audioCtx.createGain();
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

function noise(dur, { gain = 0.2, filterFreq = 1200, type = 'bandpass', delay = 0, slideTo = null } = {}) {
  if (!audioCtx) return;
  const t0 = audioCtx.currentTime + delay;
  const len = Math.max(1, Math.floor(audioCtx.sampleRate * dur));
  const buffer = audioCtx.createBuffer(1, len, audioCtx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
  const src = audioCtx.createBufferSource();
  src.buffer = buffer;
  const filter = audioCtx.createBiquadFilter();
  filter.type = type;
  filter.frequency.setValueAtTime(filterFreq, t0);
  if (slideTo) filter.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
  filter.Q.value = 0.9;
  const g = audioCtx.createGain();
  g.gain.setValueAtTime(0, t0);
  g.gain.linearRampToValueAtTime(gain, t0 + 0.02);
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  src.connect(filter).connect(g).connect(master);
  src.start(t0);
}

const sfx = {
  cast() { noise(0.45, { gain: 0.16, filterFreq: 500, slideTo: 2400 }); },
  splash(big = false) {
    noise(big ? 0.5 : 0.3, { gain: big ? 0.3 : 0.18, filterFreq: 900, type: 'lowpass' });
    tone(big ? 220 : 340, 0.18, { gain: 0.08, slideTo: 90 });
  },
  nibble() { tone(880, 0.07, { gain: 0.06, slideTo: 660 }); },
  bite() {
    tone(1320, 0.12, { type: 'triangle', gain: 0.22 });
    tone(1760, 0.16, { type: 'triangle', gain: 0.2, delay: 0.09 });
    noise(0.25, { gain: 0.2, filterFreq: 1100, type: 'lowpass' });
  },
  hook() { noise(0.2, { gain: 0.2, filterFreq: 700, slideTo: 2600 }); tone(520, 0.15, { gain: 0.12, slideTo: 780 }); },
  reelClick() { tone(2100 + Math.random() * 500, 0.03, { type: 'square', gain: 0.035 }); },
  strain() { tone(140, 0.22, { type: 'sawtooth', gain: 0.05, slideTo: 190 }); },
  snap() {
    noise(0.12, { gain: 0.3, filterFreq: 3200, type: 'highpass' });
    tone(900, 0.3, { gain: 0.14, slideTo: 160 });
  },
  escape() { tone(620, 0.4, { gain: 0.12, slideTo: 240 }); noise(0.4, { gain: 0.14, filterFreq: 800, type: 'lowpass' }); },
  catchJingle(rarity = 0) {
    const base = [523, 659, 784, 1047];
    base.forEach((f, i) => tone(f, 0.34, { type: 'triangle', gain: 0.18, delay: i * 0.11 }));
    if (rarity >= 2) [1319, 1568].forEach((f, i) => tone(f, 0.5, { type: 'triangle', gain: 0.16, delay: 0.46 + i * 0.13 }));
    if (rarity >= 4) tone(2093, 0.9, { type: 'sine', gain: 0.14, delay: 0.75 });
  },
  coin() { tone(1568, 0.09, { type: 'square', gain: 0.06 }); tone(2093, 0.22, { type: 'square', gain: 0.06, delay: 0.07 }); },
  click() { tone(740, 0.06, { type: 'triangle', gain: 0.1 }); },
  deny() { tone(220, 0.18, { type: 'triangle', gain: 0.12, slideTo: 180 }); },
  dayEnd() { [392, 523, 659, 523].forEach((f, i) => tone(f, 0.5, { type: 'triangle', gain: 0.14, delay: i * 0.22 })); },
};

// Gentle ambient bed: occasional birdsong by day, crickets and lapping water
// toward dusk. Called once per frame; schedules sparsely.
function updateAmbient(G, dt) {
  if (!audioCtx || G.muted) return;
  ambientTimer -= dt;
  if (ambientTimer > 0) return;
  ambientTimer = 1.6 + Math.random() * 3.4;
  const dusk = G.dayT > 0.78;
  if (dusk) {
    // cricket chirps
    for (let i = 0; i < 3; i++) tone(4200, 0.05, { gain: 0.018, delay: i * 0.09 });
  } else if (Math.random() < 0.75) {
    // two-note birdsong
    const f = 2400 + Math.random() * 1400;
    tone(f, 0.11, { gain: 0.035, slideTo: f * 1.25 });
    tone(f * 1.18, 0.13, { gain: 0.03, slideTo: f * 0.92, delay: 0.16 });
  }
  // soft water lap underneath everything
  noise(1.1, { gain: 0.028, filterFreq: 480, type: 'lowpass' });
}
