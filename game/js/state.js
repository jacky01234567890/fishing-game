// state.js — shared constants, seeded RNG, small math/drawing helpers and the
// single mutable game-state object every other module reads and writes.

const W = 1280;
const H = 720;
const WATER_Y = 438;          // horizon line where lake meets shore
const DOCK_X = 268;           // angler stands here
const DOCK_Y = 486;           // dock deck height (angler's boots)
const DAY_SECONDS = 210;      // one full dawn -> dusk day
const QUOTA_COINS = 650;      // coins the lantern keeper asks for each day

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => t * t * (3 - 2 * t);
const easeOut = (t) => 1 - Math.pow(1 - t, 3);
const dist2 = (x1, y1, x2, y2) => (x2 - x1) ** 2 + (y2 - y1) ** 2;

// Deterministic PRNG (mulberry32) so ?seed= runs and screenshot staging are
// reproducible frame for frame.
function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// A second, independent stream used only for scenery so gameplay rolls never
// shift the trees around.
const sceneryRng = makeRng(0x1a2b3c4d);

function hexRgb(hex) {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixColor(c1, c2, t) {
  const a = hexRgb(c1), b = hexRgb(c2);
  const r = Math.round(lerp(a[0], b[0], t));
  const g = Math.round(lerp(a[1], b[1], t));
  const bl = Math.round(lerp(a[2], b[2], t));
  return `rgb(${r},${g},${bl})`;
}

function rgba(hex, alpha) {
  const [r, g, b] = hexRgb(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

// Rounded rectangle path (ctx.roundRect exists in Chrome, but spelling it out
// keeps the game working in older engines too).
function rr(ctx, x, y, w, h, r) {
  const rad = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + rad, y);
  ctx.lineTo(x + w - rad, y);
  ctx.arcTo(x + w, y, x + w, y + rad, rad);
  ctx.lineTo(x + w, y + h - rad);
  ctx.arcTo(x + w, y + h, x + w - rad, y + h, rad);
  ctx.lineTo(x + rad, y + h);
  ctx.arcTo(x, y + h, x, y + h - rad, rad);
  ctx.lineTo(x, y + rad);
  ctx.arcTo(x, y, x + rad, y, rad);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, fill = 'rgba(12,22,38,0.78)', stroke = 'rgba(255,214,150,0.35)') {
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 4;
  rr(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.restore();
}

function text(ctx, str, x, y, size, color = '#fff7e8', align = 'left', weight = 700, font = 'Georgia, "Times New Roman", serif') {
  ctx.save();
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

function shadowText(ctx, str, x, y, size, color = '#fff7e8', align = 'center', weight = 700) {
  ctx.save();
  ctx.font = `${weight} ${size}px Georgia, "Times New Roman", serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0,0,0,0.55)';
  ctx.shadowBlur = 6;
  ctx.shadowOffsetY = 2;
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
  ctx.restore();
}

const fmtCoins = (n) => `${Math.round(n).toLocaleString('en-US')} coins`;
const fmtWeight = (kg) => (kg < 1 ? `${Math.round(kg * 1000)} g` : `${kg.toFixed(2)} kg`);

// Phases of the day. `t` is 0 at dawn, 1 at dusk.
const PHASES = [
  { name: 'Dawn', until: 0.22 },
  { name: 'Morning', until: 0.45 },
  { name: 'Afternoon', until: 0.68 },
  { name: 'Golden Hour', until: 0.88 },
  { name: 'Dusk', until: 1.01 },
];

function phaseAt(dayT) {
  for (const p of PHASES) if (dayT < p.until) return p.name;
  return 'Dusk';
}

// Fresh state for a whole run (persists across days: coins, log, upgrades).
function newRun(seed) {
  return {
    seed,
    rng: makeRng(seed),
    mode: 'title',        // title | play | catch | log | help | shop | dayend
    returnMode: 'title',  // where log/help return to
    shot: null,           // screenshot staging name, if any
    t: 0,                 // global animation clock (seconds)
    day: 1,
    dayT: 0.04,           // 0 dawn .. 1 dusk
    coins: 40,
    dayCoins: 0,
    catches: 0,
    dayCatches: 0,
    quota: QUOTA_COINS,
    bait: 1,              // index into BAITS
    upgrades: { rod: 0, line: 0, lure: 0 },
    log: {},              // speciesId -> {count, bestKg, totalCoins}
    records: {},          // speciesId -> best kg ever
    message: '',
    messageT: 0,
    shake: 0,
    muted: false,
    cast: null,           // active cast / waiting / fight object (cast.js, fight.js)
    lastCatch: null,
    buttons: [],          // clickable rects registered while drawing
    particles: [],
    ripples: [],
    shadows: [],          // fish shadows cruising under the surface
    clouds: [],
    birds: [],
    stars: [],
    toast: null,
  };
}

function resetDay(G) {
  G.dayT = 0.02;
  G.dayCoins = 0;
  G.dayCatches = 0;
  // callers assign a fresh cast; G.cast must never be null during play
  G.quota = QUOTA_COINS + (G.day - 1) * 220;
  G.message = `Day ${G.day} — the lantern keeper wants ${G.quota} coins of fish by dusk.`;
  G.messageT = 5;
}

function say(G, msg, seconds = 3.2) {
  G.message = msg;
  G.messageT = seconds;
}

function spawnParticles(G, x, y, n, opts = {}) {
  const {
    color = '#dff4ff', speed = 130, life = 0.7, size = 3, gravity = 420, spread = Math.PI,
    angle = -Math.PI / 2,
  } = opts;
  for (let i = 0; i < n; i++) {
    const a = angle + (G.rng() - 0.5) * spread;
    const v = speed * (0.35 + G.rng() * 0.9);
    G.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: life * (0.5 + G.rng() * 0.8),
      maxLife: life,
      size: size * (0.5 + G.rng()),
      color,
      gravity,
    });
  }
  if (G.particles.length > 420) G.particles.splice(0, G.particles.length - 420);
}

function spawnRipple(G, x, y, maxR = 46, strength = 1) {
  G.ripples.push({ x, y, r: 4, maxR, life: 0, maxLife: 1.6, strength });
  if (G.ripples.length > 60) G.ripples.shift();
}

function updateFx(G, dt) {
  for (const p of G.particles) {
    p.life -= dt;
    p.vy += p.gravity * dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
  }
  G.particles = G.particles.filter((p) => p.life > 0);
  for (const r of G.ripples) {
    r.life += dt;
    r.r = 4 + (r.maxR - 4) * easeOut(clamp(r.life / r.maxLife, 0, 1));
  }
  G.ripples = G.ripples.filter((r) => r.life < r.maxLife);
  if (G.messageT > 0) G.messageT -= dt;
  if (G.shake > 0) G.shake = Math.max(0, G.shake - dt * 26);
}
