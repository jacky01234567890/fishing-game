// fight.js — the reel-in battle. Hold to reel (distance falls, tension
// climbs), release to ease (tension falls, the fish takes line back). Keep
// the needle out of the red and off the floor while the fish surges, leaps
// and tires. Snap the line or give it slack for too long and it is gone.


function startFight(G) {
  const c = G.cast;
  const sp = c.fish.species;
  c.phase = 'fight';
  c.fight = {
    distance: Math.max(6, c.distanceM),
    startDistance: Math.max(6, c.distanceM),
    tension: 42,
    stamina: sp.stamina * (0.75 + c.fish.kg / sp.kg[1] * 0.6),
    maxStamina: sp.stamina * (0.75 + c.fish.kg / sp.kg[1] * 0.6),
    surgeT: 1.6 + G.rng() * 2.2,   // countdown to next surge
    surging: 0,                    // seconds left in current surge
    surgeDir: 1,
    snapMeter: 0,
    slackMeter: 0,
    grace: 1.1,
    leapT: 0,                      // >0 while airborne
    leapFrom: null,
    wanderPhase: G.rng() * Math.PI * 2,
    clickT: 0,
    strainT: 0,
    splashT: 0,
    fishPos: { x: c.bobber.x, y: c.bobber.y },
    holding: false,
  };
  clearShadowTargets(G);
  sfx.hook();
  spawnParticles(G, c.bobber.x, c.bobber.y, 30, { speed: 170, life: 0.8, size: 3.6 });
  spawnRipple(G, c.bobber.x, c.bobber.y, 86, 1);
  say(G, `Hooked! Something ${sp.rarity >= 2 ? 'serious' : 'lively'} — hold to reel, ease off in the red!`, 3.4);
}

// Screen position of the hooked fish from its distance, plus a lateral
// wander so it thrashes around instead of sliding on rails.
function fishScreenPos(G) {
  const f = G.cast.fight;
  const base = landingPoint(clamp(f.distance, 4, 34));
  const wander = Math.sin(G.t * 1.7 + f.wanderPhase) * 26 * clamp(f.distance / 18, 0.3, 1);
  return { x: base.x + wander, y: base.y + 10 };
}

function updateFight(G, dt, holding) {
  const c = G.cast;
  const f = c.fight;
  const sp = c.fish.species;
  const rodPower = 1 + G.upgrades.rod * 0.22;
  const lineStrength = 1 + G.upgrades.line * 0.3;
  f.holding = holding;
  if (f.grace > 0) f.grace -= dt;

  // --- surge scheduling: telegraphed by a half-second of rising tension ---
  if (f.surging > 0) {
    f.surging -= dt;
  } else {
    f.surgeT -= dt * (0.55 + f.stamina / f.maxStamina * 0.7);
    if (f.surgeT <= 0) {
      f.surging = 0.75 + G.rng() * 0.75;
      f.surgeT = 2.4 + G.rng() * 2.6;
      f.surgeDir = G.rng() < 0.5 ? -1 : 1;
      // Strong fish leap during a surge when reasonably close.
      if (f.distance < 20 && G.rng() < 0.55 + sp.rarity * 0.1) {
        f.leapT = 0.72;
        f.leapFrom = fishScreenPos(G);
        sfx.splash(true);
        spawnParticles(G, f.leapFrom.x, f.leapFrom.y, 34, { speed: 190, life: 0.85, size: 3.6 });
        spawnRipple(G, f.leapFrom.x, f.leapFrom.y, 92, 1);
      }
    }
  }
  const surgePower = f.surging > 0 ? sp.strength * (0.55 + f.stamina / f.maxStamina * 0.75) : 0;

  // --- tension ---
  const tired = 1 - f.stamina / f.maxStamina;
  if (holding) {
    const reelRate = (2.5 + tired * 2.1) * rodPower;
    f.distance -= reelRate * dt * (f.surging > 0 ? 0.32 : 1);
    f.tension += (30 + sp.strength * 17 + surgePower * 52) * dt / lineStrength;
    // Fighting the fish in the sweet zone tires it fastest.
    const sweet = f.tension > 34 && f.tension < 88 ? 1.5 : 0.8;
    f.stamina -= dt * 6.4 * sweet * rodPower;
    G.reelSpin = (G.reelSpin || 0) + dt * 22;
    f.clickT -= dt;
    if (f.clickT <= 0) { f.clickT = 0.09; sfx.reelClick(); }
  } else {
    f.tension -= 58 * dt;
    const pull = (0.55 + surgePower * 3.4) * (0.4 + f.stamina / f.maxStamina);
    f.distance += pull * dt;
    f.stamina = Math.min(f.maxStamina, f.stamina + dt * 1.6); // it recovers a little
  }
  if (f.surging > 0 && !holding) f.tension += surgePower * 13 * dt;
  f.tension = clamp(f.tension, 0, 112);
  f.stamina = clamp(f.stamina, 0, f.maxStamina);
  f.distance = clamp(f.distance, 0, 38);

  // --- danger meters ---
  if (f.tension >= 96) {
    f.snapMeter += dt / lineStrength;
    f.strainT -= dt;
    if (f.strainT <= 0) { f.strainT = 0.34; sfx.strain(); }
    G.shake = Math.max(G.shake, 2.2);
  } else {
    f.snapMeter = Math.max(0, f.snapMeter - dt * 1.6);
  }
  if (f.tension <= 9 && f.grace <= 0) f.slackMeter += dt;
  else f.slackMeter = Math.max(0, f.slackMeter - dt * 2);

  // --- surface commotion ---
  f.fishPos = fishScreenPos(G);
  f.splashT -= dt;
  if (f.splashT <= 0) {
    f.splashT = f.surging > 0 ? 0.13 : 0.34;
    spawnParticles(G, f.fishPos.x, f.fishPos.y, f.surging > 0 ? 9 : 4, { speed: 105, life: 0.55, size: 3 });
    spawnRipple(G, f.fishPos.x, f.fishPos.y, 44 + surgePower * 26, 0.8);
  }
  if (f.leapT > 0) {
    f.leapT -= dt;
    if (f.leapT <= 0) {
      spawnParticles(G, f.fishPos.x, f.fishPos.y, 30, { speed: 175, life: 0.8, size: 3.6 });
      spawnRipple(G, f.fishPos.x, f.fishPos.y, 88, 1);
      sfx.splash(true);
    }
  }

  if (f.snapMeter > 0.72) return 'snapped';
  if (f.slackMeter > 2.7) return 'escaped';
  if (f.distance <= 2.1) return 'caught';
  if (f.distance >= 37.5) return 'escaped';
  return null;
}

function endFightLost(G, how) {
  const c = G.cast;
  const name = c.fish.species.name;
  if (how === 'snapped') {
    sfx.snap();
    G.shake = 7;
    say(G, `SNAP! The line parted — the ${name} keeps your ${'lure'} as a souvenir.`, 3.6);
  } else {
    sfx.escape();
    say(G, `Slack line… the ${name} shook the hook free and melted away.`, 3.6);
  }
  spawnParticles(G, c.fight.fishPos.x, c.fight.fishPos.y, 24, { speed: 150, life: 0.7 });
  spawnRipple(G, c.fight.fishPos.x, c.fight.fishPos.y, 80, 1);
}

// ------------------------------------------------------------- drawing ----
function drawFight(ctx, G) {
  const c = G.cast;
  const f = c.fight;
  const sp = c.fish.species;
  const tip = G.rodTip;
  const pos = f.fishPos;
  const size = clamp(58 + c.fish.kg * 13, 62, 168);

  if (f.leapT > 0 && f.leapFrom) {
    // Airborne arc: rises, twists, and crashes back down.
    const t = 1 - f.leapT / 0.72;
    const x = lerp(f.leapFrom.x, pos.x, t);
    const y = lerp(f.leapFrom.y, pos.y, t) - Math.sin(t * Math.PI) * 118;
    const angle = lerp(-0.75, 0.8, t) * (f.surgeDir || 1);
    drawLine(ctx, tip, { x: x - Math.cos(angle) * size * 0.42, y: y - Math.sin(angle) * size * 0.42 }, f.tension / 100);
    drawLeapingFish(ctx, sp, x, y, size, angle, G.t);
    // Droplet trail under the leap.
    ctx.save();
    ctx.fillStyle = 'rgba(225,246,255,0.8)';
    for (let i = 0; i < 9; i++) {
      const dx = x + Math.sin(i * 2.4 + G.t * 6) * size * 0.3;
      const dy = y + 14 + i * 9 + Math.sin(G.t * 9 + i) * 4;
      ctx.globalAlpha = 0.75 - i * 0.07;
      ctx.beginPath();
      ctx.arc(dx, dy, 3.2 - i * 0.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // Submerged struggle: the fish shows through the surface, thrashing,
  // with a foam wake. Closer fish ride higher and clearer.
  const clarity = clamp(1.15 - f.distance / 30, 0.45, 1);
  const thrash = Math.sin(G.t * (f.surging > 0 ? 13 : 7)) * 0.16;
  ctx.save();
  ctx.translate(pos.x, pos.y + 12);
  ctx.rotate(thrash - 0.12);
  drawFish(ctx, sp, 0, 0, size, { flip: -1, bend: Math.sin(G.t * 10) * 0.8, t: G.t, alpha: clarity });
  ctx.restore();

  // Foam ring over the fish.
  ctx.save();
  ctx.strokeStyle = 'rgba(240,252,255,0.75)';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 3; i++) {
    const r = size * (0.42 + i * 0.17) + Math.sin(G.t * 6 + i * 2) * 4;
    ctx.globalAlpha = 0.65 - i * 0.17;
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + 8, r, r * 0.3, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();

  // Taut line to the fish's mouth.
  const mouth = { x: pos.x - size * 0.46, y: pos.y + 4 };
  const lineColor = f.tension > 88 ? 'rgba(255,120,90,0.95)' : 'rgba(245,250,255,0.92)';
  drawLine(ctx, tip, mouth, f.tension / 100, lineColor);
}
