// screens.js — title, how-to-play, the catch card, the collection log
// (the day's worth, species by species), the between-days shop and the
// day-end summary. All of them float over the living lake scene.


const UPGRADES = [
  { id: 'rod', name: 'Willow Rod', icon: '🎣', max: 3, prices: [180, 380, 700], blurb: 'Reels faster and tires fish sooner.' },
  { id: 'line', name: 'Braided Line', icon: '🧵', max: 3, prices: [160, 340, 640], blurb: 'Tension climbs slower; far harder to snap.' },
  { id: 'lure', name: 'Lantern Lures', icon: '🏮', max: 3, prices: [200, 420, 760], blurb: 'Rare fish bite sooner and more often.' },
];

function dim(ctx, alpha = 0.34) {
  ctx.fillStyle = `rgba(8,14,28,${alpha})`;
  ctx.fillRect(0, 0, W, H);
}

// ---------------------------------------------------------------- title ---
function drawTitle(ctx, G) {
  dim(ctx, 0.18);
  // Lantern dots strung across the top.
  ctx.save();
  ctx.strokeStyle = 'rgba(40,30,20,0.8)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(-10, 26);
  ctx.quadraticCurveTo(W / 2, 96, W + 10, 26);
  ctx.stroke();
  for (let i = 0; i < 13; i++) {
    const t = i / 12;
    const x = t * W;
    const y = 26 + Math.sin(t * Math.PI) * 52 + Math.sin(G.t * 2 + i) * 2.4;
    const glow = ctx.createRadialGradient(x, y + 14, 1, x, y + 14, 30);
    glow.addColorStop(0, 'rgba(255,205,110,0.9)');
    glow.addColorStop(1, 'rgba(255,160,60,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 32, y - 18, 64, 64);
    ctx.fillStyle = i % 3 === 0 ? '#ffb35c' : i % 3 === 1 ? '#ffd98a' : '#f28a6b';
    ctx.beginPath();
    ctx.ellipse(x, y + 14, 10, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(90,50,20,0.7)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  ctx.restore();

  shadowText(ctx, 'LANTERNLIGHT LAKE', W / 2, 168, 76, '#fff3da', 'center', 900);
  shadowText(ctx, '— dawn to dusk angling —', W / 2, 222, 27, '#ffd98a', 'center', 700);
  shadowText(ctx, 'Cast far, strike on the “!”, and dance the tension needle.', W / 2, 262, 20, '#e8f2fa', 'center', 600);
  shadowText(ctx, 'Fill the lantern keeper’s quota before the light goes.', W / 2, 290, 20, '#e8f2fa', 'center', 600);

  drawButton(ctx, G, 'play', W / 2 - 150, 330, 300, 62, '▶  Start fishing', { primary: true, size: 26 });
  drawButton(ctx, G, 'help', W / 2 - 150, 408, 144, 50, 'How to play', { size: 19 });
  drawButton(ctx, G, 'log', W / 2 + 6, 408, 144, 50, 'Fish log', { size: 19 });

  // A parade of the lake's residents along the bottom of the title.
  const parade = [SPECIES[0], SPECIES[2], SPECIES[3], SPECIES[6], SPECIES[7], SPECIES[9]];
  parade.forEach((sp, i) => {
    const x = 215 + i * 172 + Math.sin(G.t * 1.6 + i * 1.4) * 8;
    const y = 606 + Math.sin(G.t * 2.1 + i * 2.2) * 9;
    drawFish(ctx, sp, x, y, 118, { flip: 1, bend: Math.sin(G.t * 5 + i) * 0.6, t: G.t + i });
    shadowText(ctx, sp.name, x, y + 48, 15, 'rgba(255,243,218,0.92)', 'center', 700);
  });
  shadowText(ctx, '10 species · 3 baits · one very patient lantern keeper', W / 2, 692, 16, 'rgba(207,227,242,0.9)', 'center', 600);
}

// ----------------------------------------------------------------- help ---
function drawHelp(ctx, G) {
  dim(ctx, 0.45);
  panel(ctx, 240, 86, 800, 548, 'rgba(12,22,38,0.94)');
  text(ctx, 'How to fish Lanternlight Lake', W / 2, 130, 34, '#ffd98a', 'center', 800);
  const lines = [
    ['1 · AIM & CAST', 'Move the mouse (or ↑ ↓) to set the angle. HOLD mouse / Space to charge'],
    ['', 'the power meter, RELEASE to throw. 45° flies furthest; far casts reach'],
    ['', 'deep water where the old, valuable fish live.'],
    ['2 · WAIT', 'Pick a bait with 1–3: Honey Crumb (shallow), Glow Worm (mid),'],
    ['', 'Ember Lure (deep). Nibbles dip the bobber — striking early scares it off.'],
    ['3 · STRIKE', 'On the “!” and the splash, click or press Space inside the ring to hook.'],
    ['4 · FIGHT', 'HOLD to reel: distance falls, tension climbs. RELEASE to ease off,'],
    ['', 'especially when it surges. Keep the needle in the green sweet spot to'],
    ['', 'tire the fish. Red too long snaps the line; fully slack lets it escape.'],
    ['5 · THE DAY', 'Dawn runs to dusk. Earn the lantern quota in coins, log every species,'],
    ['', 'then spend the purse on a better rod, line and lures between days.'],
    ['', 'Species keep hours: dawn and dusk fish bite hardest. Old Lantern,'],
    ['', 'the legendary glow-bellied giant, only stirs as the light fails…'],
  ];
  lines.forEach(([head, body], i) => {
    const y = 178 + i * 31;
    if (head) text(ctx, head, 292, y, 19, '#ffd166', 'left', 800);
    text(ctx, body, 470, y, 18.5, '#e8f2fa', 'left', 500);
  });
  text(ctx, 'Keys: 1–3 bait · Space cast / hook / reel · X reel in empty · L log · M mute · Esc back', W / 2, 596, 16.5, '#9fc4d8', 'center', 600);
  drawButton(ctx, G, 'back', W / 2 - 110, 612, 220, 48, 'Back', { primary: true, size: 20 });
}

// ------------------------------------------------------------- catch card -
function drawCatchCard(ctx, G) {
  const c = G.lastCatch;
  if (!c) return;
  dim(ctx, 0.3);
  const sp = c.fish.species;
  const pop = clamp(c.age / 0.32, 0, 1);
  const scale = 0.86 + 0.14 * (1 - Math.pow(1 - pop, 3));
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(scale, scale);
  ctx.translate(-W / 2, -H / 2);

  const x = W / 2 - 300, y = 128, w = 600, h = 440;
  panel(ctx, x, y, w, h, 'rgba(12,24,42,0.96)', RARITY_COLORS[sp.rarity]);
  // Rarity ribbon.
  rr(ctx, x + w / 2 - 92, y - 17, 184, 36, 18);
  ctx.fillStyle = RARITY_COLORS[sp.rarity];
  ctx.fill();
  text(ctx, sp.rarityName.toUpperCase(), x + w / 2, y + 2, 19, '#22303e', 'center', 900);
  text(ctx, 'CAUGHT!', x + w / 2, y + 48, 30, '#ffd98a', 'center', 900);
  text(ctx, sp.name, x + w / 2, y + 90, 42, '#fff7e8', 'center', 900);

  // The fish, posing in a painted pool.
  const pool = ctx.createRadialGradient(x + w / 2, y + 196, 10, x + w / 2, y + 196, 230);
  pool.addColorStop(0, 'rgba(111,195,231,0.4)');
  pool.addColorStop(1, 'rgba(31,77,110,0.05)');
  ctx.fillStyle = pool;
  ctx.beginPath();
  ctx.ellipse(x + w / 2, y + 196, 248, 86, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(180,225,250,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(x + w / 2, y + 232, 120 + i * 52 + Math.sin(G.t * 3 + i) * 4, 16 + i * 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  const fishSize = clamp(190 + c.fish.kg * 16, 200, 360);
  drawFish(ctx, sp, x + w / 2, y + 192 + Math.sin(G.t * 2.4) * 5, fishSize, {
    flip: 1, bend: Math.sin(G.t * 6) * 0.55, t: G.t,
  });

  if (c.isRecord) {
    const pulse = 1 + Math.sin(G.t * 7) * 0.05;
    ctx.save();
    ctx.translate(x + w - 108, y + 118);
    ctx.rotate(0.18);
    ctx.scale(pulse, pulse);
    rr(ctx, -86, -20, 172, 40, 20);
    ctx.fillStyle = '#ffd166';
    ctx.fill();
    ctx.strokeStyle = '#b84a2a';
    ctx.lineWidth = 2.4;
    ctx.stroke();
    text(ctx, '★ NEW RECORD ★', 0, 1, 19, '#7a2a12', 'center', 900);
    ctx.restore();
  }

  // Stats row.
  const stats = [
    ['Weight', fmtWeight(c.fish.kg)],
    ['Length', `${c.fish.lengthCm} cm`],
    ['Value', `${c.fish.coins} coins`],
    ['Catch #', `${G.catches}`],
  ];
  stats.forEach(([label, value], i) => {
    const sx = x + 84 + i * 146;
    text(ctx, label.toUpperCase(), sx, y + 300, 14, '#9fc4d8', 'center', 800);
    text(ctx, value, sx, y + 328, 25, i === 2 ? '#ffd166' : '#fff7e8', 'center', 800);
  });
  text(ctx, `“${sp.note}”`, x + w / 2, y + 370, 17.5, '#cfe3f2', 'center', 500);
  const quotaLine = G.dayCoins >= G.quota
    ? `Quota met! ${G.dayCoins} / ${G.quota} coins today · purse ${G.coins}`
    : `Today: ${G.dayCoins} / ${G.quota} coins · ${G.dayCatches} caught · purse ${G.coins}`;
  text(ctx, quotaLine, x + w / 2, y + 400, 17, '#8fd694', 'center', 700);
  ctx.restore();

  drawButton(ctx, G, 'keep-fishing', W / 2 - 150, 592, 300, 56, 'Keep fishing  ▸', { primary: true, size: 23 });
}

// ------------------------------------------------------------------- log --
function drawLog(ctx, G) {
  dim(ctx, 0.42);
  const x = 120, y = 58, w = 1040, h = 604;
  panel(ctx, x, y, w, h, 'rgba(12,22,38,0.96)');
  text(ctx, '📖  Lanternlight Fish Log', x + 36, y + 44, 34, '#ffd98a', 'left', 900);
  const totals = logTotals(G);
  text(ctx, `${totals.species} / ${SPECIES.length} species · ${totals.count} fish · ${totals.coins.toLocaleString('en-US')} coins earned all time`,
    x + w - 36, y + 44, 19, '#cfe3f2', 'right', 700);
  text(ctx, `Today (day ${G.day}): ${G.dayCatches} caught, worth ${G.dayCoins} of ${G.quota} quota coins · purse ${G.coins} coins`,
    x + 36, y + 78, 18, '#8fd694', 'left', 700);

  // Two columns of five species.
  SPECIES.forEach((sp, i) => {
    const col = i < 5 ? 0 : 1;
    const row = i % 5;
    const rx = x + 28 + col * 512;
    const ry = y + 104 + row * 86;
    const entry = G.log[sp.id];
    rr(ctx, rx, ry, 492, 76, 12);
    ctx.fillStyle = entry ? 'rgba(38,62,88,0.75)' : 'rgba(24,36,54,0.6)';
    ctx.fill();
    ctx.strokeStyle = entry ? rgba(RARITY_COLORS[sp.rarity], 0.75) : 'rgba(140,160,180,0.25)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    if (entry) {
      drawFish(ctx, sp, rx + 74, ry + 38, 118, { flip: 1, bend: Math.sin(G.t * 4 + i) * 0.4, t: G.t + i });
      text(ctx, sp.name, rx + 148, ry + 24, 20, '#fff7e8', 'left', 800);
      text(ctx, sp.rarityName.toUpperCase(), rx + 472, ry + 24, 14.5, RARITY_COLORS[sp.rarity], 'right', 800);
      text(ctx, `× ${entry.count} caught · best ${fmtWeight(entry.bestKg)} · worth ${entry.totalCoins} coins`,
        rx + 148, ry + 52, 16.5, '#cfe3f2', 'left', 600);
    } else {
      drawFish(ctx, sp, rx + 74, ry + 38, 118, { flip: 1, silhouette: true, alpha: 0.75, t: G.t + i });
      text(ctx, '? ? ?', rx + 148, ry + 24, 20, '#7e93a8', 'left', 800);
      text(ctx, `${sp.rarityName} · loves ${BAITS.find((b) => b.id === sp.bait).name} · ${sp.depth} water`,
        rx + 148, ry + 52, 16, '#7e93a8', 'left', 600);
    }
  });

  if (totals.best) {
    text(ctx, `Heaviest so far: ${totals.best.sp.name} at ${fmtWeight(totals.best.kg)}`,
      x + 36, y + h - 30, 17.5, '#ffd166', 'left', 700);
  }
  drawButton(ctx, G, 'back', x + w - 196, y + h - 58, 160, 46, 'Back', { primary: true, size: 20 });
}

// ------------------------------------------------------------------ shop --
function drawShop(ctx, G) {
  dim(ctx, 0.42);
  const x = 190, y = 96, w = 900, h = 500;
  panel(ctx, x, y, w, h, 'rgba(12,22,38,0.96)');
  text(ctx, '🏮  The Lantern Keeper’s Shop', W / 2, y + 48, 34, '#ffd98a', 'center', 900);
  text(ctx, '“Fine fishing today. Spend a little, catch a lot tomorrow.”', W / 2, y + 86, 18.5, '#cfe3f2', 'center', 500);
  drawCoin(ctx, W / 2 - 92, y + 122, 13);
  text(ctx, `${G.coins.toLocaleString('en-US')} coins in your purse`, W / 2 - 70, y + 123, 21, '#ffd166', 'left', 800);

  UPGRADES.forEach((up, i) => {
    const ry = y + 156 + i * 96;
    const level = G.upgrades[up.id];
    const maxed = level >= up.max;
    const price = maxed ? null : up.prices[level];
    rr(ctx, x + 36, ry, w - 72, 84, 13);
    ctx.fillStyle = 'rgba(38,62,88,0.75)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(255,214,150,0.3)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    text(ctx, up.icon, x + 84, ry + 42, 36, '#fff7e8', 'center', 400);
    text(ctx, up.name, x + 128, ry + 28, 23, '#fff7e8', 'left', 800);
    text(ctx, up.blurb, x + 128, ry + 57, 17, '#cfe3f2', 'left', 500);
    // Level pips.
    for (let p = 0; p < up.max; p++) {
      ctx.fillStyle = p < level ? '#ffd166' : 'rgba(255,255,255,0.18)';
      ctx.beginPath();
      ctx.arc(x + 470 + p * 30, ry + 42, 10, 0, Math.PI * 2);
      ctx.fill();
      if (p < level) text(ctx, '★', x + 470 + p * 30, ry + 43, 13, '#7a4a1c', 'center', 900);
    }
    if (maxed) {
      text(ctx, 'MAXED', x + w - 128, ry + 42, 20, '#8fd694', 'center', 900);
    } else {
      drawButton(ctx, G, `buy-${up.id}`, x + w - 224, ry + 16, 172, 52,
        `Buy · ${price} c`, { primary: G.coins >= price, size: 20, disabled: G.coins < price });
    }
  });

  drawButton(ctx, G, 'next-day', W / 2 - 170, y + h - 64, 340, 54,
    `Sleep, then fish day ${G.day + 1}  ▸`, { primary: true, size: 22 });
}

// --------------------------------------------------------------- day end --
function drawDayEnd(ctx, G) {
  dim(ctx, 0.4);
  const met = G.dayCoins >= G.quota;
  const x = W / 2 - 330, y = 110, w = 660, h = 470;
  panel(ctx, x, y, w, h, 'rgba(12,22,38,0.96)', met ? '#8fd694' : 'rgba(255,214,150,0.4)');
  text(ctx, met ? '🏮  The lanterns burn bright!' : '🌙  Dusk settles on the lake', W / 2, y + 56, 35, met ? '#a8dcb0' : '#ffd98a', 'center', 900);
  text(ctx, met
    ? `Day ${G.day} quota met — the keeper pays a 120-coin bonus and tips her hat.`
    : `Day ${G.day} fell short of the ${G.quota}-coin quota. The lake forgives; try again tomorrow.`,
  W / 2, y + 98, 18.5, '#e8f2fa', 'center', 500);

  const totals = logTotals(G);
  const rows = [
    ['Fish caught today', `${G.dayCatches}`],
    ['Worth of today’s catch', `${G.dayCoins} coins`],
    ['Quota', `${G.quota} coins  ${met ? '✓ met' : '✗ missed'}`],
    ['Purse', `${G.coins.toLocaleString('en-US')} coins`],
    ['Species in the log', `${totals.species} / ${SPECIES.length}`],
    ['Heaviest fish ever', totals.best ? `${totals.best.sp.name} · ${fmtWeight(totals.best.kg)}` : '—'],
  ];
  rows.forEach(([label, value], i) => {
    const ry = y + 148 + i * 42;
    if (i % 2 === 0) {
      rr(ctx, x + 44, ry - 19, w - 88, 38, 9);
      ctx.fillStyle = 'rgba(38,62,88,0.55)';
      ctx.fill();
    }
    text(ctx, label, x + 66, ry, 19, '#cfe3f2', 'left', 600);
    text(ctx, value, x + w - 66, ry, 20, '#fff7e8', 'right', 800);
  });

  drawButton(ctx, G, 'to-shop', W / 2 - 260, y + h - 72, 248, 54, 'Visit the shop', { size: 21 });
  drawButton(ctx, G, 'next-day', W / 2 + 12, y + h - 72, 248, 54, `Fish day ${G.day + 1}  ▸`, { primary: true, size: 21 });
}
