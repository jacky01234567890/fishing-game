// main.js — Lanternlight Lake: dawn-to-dusk angling.
// Wires the modules together: canvas scaling, the frame loop, mode/state
// transitions (title -> play -> catch card -> log / shop / day end), the
// angler's pose, the day clock, and deterministic screenshot staging via
// ?shot=cover|cast|catch|log&seed=N (normal play is unaffected).


const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const G = newRun(seed);
G.pose = { lean: 0, rodLift: 0.1, rodBend: 0.05 };
G.reelSpin = 0;
G.paused = false;
G.pendingDayEnd = false;
G.cast = newCast();
initSky(G);
initShadows(G);
attachInput(canvas, G);

if (params.get('shot')) stageShot(params.get('shot'));

// ------------------------------------------------------------ canvas fit --
function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

function applyTransform() {
  const scale = Math.min(canvas.width / W, canvas.height / H);
  const ox = (canvas.width - W * scale) / 2;
  const oy = (canvas.height - H * scale) / 2;
  ctx.setTransform(scale, 0, 0, scale, ox, oy);
  if (G.shake > 0) {
    ctx.translate((Math.random() - 0.5) * G.shake, (Math.random() - 0.5) * G.shake);
  }
  // Letterbox backdrop.
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#101826';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.restore();
}

// ----------------------------------------------------------------- poses --
function targetPose() {
  const c = G.cast;
  if (G.mode === 'title' || !c) return { lean: 0.04, rodLift: 0.16, rodBend: 0.06 };
  switch (c.phase) {
    case 'aim': return { lean: 0.06, rodLift: 0.14, rodBend: 0.05 };
    case 'charging': return { lean: -0.16 - c.power / 500, rodLift: 0.25 + (c.power / 100) * 0.85, rodBend: 0.12 + c.power / 320 };
    case 'flying': return { lean: 0.34 - c.flyT * 0.18, rodLift: 0.95 - c.flyT * 0.95, rodBend: 0.3 * (1 - c.flyT) };
    case 'waiting': return { lean: 0.08, rodLift: 0.1, rodBend: 0.13 + (c.bobber ? c.bobber.dip * 0.05 : 0) };
    case 'bite': return { lean: 0.22, rodLift: 0.3, rodBend: 0.55 };
    case 'fight': {
      const f = c.fight;
      return {
        lean: -0.12 - f.tension / 260 + (f.holding ? -0.14 : 0.08),
        rodLift: 0.34,
        rodBend: clamp(f.tension / 104, 0.08, 1.08),
      };
    }
    default: return { lean: 0.05, rodLift: 0.14, rodBend: 0.06 };
  }
}

function updatePose(dt) {
  const target = targetPose();
  const k = 1 - Math.pow(0.0001, dt); // frame-rate independent smoothing
  G.pose.lean = lerp(G.pose.lean, target.lean, k);
  G.pose.rodLift = lerp(G.pose.rodLift, target.rodLift, k);
  G.pose.rodBend = lerp(G.pose.rodBend, target.rodBend, Math.min(1, k * 1.7));
}

// -------------------------------------------------------------- day flow --
function endDay() {
  const met = G.dayCoins >= G.quota;
  if (met) G.coins += 120;
  G.mode = 'dayend';
  G.pendingDayEnd = false;
  G.cast = newCast();
  sfx.dayEnd();
  statusEl.textContent = met ? 'Day complete, quota met.' : 'Day complete, quota missed.';
}

function nextDay() {
  G.day += 1;
  resetDay(G);
  G.cast = newCast();
  G.mode = 'play';
  statusEl.textContent = `Day ${G.day} begins.`;
}

function onCaught() {
  const fish = G.cast.fish;
  const isRecord = recordCatch(G, fish);
  G.lastCatch = { fish, isRecord, age: 0 };
  G.mode = 'catch';
  const pos = G.cast.fight.fishPos;
  spawnParticles(G, pos.x, pos.y, 42, { speed: 210, life: 0.95, size: 3.8, color: '#ffe9a8' });
  spawnParticles(G, 330, 420, 26, { speed: 160, life: 0.9, size: 3.4, color: '#bfe8ff' });
  sfx.splash(true);
  sfx.catchJingle(fish.species.rarity);
  setTimeout(() => sfx.coin(), 420);
  const angle = G.cast.angle;
  G.cast = newCast();
  G.cast.angle = angle;
  statusEl.textContent = `Caught a ${fish.species.name}, worth ${fish.coins} coins.`;
}

function onLost(how) {
  endFightLost(G, how);
  const angle = G.cast.angle;
  G.cast = newCast();
  G.cast.angle = angle;
  if (G.pendingDayEnd) endDay();
}

// ---------------------------------------------------------------- update --
function update(dt) {
  G.t += dt;
  updateFx(G, dt);
  updateShadows(G, dt);
  updateAmbient(G, dt);
  updatePose(dt);

  if (keyPressed('m')) {
    setMuted(G, !G.muted);
    say(G, G.muted ? 'Sound off.' : 'Sound on.', 1.6);
  }

  const btn = clickedButton(G);
  G._uiClick = Boolean(btn);
  if (btn) handleButton(btn);

  if (G.mode === 'play') updatePlay(dt);
  else if (G.mode === 'catch') {
    if (G.lastCatch) G.lastCatch.age += dt;
    if (keyPressed(' ', 'enter')) dismissCatch();
  } else if (G.mode === 'log' || G.mode === 'help') {
    if (keyPressed('escape', 'l')) G.mode = G.returnMode;
  } else if (G.mode === 'title') {
    if (keyPressed(' ', 'enter')) startGame();
    if (keyPressed('l')) { G.returnMode = 'title'; G.mode = 'log'; }
  }
}

function startGame() {
  G.mode = 'play';
  if (G.dayCatches === 0 && G.dayCoins === 0 && G.day === 1 && G.catches === 0) {
    resetDay(G);
  }
  sfx.click();
  statusEl.textContent = 'Fishing. Hold to charge a cast, release to throw.';
}

function dismissCatch() {
  sfx.click();
  if (G.pendingDayEnd || G.dayT >= 1) { endDay(); return; }
  G.mode = 'play';
}

function handleButton(id) {
  if (id.startsWith('bait-')) {
    const i = Number(id.slice(5));
    if (G.mode === 'play' && G.cast.phase === 'aim') {
      G.bait = i;
      sfx.click();
      say(G, `${BAITS[i].name} on the hook — ${BAITS[i].blurb}`, 2.8);
    }
    return;
  }
  switch (id) {
    case 'play': startGame(); break;
    case 'help': G.returnMode = G.mode; G.mode = 'help'; sfx.click(); break;
    case 'log': G.returnMode = G.mode === 'title' ? 'title' : 'play'; G.mode = 'log'; sfx.click(); break;
    case 'back': G.mode = G.returnMode; sfx.click(); break;
    case 'keep-fishing': dismissCatch(); break;
    case 'to-shop': G.mode = 'shop'; sfx.click(); break;
    case 'next-day': sfx.click(); nextDay(); break;
    default:
      if (id.startsWith('buy-')) buyUpgrade(id.slice(4));
      break;
  }
}

function buyUpgrade(id) {
  const up = UPGRADES.find((u) => u.id === id);
  const level = G.upgrades[id];
  if (!up || level >= up.max) return;
  const price = up.prices[level];
  if (G.coins < price) { sfx.deny(); return; }
  G.coins -= price;
  G.upgrades[id] += 1;
  sfx.coin();
  say(G, `${up.name} improved to level ${G.upgrades[id]}!`, 2.6);
}

const overBaitBar = () => input.x < 452 && input.y > H - 112;

function updatePlay(dt) {
  // Day clock. A fight in progress may finish past dusk.
  if (G.dayT < 1) G.dayT = Math.min(1, G.dayT + dt / DAY_SECONDS);
  const c = G.cast;
  if (G.dayT >= 1) {
    if (c.phase === 'fight') G.pendingDayEnd = true;
    else { endDay(); return; }
  }

  if (keyPressed('l')) { G.returnMode = 'play'; G.mode = 'log'; return; }
  if (keyPressed('p')) { G.paused = !G.paused; say(G, G.paused ? 'Paused — press P to resume.' : 'Back to fishing.', 1.8); }
  if (G.paused) return;

  for (let i = 0; i < 3; i++) {
    if (keyPressed(String(i + 1)) && c.phase === 'aim') {
      G.bait = i;
      sfx.click();
      say(G, `${BAITS[i].name} on the hook — ${BAITS[i].blurb}`, 2.8);
    }
  }
  if (keyPressed('x', 'escape')) cancelCast(G);

  const castInput = {
    x: input.x, y: input.y,
    mouseMoved: Math.abs(input.y - (G._lastMouseY ?? input.y)) > 2,
    keyDown,
  };
  G._lastMouseY = input.y;

  // Press / release edges drive the whole loop. A click that just pressed
  // a UI button (Play, Keep fishing, bait) must not also cast or strike.
  if (input.pressed && !overBaitBar() && !G._uiClick) {
    if (c.phase === 'aim') startCharge(G);
    else if (c.phase === 'waiting' || c.phase === 'bite') {
      const result = pressDuringWait(G);
      if (result === 'hooked') startFight(G);
    }
  }
  if (input.released && c.phase === 'charging' && !G._uiClick) releaseCast(G);

  const event = updateCast(G, dt, castInput);
  if (event === 'bite') statusEl.textContent = 'A bite! Strike now!';

  if (G.cast.phase === 'fight') {
    const result = updateFight(G, dt, input.down);
    if (result === 'caught') onCaught();
    else if (result === 'snapped' || result === 'escaped') onLost(result);
  }
}

// ------------------------------------------------------------------ draw --
function draw() {
  applyTransform();
  const pal = paletteAt(G.dayT);
  drawSky(ctx, G, pal);
  drawShore(ctx, G, pal);
  drawWater(ctx, G, pal);
  drawReeds(ctx, G);
  drawDock(ctx, G, pal);
  drawAngler(ctx, G);
  if (G.mode !== 'title') {
    if (G.cast && G.cast.phase === 'fight') drawFight(ctx, G);
    else drawCast(ctx, G);
  }
  drawParticles(ctx, G);

  G.buttons = [];
  if (G.mode === 'play' || G.mode === 'catch') drawHud(ctx, G);
  if (G.mode === 'title') drawTitle(ctx, G);
  else if (G.mode === 'help') drawHelp(ctx, G);
  else if (G.mode === 'catch') drawCatchCard(ctx, G);
  else if (G.mode === 'log') drawLog(ctx, G);
  else if (G.mode === 'shop') drawShop(ctx, G);
  else if (G.mode === 'dayend') drawDayEnd(ctx, G);

  if (G.paused && G.mode === 'play') {
    ctx.fillStyle = 'rgba(8,14,28,0.45)';
    ctx.fillRect(0, 0, W, H);
    ctx.font = '900 54px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#fff3da';
    ctx.fillText('Paused', W / 2, H / 2);
  }
}

// ------------------------------------------------------------------ loop --
let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  if (G.shot) {
    // Screenshot staging: ambient life continues, gameplay state is frozen
    // so the composed scene cannot drift.
    G.t += dt;
    updateFx(G, dt);
    updateShadows(G, dt);
    updatePose(dt);
    if (G.lastCatch) G.lastCatch.age += dt;
  } else {
    update(dt);
  }
  draw();
  clearEdges();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// ------------------------------------------------------- screenshot staging
function prefillLog() {
  const entries = [
    ['minnow', 14, 0.19, 210], ['perch', 9, 0.72, 640], ['trout', 6, 1.64, 1180],
    ['koi', 4, 2.21, 1290], ['catfish', 3, 3.9, 1420], ['eel', 2, 1.08, 590],
    ['bass', 3, 2.84, 1560], ['pike', 1, 4.62, 1210],
  ];
  G.log = {};
  G.records = {};
  for (const [id, count, bestKg, coins] of entries) {
    G.log[id] = { count, bestKg, totalCoins: coins };
    G.records[id] = bestKg;
  }
  G.catches = 42;
  G.coins = 1284;
}

function stageShot(kind) {
  G.shot = kind;
  prefillLog();
  G.day = 3;
  G.dayCatches = 7;
  G.dayCoins = 512;
  G.quota = 1090;
  G.bait = 2;
  G.upgrades = { rod: 1, line: 1, lure: 1 };

  if (kind === 'cover') {
    // Mid-fight at golden hour: a Moonfin Pike leaping on a taut line,
    // tension needle in the amber, quota well under way.
    G.mode = 'play';
    G.dayT = 0.8;
    G.message = 'It surges — ease off, then reel!';
    G.messageT = 99;
    const sp = speciesById('pike');
    const c = newCast();
    c.phase = 'fight';
    c.angle = 45;
    c.distanceM = 24;
    c.fish = { species: sp, kg: 4.62, lengthCm: 88, coins: 1210 };
    c.bobber = { x: 930, y: 512, dip: 2 };
    c.fight = {
      distance: 11.4, startDistance: 24, tension: 84,
      stamina: 34, maxStamina: 74, surgeT: 3, surging: 0.6, surgeDir: 1,
      snapMeter: 0, slackMeter: 0, grace: 0, leapT: 0.36,
      leapFrom: { x: 858, y: 584 }, wanderPhase: 1.2,
      clickT: 0, strainT: 0, splashT: 0,
      fishPos: { x: 912, y: 580 }, holding: true,
    };
    G.cast = c;
    G.pose = { lean: -0.42, rodLift: 0.34, rodBend: 0.86 };
    G.ripples.push(
      { x: 884, y: 584, r: 52, maxR: 96, life: 0.55, maxLife: 2.4, strength: 1 },
      { x: 884, y: 584, r: 30, maxR: 62, life: 0.35, maxLife: 2.4, strength: 0.9 },
    );
  } else if (kind === 'cast') {
    G.mode = 'play';
    G.dayT = 0.3;
    G.dayCoins = 236;
    G.dayCatches = 3;
    G.bait = 1;
    G.message = 'Morning glass on the water — pick a deep spot…';
    G.messageT = 99;
    const c = newCast();
    c.phase = 'charging';
    c.angle = 45;
    c.power = 82;
    G.cast = c;
    G.pose = { lean: -0.3, rodLift: 0.95, rodBend: 0.36 };
  } else if (kind === 'catch') {
    G.mode = 'catch';
    G.dayT = 0.62;
    G.dayCoins = 764;
    G.dayCatches = 8;
    const sp = speciesById('koi');
    G.lastCatch = {
      fish: { species: sp, kg: 2.21, lengthCm: 57, coins: 402 },
      isRecord: true, age: 2,
    };
    G.cast = newCast();
  } else if (kind === 'log') {
    G.mode = 'log';
    G.returnMode = 'play';
    G.dayT = 0.86;
    G.dayCoins = 512;
    G.cast = newCast();
  } else if (kind === 'title') {
    G.mode = 'title';
    G.dayT = 0.06;
    G.cast = newCast();
  } else if (kind === 'shop') {
    G.mode = 'shop';
    G.dayT = 0.97;
    G.cast = newCast();
  }
}

// Small debug handle for automated smoke tests (not used in normal play).
window.__lantern = {
  G,
  species: SPECIES,
  forceBite() {
    if (G.cast.phase === 'waiting') G.cast.biteAt = G.cast.waitT;
  },
  fishScreenPos: () => (G.cast.fight ? fishScreenPos(G) : null),
};
