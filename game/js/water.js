// water.js — the lake surface: gradient body, sun/moon glitter path,
// drifting ripple rings, lily pads, reeds, and the dark silhouettes of fish
// cruising underneath (which hint where the action is).


// Fixed scenery: lily pads and reed clumps placed once from the scenery RNG.
const LILIES = [];
for (let i = 0; i < 26; i++) {
  LILIES.push({
    x: 420 + sceneryRng() * 820,
    y: WATER_Y + 46 + sceneryRng() * 220,
    r: 9 + sceneryRng() * 20,
    flower: sceneryRng() < 0.28,
    phase: sceneryRng() * Math.PI * 2,
  });
}
const REEDS = [];
for (let i = 0; i < 46; i++) {
  const left = i < 26;
  REEDS.push({
    x: left ? 8 + sceneryRng() * 150 : 1050 + sceneryRng() * 220,
    y: WATER_Y + 96 + sceneryRng() * 190,
    h: 42 + sceneryRng() * 64,
    lean: (sceneryRng() - 0.5) * 14,
    phase: sceneryRng() * Math.PI * 2,
  });
}

// Palette stops across the day for sky and water. scene.js shares these.
const DAY_PALETTES = [
  { t: 0.0, skyTop: '#2e4470', skyMid: '#7d7fb8', skyLow: '#f6b17a', sun: '#ffd9a0', waterTop: '#4a6b8a', waterDeep: '#1d3350', hillFar: '#5a6d9e', hillNear: '#33456b', tree: '#22334f' },
  { t: 0.28, skyTop: '#4a90c4', skyMid: '#8fc7e8', skyLow: '#e8f3e0', sun: '#fff3c4', waterTop: '#4f93b8', waterDeep: '#1f4d6e', hillFar: '#7ba3b8', hillNear: '#446b7a', tree: '#2c4f42' },
  { t: 0.55, skyTop: '#3f8fd2', skyMid: '#9fd4ef', skyLow: '#fdf0d0', sun: '#fff8d8', waterTop: '#57a3c4', waterDeep: '#20506e', hillFar: '#84aec0', hillNear: '#4a7568', tree: '#2f5747' },
  { t: 0.8, skyTop: '#5a5fa8', skyMid: '#d98a7a', skyLow: '#ffb35c', sun: '#ffbe6e', waterTop: '#7a6a8a', waterDeep: '#2a3054', hillFar: '#7a6488', hillNear: '#453a5e', tree: '#2a2f47' },
  { t: 1.0, skyTop: '#1c2447', skyMid: '#4a4470', skyLow: '#c96f4a', sun: '#ff9a5c', waterTop: '#3c4470', waterDeep: '#141c38', hillFar: '#453f66', hillNear: '#2a2747', tree: '#1a1e33' },
];

function paletteAt(dayT) {
  const stops = DAY_PALETTES;
  if (dayT <= stops[0].t) return stops[0];
  for (let i = 1; i < stops.length; i++) {
    if (dayT <= stops[i].t) {
      const a = stops[i - 1], b = stops[i];
      const f = (dayT - a.t) / (b.t - a.t);
      const out = { t: dayT };
      for (const k of Object.keys(a)) if (k !== 't') out[k] = mixColor(a[k], b[k], f);
      return out;
    }
  }
  return stops[stops.length - 1];
}

// Where the sun sits: rises left-of-centre, sets right-of-centre.
function sunPos(dayT) {
  const x = lerp(360, 980, dayT);
  const y = 350 - Math.sin(clamp(dayT, 0, 1) * Math.PI) * 265;
  return { x, y };
}

function drawWater(ctx, G, pal) {
  const grad = ctx.createLinearGradient(0, WATER_Y, 0, H);
  grad.addColorStop(0, pal.waterTop);
  grad.addColorStop(0.4, pal.waterTop);
  grad.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = grad;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Horizon glow line.
  ctx.fillStyle = rgba('#ffffff', 0.22);
  ctx.fillRect(0, WATER_Y, W, 2);

  drawGlitter(ctx, G, pal);
  drawShadows(ctx, G);
  drawWaveLines(ctx, G);
  drawLilies(ctx, G);
  drawRipples(ctx, G);
}

// The sun's reflection: a shimmering column of short dashes under the sun.
function drawGlitter(ctx, G, pal) {
  const sun = sunPos(G.dayT);
  const strength = G.dayT < 0.06 || G.dayT > 0.94 ? 0.55 : 1;
  ctx.save();
  ctx.lineCap = 'round';
  for (let row = 0; row < 30; row++) {
    const y = WATER_Y + 8 + row * 9.2;
    const spread = 26 + row * 4.6;
    const wobble = Math.sin(G.t * 1.7 + row * 1.93) * 16;
    const dashes = 3 + (row % 3);
    for (let d = 0; d < dashes; d++) {
      const fx = ((row * 37 + d * 61) % 100) / 100 - 0.5;
      const x = sun.x + wobble + fx * spread * 2;
      const len = 12 + ((row * 13 + d * 29) % 26);
      const twinkle = 0.35 + 0.65 * Math.abs(Math.sin(G.t * 2.6 + row * 2.1 + d * 1.7));
      ctx.strokeStyle = pal.sun;
      ctx.globalAlpha = 0.34 * strength * twinkle * (1 - row / 42);
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(x - len / 2, y);
      ctx.lineTo(x + len / 2, y);
      ctx.stroke();
    }
  }
  ctx.restore();
}

// Gentle horizontal wave strokes across the whole lake.
function drawWaveLines(ctx, G) {
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 64; i++) {
    const seed = i * 97.31;
    const y = WATER_Y + 14 + ((seed * 7) % 258);
    const speed = 6 + (i % 5) * 3;
    const x = ((seed * 13 + G.t * speed) % (W + 160)) - 80;
    const len = 22 + (i % 7) * 9;
    const depthFade = clamp((y - WATER_Y) / 260, 0.15, 1);
    ctx.strokeStyle = `rgba(230,246,255,${0.1 * depthFade + 0.05 * Math.sin(G.t * 2 + i)})`;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 2.5, x + len, y);
    ctx.stroke();
  }
  ctx.restore();
}

// Fish shadows cruising below the surface. They drift, turn at the edges,
// and occasionally rise toward a waiting bobber (handled in cast.js by
// nudging shadow targets).
function initShadows(G) {
  G.shadows = [];
  for (let i = 0; i < 9; i++) {
    const sp = SPECIES[Math.floor(G.rng() * 7)];
    G.shadows.push({
      sp,
      x: 460 + G.rng() * 740,
      y: WATER_Y + 60 + G.rng() * 190,
      vx: (G.rng() < 0.5 ? -1 : 1) * (14 + G.rng() * 26),
      size: 44 + G.rng() * 66,
      phase: G.rng() * Math.PI * 2,
      target: null,
    });
  }
}

function updateShadows(G, dt) {
  for (const s of G.shadows) {
    if (s.target) {
      const dx = s.target.x - s.x;
      const dy = s.target.y - s.y;
      s.vx = clamp(dx * 1.4, -90, 90);
      s.y += clamp(dy * 1.6, -46, 46) * dt;
    }
    s.x += s.vx * dt;
    s.y += Math.sin(G.t * 0.9 + s.phase) * 5 * dt;
    if (s.x < 400) s.vx = Math.abs(s.vx);
    if (s.x > 1230) s.vx = -Math.abs(s.vx);
    s.y = clamp(s.y, WATER_Y + 34, H - 36);
  }
}

function drawShadows(ctx, G) {
  for (const s of G.shadows) {
    const flip = s.vx >= 0 ? 1 : -1;
    drawFish(ctx, s.sp, s.x, s.y, s.size, {
      flip, bend: Math.sin(G.t * 3.2 + s.phase) * 0.5, t: G.t + s.phase, silhouette: true, alpha: 0.8,
    });
  }
}

function drawLilies(ctx, G) {
  for (const l of LILIES) {
    const bob = Math.sin(G.t * 1.3 + l.phase) * 1.6;
    ctx.save();
    ctx.translate(l.x, l.y + bob);
    ctx.fillStyle = 'rgba(46,110,72,0.9)';
    ctx.beginPath();
    ctx.ellipse(0, 0, l.r, l.r * 0.36, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(0, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = 'rgba(84,160,102,0.85)';
    ctx.beginPath();
    ctx.ellipse(-l.r * 0.18, -l.r * 0.08, l.r * 0.62, l.r * 0.2, -0.2, 0, Math.PI * 2);
    ctx.fill();
    if (l.flower) {
      ctx.fillStyle = '#f7b8d0';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * 4.5, Math.sin(a) * 2.4 - 2, 4.6, 3, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.arc(0, -2.4, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }
}

function drawReeds(ctx, G) {
  ctx.save();
  ctx.lineCap = 'round';
  for (const r of REEDS) {
    const sway = Math.sin(G.t * 1.4 + r.phase) * 4;
    for (let blade = -1; blade <= 1; blade++) {
      const bx = r.x + blade * 5;
      const topX = bx + r.lean + sway + blade * 7;
      const topY = r.y - r.h * (1 - Math.abs(blade) * 0.18);
      ctx.strokeStyle = blade === 0 ? 'rgba(52,96,64,0.95)' : 'rgba(70,124,80,0.9)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(bx, r.y + 8);
      ctx.quadraticCurveTo(bx + r.lean * 0.3, r.y - r.h * 0.55, topX, topY);
      ctx.stroke();
      if (blade === 0) {
        // cattail head
        ctx.fillStyle = '#7a5230';
        ctx.beginPath();
        ctx.ellipse(topX, topY + 9, 3.4, 10, 0.12, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // reflection tick
    ctx.strokeStyle = 'rgba(120,180,140,0.25)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(r.x - 8, r.y + 12);
    ctx.lineTo(r.x + 8, r.y + 12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRipples(ctx, G) {
  ctx.save();
  for (const r of G.ripples) {
    const f = r.life / r.maxLife;
    ctx.strokeStyle = `rgba(235,250,255,${0.55 * (1 - f) * r.strength})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, r.r, r.r * 0.32, 0, 0, Math.PI * 2);
    ctx.stroke();
    if (r.r > 16) {
      ctx.strokeStyle = `rgba(235,250,255,${0.3 * (1 - f) * r.strength})`;
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.2, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  ctx.restore();
}

function drawParticles(ctx, G) {
  ctx.save();
  for (const p of G.particles) {
    const f = clamp(p.life / p.maxLife, 0, 1);
    ctx.globalAlpha = f;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size * (0.5 + f * 0.5), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
