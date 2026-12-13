// scene.js — the painted backdrop: dawn-to-dusk sky, sun and moon, drifting
// clouds, two mountain ridges, a pine shore, mist, the lantern dock and the
// angler herself (with a rod that bends under load).


// Fixed ridge silhouettes generated once from the scenery RNG.
function ridge(baseY, amp, step) {
  const pts = [];
  let y = baseY;
  for (let x = -40; x <= W + 40; x += step) {
    y = clamp(y + (sceneryRng() - 0.5) * amp, baseY - amp, baseY + amp * 0.4);
    pts.push([x, y]);
  }
  return pts;
}
const RIDGE_FAR = ridge(330, 120, 92);
const RIDGE_NEAR = ridge(392, 74, 64);

const PINES = [];
for (let i = 0; i < 90; i++) {
  PINES.push({
    x: sceneryRng() * W,
    y: WATER_Y - 4 - sceneryRng() * 26,
    h: 34 + sceneryRng() * 58,
    w: 13 + sceneryRng() * 15,
  });
}
PINES.sort((a, b) => a.y - b.y);

function initSky(G) {
  G.clouds = [];
  for (let i = 0; i < 9; i++) {
    G.clouds.push({
      x: G.rng() * W, y: 36 + G.rng() * 170,
      scale: 0.6 + G.rng() * 1.1, speed: 3 + G.rng() * 7, puffs: 4 + Math.floor(G.rng() * 3),
    });
  }
  G.birds = [];
  for (let i = 0; i < 6; i++) {
    G.birds.push({ x: G.rng() * W, y: 70 + G.rng() * 150, speed: 16 + G.rng() * 18, phase: G.rng() * 9 });
  }
  G.stars = [];
  for (let i = 0; i < 110; i++) {
    G.stars.push({ x: G.rng() * W, y: G.rng() * 330, r: 0.7 + G.rng() * 1.5, phase: G.rng() * 9 });
  }
}

function drawSky(ctx, G, pal) {
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y + 30);
  grad.addColorStop(0, pal.skyTop);
  grad.addColorStop(0.55, pal.skyMid);
  grad.addColorStop(1, pal.skyLow);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Stars fade in at the two ends of the day.
  const starAlpha = clamp(1 - Math.sin(clamp(G.dayT, 0, 1) * Math.PI) * 1.6, 0, 0.9);
  if (starAlpha > 0.03) {
    ctx.save();
    for (const s of G.stars) {
      ctx.globalAlpha = starAlpha * (0.5 + 0.5 * Math.sin(G.t * 2.2 + s.phase));
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    // Crescent moon opposite the sun at dusk.
    if (G.dayT > 0.8) {
      const mx = 190, my = 92;
      ctx.save();
      ctx.globalAlpha = clamp((G.dayT - 0.8) / 0.16, 0, 1);
      ctx.fillStyle = '#f4ecd8';
      ctx.beginPath(); ctx.arc(mx, my, 24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = pal.skyTop;
      ctx.beginPath(); ctx.arc(mx + 11, my - 6, 21, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  drawSun(ctx, G, pal);
  drawClouds(ctx, G, pal);
  drawBirds(ctx, G);
}

function drawSun(ctx, G, pal) {
  const sun = sunPos(G.dayT);
  const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 190);
  glow.addColorStop(0, rgba('#fff2cf', 0.85));
  glow.addColorStop(0.25, rgba('#ffd9a0', 0.4));
  glow.addColorStop(1, 'rgba(255,200,130,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sun.x - 200, sun.y - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, 27, 0, Math.PI * 2);
  ctx.fill();
}

function drawClouds(ctx, G, pal) {
  ctx.save();
  const tint = mixColor('#ffffff', pal.skyLow, 0.45);
  for (const c of G.clouds) {
    const x = ((c.x + G.t * c.speed) % (W + 320)) - 160;
    ctx.fillStyle = tint;
    ctx.globalAlpha = 0.5;
    for (let p = 0; p < c.puffs; p++) {
      const px = x + (p - c.puffs / 2) * 34 * c.scale;
      const py = c.y + Math.sin(p * 1.7) * 7 * c.scale;
      const pr = (24 - Math.abs(p - c.puffs / 2) * 4) * c.scale;
      ctx.beginPath();
      ctx.ellipse(px, py, pr * 1.5, pr * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // warm underlight
    ctx.globalAlpha = 0.28;
    ctx.fillStyle = pal.skyLow;
    ctx.beginPath();
    ctx.ellipse(x, c.y + 13 * c.scale, 74 * c.scale, 11 * c.scale, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawBirds(ctx, G) {
  if (G.dayT > 0.9) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(30,42,60,0.75)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (const b of G.birds) {
    const x = ((b.x + G.t * b.speed) % (W + 120)) - 60;
    const y = b.y + Math.sin(G.t * 0.9 + b.phase) * 9;
    const flap = Math.sin(G.t * 7 + b.phase) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 11, y - flap);
    ctx.quadraticCurveTo(x - 4, y + 3, x, y);
    ctx.quadraticCurveTo(x + 4, y + 3, x + 11, y - flap);
    ctx.stroke();
  }
  ctx.restore();
}

function drawRidge(ctx, pts, color, snowColor) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(-40, WATER_Y + 4);
  for (const [x, y] of pts) ctx.lineTo(x, y);
  ctx.lineTo(W + 40, WATER_Y + 4);
  ctx.closePath();
  ctx.fill();
  if (snowColor) {
    ctx.fillStyle = snowColor;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x, y] = pts[i];
      if (y < pts[i - 1][1] && y < pts[i + 1][1] && y < 300) {
        ctx.beginPath();
        ctx.moveTo(x - 26, y + 30);
        ctx.lineTo(x, y + 2);
        ctx.lineTo(x + 26, y + 30);
        ctx.lineTo(x + 9, y + 22);
        ctx.lineTo(x, y + 30);
        ctx.lineTo(x - 11, y + 21);
        ctx.closePath();
        ctx.fill();
      }
    }
  }
}

function drawShore(ctx, G, pal) {
  drawRidge(ctx, RIDGE_FAR, pal.hillFar, 'rgba(255,250,240,0.85)');
  drawRidge(ctx, RIDGE_NEAR, pal.hillNear, null);

  // Pine forest along the far shore.
  for (const p of PINES) drawPine(ctx, p.x, p.y, p.h, p.w, pal.tree);

  // Shore strip.
  ctx.fillStyle = mixColor(pal.tree, '#000000', 0.12);
  ctx.fillRect(0, WATER_Y - 7, W, 9);

  // Mist bands drifting over the waterline, thickest at dawn and dusk.
  const mist = 0.1 + 0.22 * Math.abs(G.dayT - 0.5) * 2;
  ctx.save();
  for (let i = 0; i < 4; i++) {
    const y = WATER_Y - 16 + i * 15;
    const drift = Math.sin(G.t * 0.14 + i * 2.1) * 60;
    const grad = ctx.createLinearGradient(0, y - 12, 0, y + 12);
    grad.addColorStop(0, 'rgba(240,248,255,0)');
    grad.addColorStop(0.5, `rgba(240,248,255,${mist * (1 - i * 0.18)})`);
    grad.addColorStop(1, 'rgba(240,248,255,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(-80 + drift, y - 12, W + 160, 24);
  }
  ctx.restore();
}

function drawPine(ctx, x, y, h, w, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 1.6, y - h * 0.16, 3.2, h * 0.16);
  for (let tier = 0; tier < 3; tier++) {
    const ty = y - h * (0.12 + tier * 0.27);
    const tw = w * (1 - tier * 0.26);
    ctx.beginPath();
    ctx.moveTo(x - tw / 2, ty);
    ctx.lineTo(x, ty - h * 0.42);
    ctx.lineTo(x + tw / 2, ty);
    ctx.closePath();
    ctx.fill();
  }
}

// ---------------------------------------------------------------- dock ----
function drawDock(ctx, G, pal) {
  const deckY = DOCK_Y;
  // Posts going into the water, with reflections.
  ctx.fillStyle = '#4a3626';
  for (const px of [36, 150, 262, 356]) {
    ctx.fillRect(px, deckY - 4, 15, 120);
    ctx.fillStyle = 'rgba(60,44,30,0.4)';
    ctx.fillRect(px + 2, deckY + 112, 11, 44);
    ctx.fillStyle = '#4a3626';
  }
  // Deck planks with perspective-ish taper.
  const grad = ctx.createLinearGradient(0, deckY - 16, 0, deckY + 16);
  grad.addColorStop(0, '#9a7148');
  grad.addColorStop(1, '#6e4f30');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-10, deckY - 8);
  ctx.lineTo(398, deckY - 14);
  ctx.lineTo(412, deckY + 12);
  ctx.lineTo(-10, deckY + 20);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(52,36,20,0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 11; i++) {
    const x = 6 + i * 38;
    ctx.beginPath();
    ctx.moveTo(x, deckY - 9 - i * 0.5);
    ctx.lineTo(x + 8, deckY + 17);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(255,220,170,0.18)';
  ctx.fillRect(-10, deckY - 10, 412, 4);

  drawLanternPost(ctx, G, 66, deckY - 8);
  drawLanternPost(ctx, G, 372, deckY - 12);
  drawProps(ctx, G);
}

function drawLanternPost(ctx, G, x, baseY) {
  const topY = baseY - 128;
  ctx.strokeStyle = '#3d2c1e';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, baseY);
  ctx.lineTo(x, topY);
  ctx.stroke();
  // The lantern itself glows harder as the light fails.
  const glowStrength = 0.35 + 0.65 * clamp(Math.abs(G.dayT - 0.5) * 2, 0, 1);
  const flicker = 0.9 + 0.1 * Math.sin(G.t * 11 + x);
  const glow = ctx.createRadialGradient(x, topY + 16, 2, x, topY + 16, 74);
  glow.addColorStop(0, `rgba(255,196,96,${0.75 * glowStrength * flicker})`);
  glow.addColorStop(1, 'rgba(255,160,60,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x - 80, topY - 64, 160, 160);
  // Reflection streak on the water.
  ctx.save();
  ctx.globalAlpha = 0.3 * glowStrength;
  ctx.fillStyle = '#ffb35c';
  for (let i = 0; i < 7; i++) {
    const ry = DOCK_Y + 34 + i * 15;
    const rw = 7 + i * 3 + Math.sin(G.t * 3 + i * 1.8 + x) * 3;
    ctx.fillRect(x - rw / 2, ry, rw, 3.4);
  }
  ctx.restore();

  ctx.fillStyle = '#2c2016';
  ctx.beginPath();
  ctx.moveTo(x - 15, topY + 2);
  ctx.lineTo(x, topY - 13);
  ctx.lineTo(x + 15, topY + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(x - 10, topY + 2, 20, 27);
  ctx.fillStyle = '#fff3cf';
  ctx.fillRect(x - 5, topY + 6, 10, 19);
  ctx.strokeStyle = '#2c2016';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(x - 10, topY + 2, 20, 27);
  ctx.beginPath();
  ctx.moveTo(x, topY + 2);
  ctx.lineTo(x, topY + 29);
  ctx.stroke();
}

function drawProps(ctx, G) {
  const deckY = DOCK_Y;
  // Bucket with the day's catch peeking out.
  ctx.fillStyle = '#7a8894';
  ctx.beginPath();
  ctx.moveTo(150, deckY - 34);
  ctx.lineTo(196, deckY - 34);
  ctx.lineTo(190, deckY - 2);
  ctx.lineTo(156, deckY - 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#98a8b4';
  ctx.fillRect(148, deckY - 38, 50, 7);
  if (G.dayCatches > 0) {
    ctx.fillStyle = '#8fb7c9';
    ctx.beginPath();
    ctx.ellipse(166, deckY - 40, 13, 6, -0.5, 0, Math.PI * 2);
    ctx.ellipse(184, deckY - 41, 11, 5, 0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  // Tackle box.
  ctx.fillStyle = '#b84a3a';
  ctx.fillRect(104, deckY - 26, 44, 24);
  ctx.fillStyle = '#d4604c';
  ctx.fillRect(104, deckY - 32, 44, 9);
  ctx.fillStyle = '#f2d492';
  ctx.fillRect(121, deckY - 24, 10, 7);
  // Coiled spare line + a thermos.
  ctx.strokeStyle = '#d8c9a8';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(322, deckY - 6, 17, 6, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(322, deckY - 9, 12, 4.4, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#3f7d8c';
  ctx.fillRect(336, deckY - 30, 13, 28);
  ctx.fillStyle = '#d8e6ea';
  ctx.fillRect(338, deckY - 36, 9, 7);
}

// -------------------------------------------------------------- angler ----
// Pose is driven by G.pose: { lean, rodLift, rodBend, armSwing } set by the
// cast/fight logic. Returns the rod tip so line drawing can anchor to it.
function rodGeometry(G) {
  const pose = G.pose || { lean: 0, rodLift: 0, rodBend: 0 };
  const hipX = DOCK_X + pose.lean * 14;
  const hipY = DOCK_Y - 62;
  const shoulderX = hipX + 6 + pose.lean * 12;
  const shoulderY = hipY - 44;
  const handX = shoulderX + 34;
  const handY = shoulderY + 26 - pose.rodLift * 16;
  const rodLen = 228;
  const baseAngle = -0.78 - pose.rodLift * 0.55 + pose.lean * 0.1;
  const bend = pose.rodBend;
  // Tip follows a quadratic bend: the more load, the more it curls down.
  const tipAngle = baseAngle + bend * 0.85;
  const midX = handX + Math.cos(baseAngle + bend * 0.3) * rodLen * 0.55;
  const midY = handY + Math.sin(baseAngle + bend * 0.3) * rodLen * 0.55;
  const tipX = midX + Math.cos(tipAngle) * rodLen * 0.48;
  const tipY = midY + Math.sin(tipAngle) * rodLen * 0.48;
  return { hipX, hipY, shoulderX, shoulderY, handX, handY, midX, midY, tipX, tipY, baseAngle };
}

function drawAngler(ctx, G) {
  const pose = G.pose || { lean: 0, rodLift: 0, rodBend: 0 };
  const geo = rodGeometry(G);
  G.rodTip = { x: geo.tipX, y: geo.tipY };
  const bob = Math.sin(G.t * 1.8) * 1.4;
  const { hipX, hipY, shoulderX, shoulderY, handX, handY } = geo;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  // Soft shadow on the deck.
  ctx.fillStyle = 'rgba(30,20,10,0.3)';
  ctx.beginPath();
  ctx.ellipse(DOCK_X + 8, DOCK_Y + 4, 44, 8, 0, 0, Math.PI * 2);
  ctx.fill();

  // Legs + boots (braced stance, wider when fighting).
  const brace = clamp(Math.abs(pose.lean), 0, 1) * 10;
  ctx.strokeStyle = '#3c4a5e';
  ctx.lineWidth = 13;
  ctx.beginPath();
  ctx.moveTo(hipX - 4, hipY);
  ctx.lineTo(DOCK_X - 20 - brace, DOCK_Y - 8);
  ctx.moveTo(hipX + 6, hipY);
  ctx.lineTo(DOCK_X + 26 + brace, DOCK_Y - 8);
  ctx.stroke();
  ctx.fillStyle = '#2c2016';
  ctx.fillRect(DOCK_X - 36 - brace, DOCK_Y - 11, 27, 10);
  ctx.fillRect(DOCK_X + 14 + brace, DOCK_Y - 11, 29, 10);

  // Jacket torso.
  const torsoGrad = ctx.createLinearGradient(shoulderX, shoulderY, hipX, hipY + 14);
  torsoGrad.addColorStop(0, '#e08a3c');
  torsoGrad.addColorStop(1, '#c46a28');
  ctx.fillStyle = torsoGrad;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 17, shoulderY - 4 + bob * 0.3);
  ctx.quadraticCurveTo(shoulderX + 20, shoulderY - 8 + bob * 0.3, shoulderX + 17, shoulderY + 22);
  ctx.lineTo(hipX + 15, hipY + 14);
  ctx.lineTo(hipX - 15, hipY + 14);
  ctx.quadraticCurveTo(shoulderX - 19, shoulderY + 20, shoulderX - 17, shoulderY - 4 + bob * 0.3);
  ctx.closePath();
  ctx.fill();
  // Vest pockets + zip.
  ctx.strokeStyle = 'rgba(90,48,16,0.7)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 3, shoulderY - 2);
  ctx.lineTo(hipX + 2, hipY + 12);
  ctx.stroke();
  ctx.fillStyle = 'rgba(90,48,16,0.45)';
  ctx.fillRect(shoulderX - 13, hipY - 12, 13, 11);
  ctx.fillRect(shoulderX + 7, hipY - 12, 13, 11);

  // Scarf fluttering in the lake breeze.
  ctx.strokeStyle = '#b84a5e';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(shoulderX - 6, shoulderY - 8);
  ctx.quadraticCurveTo(
    shoulderX - 34, shoulderY - 4 + Math.sin(G.t * 3.4) * 5,
    shoulderX - 52, shoulderY + 8 + Math.sin(G.t * 3.4 + 1) * 7,
  );
  ctx.stroke();

  // Head, hair, wide-brim hat.
  const headX = shoulderX + 5;
  const headY = shoulderY - 26 + bob * 0.4;
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(headX, headY, 15, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3a26';
  ctx.beginPath();
  ctx.arc(headX - 6, headY - 3, 13, Math.PI * 0.7, Math.PI * 1.75);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX - 15, headY + 12, 6, 13, 0.25, 0, Math.PI * 2);
  ctx.fill();
  // Eye + determined smile.
  ctx.fillStyle = '#26303c';
  ctx.beginPath();
  ctx.arc(headX + 8, headY - 1, 2, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(headX + 8, headY + 5, 5, 0.15, 1.5);
  ctx.stroke();
  // Hat.
  ctx.fillStyle = '#d8b878';
  ctx.beginPath();
  ctx.ellipse(headX + 2, headY - 11, 27, 7, -0.08, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(headX, headY - 16, 15, 11, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#b84a5e';
  ctx.fillRect(headX - 15, headY - 15, 30, 5);

  // Far arm to the reel, near arm up the rod.
  ctx.strokeStyle = '#c46a28';
  ctx.lineWidth = 11;
  ctx.beginPath();
  ctx.moveTo(shoulderX + 8, shoulderY + 8);
  ctx.quadraticCurveTo(shoulderX + 30, shoulderY + 30, handX - 4, handY + 8);
  ctx.stroke();
  ctx.strokeStyle = '#e08a3c';
  ctx.beginPath();
  ctx.moveTo(shoulderX + 12, shoulderY + 4);
  ctx.quadraticCurveTo(shoulderX + 36, shoulderY + 12, handX + 8, handY - 4);
  ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath();
  ctx.arc(handX + 8, handY - 4, 6.5, 0, Math.PI * 2);
  ctx.arc(handX - 4, handY + 8, 6, 0, Math.PI * 2);
  ctx.fill();

  // Rod: cork handle, reel, then the bending blank with guide rings.
  ctx.strokeStyle = '#8a5a34';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(handX - Math.cos(geo.baseAngle) * 26, handY - Math.sin(geo.baseAngle) * 26);
  ctx.lineTo(handX + Math.cos(geo.baseAngle) * 22, handY + Math.sin(geo.baseAngle) * 22);
  ctx.stroke();
  // Reel spool (spins while reeling).
  const reelX = handX - 2, reelY = handY + 14;
  ctx.fillStyle = '#3c4654';
  ctx.beginPath();
  ctx.arc(reelX, reelY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9d4dc';
  ctx.lineWidth = 2.4;
  const spin = G.reelSpin || 0;
  for (let i = 0; i < 3; i++) {
    const a = spin + (i * Math.PI * 2) / 3;
    ctx.beginPath();
    ctx.moveTo(reelX, reelY);
    ctx.lineTo(reelX + Math.cos(a) * 9, reelY + Math.sin(a) * 9);
    ctx.stroke();
  }

  const blankGrad = ctx.createLinearGradient(handX, handY, geo.tipX, geo.tipY);
  blankGrad.addColorStop(0, '#5e4630');
  blankGrad.addColorStop(1, '#8a6a44');
  ctx.strokeStyle = blankGrad;
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(handX, handY);
  ctx.quadraticCurveTo(geo.midX, geo.midY, geo.tipX, geo.tipY);
  ctx.stroke();
  ctx.lineWidth = 2;
  ctx.strokeStyle = 'rgba(255,230,190,0.5)';
  ctx.beginPath();
  ctx.moveTo(handX, handY - 2);
  ctx.quadraticCurveTo(geo.midX, geo.midY - 2, geo.tipX, geo.tipY - 1);
  ctx.stroke();
  // Guide rings along the blank.
  ctx.strokeStyle = '#d8e2ea';
  ctx.lineWidth = 1.8;
  for (const f of [0.3, 0.55, 0.78, 0.94]) {
    const px = lerp(lerp(handX, geo.midX, f), lerp(geo.midX, geo.tipX, f), f);
    const py = lerp(lerp(handY, geo.midY, f), lerp(geo.midY, geo.tipY, f), f);
    ctx.beginPath();
    ctx.arc(px, py + 4, 3.4 - f * 1.4, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
  return geo;
}

// Fishing line from rod tip to a point, with sag that vanishes under tension.
function drawLine(ctx, from, to, tension01, color = 'rgba(245,250,255,0.9)') {
  const sag = lerp(46, 2, clamp(tension01, 0, 1));
  const midX = (from.x + to.x) / 2;
  const midY = (from.y + to.y) / 2 + sag;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1.7;
  ctx.beginPath();
  ctx.moveTo(from.x, from.y);
  ctx.quadraticCurveTo(midX, midY, to.x, to.y);
  ctx.stroke();
  ctx.restore();
}

