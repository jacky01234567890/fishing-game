// cast.js — aiming, the power/angle cast, the bobber's wait, nibbles and
// the bite. The fight itself lives in fight.js; this module hands over to
// it the moment the hook sets.


// Where a cast of `distanceM` metres lands on screen. Farther casts land
// further right and higher up (perspective toward the far shore).
function landingPoint(distanceM) {
  const f = clamp((distanceM - 4) / 30, 0, 1);
  return { x: lerp(478, 1172, f), y: lerp(622, 470, f) };
}

function newCast() {
  return {
    phase: 'aim',       // aim | charging | flying | waiting | bite | fight | done
    angle: 44,          // degrees
    power: 0,           // 0..100 while charging
    powerDir: 1,
    chargeT: 0,
    flyT: 0,
    from: null,
    to: null,
    distanceM: 0,
    bobber: null,       // {x, y, dip}
    waitT: 0,
    biteAt: 0,
    nibbleAt: 0,
    biteWindow: 0,
    fish: null,         // rolled at the bite
    fight: null,
    resultT: 0,
  };
}

// Predicted distance for the current angle/power. 45 degrees flies furthest;
// flat or sky-high casts fall short, which is the aiming skill.
function castDistance(angleDeg, power) {
  const arc = Math.sin((2 * angleDeg * Math.PI) / 180);
  return 4 + (power / 100) * 30 * clamp(arc, 0.25, 1);
}

function startCharge(G) {
  const c = G.cast;
  c.phase = 'charging';
  c.power = 0;
  c.powerDir = 1;
  c.chargeT = 0;
}

function releaseCast(G) {
  const c = G.cast;
  c.phase = 'flying';
  c.flyT = 0;
  c.distanceM = castDistance(c.angle, c.power);
  c.from = { ...G.rodTip };
  c.to = landingPoint(c.distanceM);
  sfx.cast();
}

function landBobber(G) {
  const c = G.cast;
  c.phase = 'waiting';
  c.bobber = { x: c.to.x, y: c.to.y, dip: 0 };
  c.waitT = 0;
  // Better bait matches bite sooner; the lure upgrade shortens every wait.
  const base = 3.2 + G.rng() * 4.6;
  c.biteAt = base * (1 - G.upgrades.lure * 0.1);
  c.nibbleAt = 0.9 + G.rng() * 1.4;
  spawnParticles(G, c.to.x, c.to.y, 22, { speed: 120, life: 0.65, size: 3.2 });
  spawnRipple(G, c.to.x, c.to.y, 58, 1);
  spawnRipple(G, c.to.x, c.to.y, 34, 0.8);
  sfx.splash(false);
  say(G, `${c.distanceM.toFixed(0)} m cast — ${BAITS[G.bait].name} settling… watch the bobber.`, 2.6);
  // Send a shadow cruising over to investigate.
  const curious = G.shadows[Math.floor(G.rng() * G.shadows.length)];
  if (curious) curious.target = { x: c.to.x - 30, y: c.to.y + 26 };
}

function clearShadowTargets(G) {
  for (const s of G.shadows) s.target = null;
}

// Returns an event string for main.js: 'hooked' | 'scared' | 'missed' | null.
function updateCast(G, dt, input) {
  const c = G.cast;
  if (!c) return null;

  if (c.phase === 'aim' || c.phase === 'charging') {
    // Angle: mouse height or arrow keys / W-S.
    if (input.mouseMoved) c.angle = clamp(lerp(24, 66, 1 - input.y / 720), 24, 66);
    if (input.keyDown('arrowup', 'w')) c.angle = clamp(c.angle + 34 * dt, 24, 66);
    if (input.keyDown('arrowdown', 's')) c.angle = clamp(c.angle - 34 * dt, 24, 66);
    if (c.phase === 'charging') {
      c.chargeT += dt;
      c.power += c.powerDir * dt * 118;
      if (c.power >= 100) { c.power = 100; c.powerDir = -1; }
      if (c.power <= 0 && c.chargeT > 0.25) { c.power = 0; c.powerDir = 1; }
    }
    return null;
  }

  if (c.phase === 'flying') {
    c.flyT += dt / 0.95;
    if (c.flyT >= 1) landBobber(G);
    return null;
  }

  if (c.phase === 'waiting') {
    c.waitT += dt;
    c.bobber.dip = Math.max(0, c.bobber.dip - dt * 3);
    if (c.waitT >= c.nibbleAt && c.waitT < c.biteAt - 0.4) {
      c.nibbleAt = c.waitT + 0.8 + G.rng() * 1.6;
      c.bobber.dip = 1;
      spawnRipple(G, c.bobber.x, c.bobber.y, 30, 0.55);
      sfx.nibble();
    }
    if (c.waitT >= c.biteAt) {
      c.phase = 'bite';
      c.biteWindow = 0.9;
      c.fish = rollFish(G, rollSpecies(G, c.distanceM));
      c.bobber.dip = 2.2;
      spawnParticles(G, c.bobber.x, c.bobber.y, 26, { speed: 150, life: 0.7, size: 3.4 });
      spawnRipple(G, c.bobber.x, c.bobber.y, 72, 1);
      sfx.bite();
      G.shake = Math.max(G.shake, 3);
      return 'bite';
    }
    return null;
  }

  if (c.phase === 'bite') {
    c.biteWindow -= dt;
    c.bobber.dip = 2.2 + Math.sin(G.t * 30) * 0.5;
    if (c.biteWindow <= 0) {
      clearShadowTargets(G);
      say(G, 'Too slow — it spat the hook and vanished into the mist.', 3);
      sfx.escape();
      G.cast = newCast();
      G.cast.angle = c.angle;
      return 'missed';
    }
    return null;
  }

  return null;
}

// A press while waiting scares the fish; a press on the bite hooks it.
function pressDuringWait(G) {
  const c = G.cast;
  if (!c) return null;
  if (c.phase === 'bite') return 'hooked';
  if (c.phase === 'waiting') {
    clearShadowTargets(G);
    spawnParticles(G, c.bobber.x, c.bobber.y, 14, { speed: 110, life: 0.55 });
    spawnRipple(G, c.bobber.x, c.bobber.y, 64, 0.9);
    say(G, 'You struck at a nibble — whatever it was, it is gone now.', 3);
    sfx.splash(false);
    const angle = c.angle;
    G.cast = newCast();
    G.cast.angle = angle;
    return 'scared';
  }
  return null;
}

function cancelCast(G) {
  if (!G.cast || G.cast.phase === 'fight') return false;
  clearShadowTargets(G);
  const angle = G.cast.angle;
  G.cast = newCast();
  G.cast.angle = angle;
  say(G, 'Reeled in empty. Pick your spot and cast again.', 2.4);
  return true;
}

// ------------------------------------------------------------- drawing ----
function lureFlightPos(G) {
  const c = G.cast;
  const t = clamp(c.flyT, 0, 1);
  const x = lerp(c.from.x, c.to.x, t);
  const peak = lerp(150, 300, c.power / 100) * Math.sin((c.angle * Math.PI) / 180);
  const y = lerp(c.from.y, c.to.y, t) - Math.sin(t * Math.PI) * peak;
  return { x, y };
}

function drawCast(ctx, G) {
  const c = G.cast;
  if (!c) return;
  const tip = G.rodTip;

  if (c.phase === 'aim' || c.phase === 'charging') {
    drawAimGuide(ctx, G);
    // Lure dangling from the rod tip.
    const sway = Math.sin(G.t * 2.2) * 7;
    const lure = { x: tip.x + 6 + sway, y: tip.y + 34 + Math.cos(G.t * 2.2) * 3 };
    drawLine(ctx, tip, lure, 0.05);
    drawLure(ctx, G, lure.x, lure.y, 1);
    return;
  }

  if (c.phase === 'flying') {
    const pos = lureFlightPos(G);
    drawLine(ctx, tip, pos, 0.25);
    drawLure(ctx, G, pos.x, pos.y, 1.15);
    // Motion trail sparkles.
    ctx.save();
    ctx.fillStyle = 'rgba(255,240,200,0.7)';
    for (let i = 1; i <= 4; i++) {
      const back = clamp(c.flyT - i * 0.035, 0, 1);
      const saved = c.flyT;
      c.flyT = back;
      const p = lureFlightPos(G);
      c.flyT = saved;
      ctx.globalAlpha = 0.5 - i * 0.1;
      ctx.beginPath();
      ctx.arc(p.x, p.y, 3.4 - i * 0.5, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  if (c.phase === 'waiting' || c.phase === 'bite') {
    const bob = Math.sin(G.t * 2.6) * 2.2;
    const dipY = c.bobber.dip * 5;
    const bobPos = { x: c.bobber.x, y: c.bobber.y + bob + dipY };
    drawLine(ctx, tip, { x: bobPos.x, y: bobPos.y - 12 }, c.phase === 'bite' ? 0.75 : 0.18);
    drawBobber(ctx, G, bobPos.x, bobPos.y, c.phase === 'bite');
    if (c.phase === 'bite') drawBiteCue(ctx, G, bobPos);
  }
}

function drawAimGuide(ctx, G) {
  const c = G.cast;
  const power = c.phase === 'charging' ? c.power : 55;
  const dist = castDistance(c.angle, power);
  const target = landingPoint(dist);
  const tip = G.rodTip;
  ctx.save();
  // Dotted predicted arc.
  const peak = lerp(150, 300, power / 100) * Math.sin((c.angle * Math.PI) / 180);
  for (let i = 1; i <= 16; i++) {
    const t = i / 17;
    const x = lerp(tip.x, target.x, t);
    const y = lerp(tip.y, target.y, t) - Math.sin(t * Math.PI) * peak;
    ctx.globalAlpha = c.phase === 'charging' ? 0.75 : 0.32;
    ctx.fillStyle = '#fff3cf';
    ctx.beginPath();
    ctx.arc(x, y, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Landing ring + distance label.
  ctx.globalAlpha = c.phase === 'charging' ? 0.95 : 0.5;
  ctx.strokeStyle = '#ffd98a';
  ctx.lineWidth = 2.4;
  const pulse = 1 + Math.sin(G.t * 5) * 0.12;
  ctx.beginPath();
  ctx.ellipse(target.x, target.y, 30 * pulse, 10 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(target.x, target.y, 15 * pulse, 5.5 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.font = '700 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 5;
  ctx.fillStyle = '#fff7e8';
  ctx.fillText(`${dist.toFixed(0)} m`, target.x, target.y - 24);
  ctx.restore();
}

function drawLure(ctx, G, x, y, scale = 1) {
  const bait = BAITS[G.bait];
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, 20);
  glow.addColorStop(0, bait.glow);
  glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.globalAlpha = 0.75;
  ctx.fillStyle = glow;
  ctx.fillRect(-20, -20, 40, 40);
  ctx.globalAlpha = 1;
  ctx.fillStyle = bait.color;
  ctx.beginPath();
  ctx.ellipse(0, 0, 7, 5, 0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#d8e2ea';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(4, 7, 4.5, -0.4, 2.4);
  ctx.stroke();
  ctx.restore();
}

function drawBobber(ctx, G, x, y, biting) {
  ctx.save();
  ctx.translate(x, y);
  if (biting) ctx.rotate(Math.sin(G.t * 26) * 0.35);
  // Reflection / shadow on the water.
  ctx.fillStyle = 'rgba(10,30,50,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 7, 13, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  // Stem.
  ctx.strokeStyle = '#3c2c1e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, -20);
  ctx.lineTo(0, 4);
  ctx.stroke();
  ctx.fillStyle = biting ? '#ffdf5c' : '#ff8a4c';
  ctx.beginPath();
  ctx.arc(0, -21, 4.6, 0, Math.PI * 2);
  ctx.fill();
  // Red/white body.
  ctx.fillStyle = '#e84a3a';
  ctx.beginPath();
  ctx.arc(0, 0, 10, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff7ec';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,30,0.6)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath();
  ctx.ellipse(-3.4, -4.6, 3, 2, -0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBiteCue(ctx, G, pos) {
  const bounce = Math.abs(Math.sin(G.t * 9)) * 10;
  ctx.save();
  ctx.translate(pos.x, pos.y - 58 - bounce);
  // Burst star behind the exclamation.
  ctx.fillStyle = '#ffd166';
  ctx.strokeStyle = '#b84a2a';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + G.t * 1.5;
    const r = i % 2 === 0 ? 27 : 18;
    const px = Math.cos(a) * r, py = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#7a2a12';
  ctx.font = '900 36px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('!', 0, 2);
  ctx.restore();
  // Shrinking timing ring around the bobber.
  const c = G.cast;
  ctx.save();
  ctx.strokeStyle = 'rgba(255,209,102,0.95)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.ellipse(pos.x, pos.y + 4, 34, 13, 0, -Math.PI / 2, -Math.PI / 2 + (c.biteWindow / 0.9) * Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

