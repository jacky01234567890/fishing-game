// hud.js — everything drawn over the lake while playing: the day clock and
// quota bar, coins and catch count, the bait selector, the cast power meter,
// and the fight gauges (line tension with its danger zone, distance, and
// the fish's stamina). Also owns the shared button painter.


function drawButton(ctx, G, id, x, y, w, h, label, { primary = false, size = 21, disabled = false } = {}) {
  const btn = { id, x, y, w, h };
  if (!disabled) G.buttons.push(btn);
  const hov = !disabled && hovered(G, btn);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.4)';
  ctx.shadowBlur = hov ? 16 : 8;
  ctx.shadowOffsetY = 3;
  rr(ctx, x, y, w, h, 13);
  const grad = ctx.createLinearGradient(0, y, 0, y + h);
  if (disabled) { grad.addColorStop(0, '#4a5462'); grad.addColorStop(1, '#39424e'); }
  else if (primary) { grad.addColorStop(0, hov ? '#ffc46b' : '#f6a94c'); grad.addColorStop(1, hov ? '#f0913c' : '#d97e2e'); }
  else { grad.addColorStop(0, hov ? '#2e4a66' : '#22384f'); grad.addColorStop(1, hov ? '#243e57' : '#1a2c40'); }
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = primary ? 'rgba(255,240,205,0.9)' : 'rgba(255,214,150,0.45)';
  ctx.lineWidth = 1.8;
  ctx.stroke();
  ctx.restore();
  text(ctx, label, x + w / 2, y + h / 2 + 1, size, disabled ? '#9aa8b4' : primary ? '#4a2a0c' : '#fff3da', 'center', 800);
  return btn;
}

function drawHud(ctx, G) {
  drawTopBar(ctx, G);
  drawBaitBar(ctx, G);
  drawControlsHint(ctx, G);
  if (G.cast && G.cast.phase === 'charging') drawPowerMeter(ctx, G);
  if (G.cast && G.cast.phase === 'fight') drawFightGauges(ctx, G);
  if (G.messageT > 0 && G.message) drawMessage(ctx, G);
}

function drawTopBar(ctx, G) {
  panel(ctx, 16, 14, 1248, 66, 'rgba(10,20,36,0.72)');
  // Day + phase + sun-arc clock.
  text(ctx, `Day ${G.day}`, 38, 38, 25, '#ffd98a', 'left', 800);
  text(ctx, phaseAt(G.dayT), 38, 62, 16, '#cfe3f2', 'left', 600);
  drawDayArc(ctx, G, 196, 64, 62);
  // Quota progress.
  const qx = 330, qw = 360;
  text(ctx, `Lantern quota  ${G.dayCoins} / ${G.quota} coins`, qx, 34, 18, '#fff3da', 'left', 700);
  rr(ctx, qx, 48, qw, 16, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  const f = clamp(G.dayCoins / G.quota, 0, 1);
  if (f > 0) {
    rr(ctx, qx, 48, Math.max(16, qw * f), 16, 8);
    const grad = ctx.createLinearGradient(qx, 0, qx + qw, 0);
    grad.addColorStop(0, '#f6a94c');
    grad.addColorStop(1, '#ffd166');
    ctx.fillStyle = grad;
    ctx.fill();
  }
  if (f >= 1) text(ctx, 'QUOTA MET ✓', qx + qw + 14, 57, 17, '#8fd694', 'left', 800);
  // Coins + catches on the right.
  drawCoin(ctx, 884, 40, 13);
  text(ctx, `${G.coins.toLocaleString('en-US')}`, 906, 41, 26, '#ffd166', 'left', 800);
  text(ctx, 'coins in purse', 906, 64, 14, '#cfe3f2', 'left', 600);
  drawFishIcon(ctx, 1052, 40);
  text(ctx, `${G.dayCatches} caught today`, 1082, 41, 21, '#fff3da', 'left', 800);
  text(ctx, `${G.catches} all time  ·  L = log`, 1082, 64, 14, '#cfe3f2', 'left', 600);
}

function drawDayArc(ctx, G, cx, cy, r) {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,243,218,0.4)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 0.62, Math.PI, Math.PI * 2);
  ctx.stroke();
  // Horizon ticks.
  ctx.fillStyle = 'rgba(255,243,218,0.55)';
  ctx.fillRect(cx - r * 0.72, cy - 1, r * 1.44, 2);
  const a = Math.PI + clamp(G.dayT, 0, 1) * Math.PI;
  const sx = cx + Math.cos(a) * r * 0.62;
  const sy = cy + Math.sin(a) * r * 0.62;
  const glow = ctx.createRadialGradient(sx, sy, 1, sx, sy, 17);
  glow.addColorStop(0, 'rgba(255,214,130,0.95)');
  glow.addColorStop(1, 'rgba(255,180,80,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sx - 18, sy - 18, 36, 36);
  ctx.fillStyle = '#ffd98a';
  ctx.beginPath();
  ctx.arc(sx, sy, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCoin(ctx, x, y, r) {
  ctx.save();
  const grad = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, 1, x, y, r);
  grad.addColorStop(0, '#ffe9a8');
  grad.addColorStop(1, '#e8a83c');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#b87a24';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.fillStyle = '#9a6414';
  ctx.font = `900 ${r * 1.15}px Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('◉', x, y + 1);
  ctx.restore();
}

function drawFishIcon(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#8fd0e8';
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(-15, 0);
  ctx.lineTo(-26, -9);
  ctx.lineTo(-26, 9);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#17324a';
  ctx.beginPath();
  ctx.arc(9, -2, 2.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawBaitBar(ctx, G) {
  const x0 = 16, y0 = H - 104;
  panel(ctx, x0, y0, 430, 88, 'rgba(10,20,36,0.72)');
  text(ctx, 'BAIT  (keys 1–3)', x0 + 16, y0 + 19, 14, '#9fc4d8', 'left', 800);
  BAITS.forEach((bait, i) => {
    const bx = x0 + 14 + i * 138;
    const by = y0 + 32;
    const selected = G.bait === i;
    const btn = { id: `bait-${i}`, x: bx, y: by, w: 128, h: 46 };
    G.buttons.push(btn);
    const hov = hovered(G, btn);
    rr(ctx, bx, by, 128, 46, 10);
    ctx.fillStyle = selected ? 'rgba(246,169,76,0.92)' : hov ? 'rgba(70,105,140,0.85)' : 'rgba(38,62,88,0.85)';
    ctx.fill();
    ctx.strokeStyle = selected ? '#fff0cd' : 'rgba(255,214,150,0.35)';
    ctx.lineWidth = selected ? 2.4 : 1.4;
    ctx.stroke();
    // Bait dot with glow.
    const glow = ctx.createRadialGradient(bx + 19, by + 23, 1, bx + 19, by + 23, 15);
    glow.addColorStop(0, bait.glow);
    glow.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(bx + 3, by + 7, 32, 32);
    ctx.fillStyle = bait.color;
    ctx.beginPath();
    ctx.arc(bx + 19, by + 23, 7, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, bait.name, bx + 33, by + 17, 14, selected ? '#4a2a0c' : '#fff3da', 'left', 800);
    text(ctx, `${bait.key} · ${bait.depth}`, bx + 34, by + 34, 13, selected ? '#7a4a1c' : '#9fc4d8', 'left', 700);
  });
}

function drawControlsHint(ctx, G) {
  const c = G.cast;
  let hint = 'Hold mouse / Space: charge cast · release to throw · ↑↓ aim · M mute';
  if (c) {
    if (c.phase === 'waiting') hint = 'Wait for the bobber… strike ONLY on the “!”  ·  X reels in empty';
    else if (c.phase === 'bite') hint = 'NOW! Click or press Space to set the hook!';
    else if (c.phase === 'fight') hint = 'HOLD to reel · RELEASE to ease · keep tension out of the red, never fully slack';
    else if (c.phase === 'charging') hint = 'Release to cast — 45° flies furthest!';
  }
  panel(ctx, 462, H - 52, 802, 38, 'rgba(10,20,36,0.6)', 'rgba(255,214,150,0.22)');
  text(ctx, hint, 863, H - 33, 16.5, '#e8f2fa', 'center', 600);
}

function drawPowerMeter(ctx, G) {
  const c = G.cast;
  const x = 492, y = 250, w = 30, h = 250;
  panel(ctx, x - 14, y - 44, w + 28, h + 92, 'rgba(10,20,36,0.78)');
  text(ctx, 'POWER', x + w / 2, y - 26, 15, '#ffd98a', 'center', 800);
  // Track with sweet-spot band.
  rr(ctx, x, y, w, h, 9);
  ctx.fillStyle = 'rgba(255,255,255,0.13)';
  ctx.fill();
  const sweetY = y + h * (1 - 0.92);
  ctx.fillStyle = 'rgba(143,214,148,0.5)';
  ctx.fillRect(x + 2, sweetY, w - 4, h * 0.14);
  const f = c.power / 100;
  const fillH = h * f;
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#6fc3e7');
  grad.addColorStop(0.65, '#ffd166');
  grad.addColorStop(1, '#ff7a4c');
  rr(ctx, x + 2, y + h - fillH, w - 4, Math.max(8, fillH), 7);
  ctx.fillStyle = grad;
  ctx.fill();
  // Needle.
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(x - 7, y + h - fillH);
  ctx.lineTo(x + 1, y + h - fillH - 6);
  ctx.lineTo(x + 1, y + h - fillH + 6);
  ctx.closePath();
  ctx.fill();
  text(ctx, `${Math.round(c.power)}%`, x + w / 2, y + h + 22, 19, '#fff3da', 'center', 800);
  text(ctx, `${Math.round(c.angle)}°`, x + w / 2, y + h + 44, 15, '#9fc4d8', 'center', 700);
}

function drawFightGauges(ctx, G) {
  const f = G.cast.fight;
  const x = 330, y = H - 168, w = 620;
  panel(ctx, x, y, w, 104, 'rgba(10,20,36,0.82)');
  // Tension bar with zones: slack (blue) / sweet (green) / danger (red).
  text(ctx, 'LINE TENSION', x + 20, y + 22, 15, '#ffd98a', 'left', 800);
  const state = f.tension >= 96 ? 'ABOUT TO SNAP — RELEASE!' : f.tension <= 9 ? 'SLACK — REEL!' : f.surging > 0 ? 'IT SURGES!' : f.holding ? 'reeling…' : 'easing…';
  const stateColor = f.tension >= 96 ? '#ff8a6b' : f.tension <= 9 ? '#8fd0e8' : f.surging > 0 ? '#ffd166' : '#cfe3f2';
  text(ctx, state, x + w - 20, y + 22, 16, stateColor, 'right', 800);
  const bx = x + 20, bw = w - 40, by = y + 36, bh = 24;
  const zones = [[0, 0.1, '#3f7fa8'], [0.1, 0.34, '#5e9e6e'], [0.34, 0.78, '#7fb069'], [0.78, 0.92, '#e8a83c'], [0.92, 1, '#d84f2a']];
  for (const [a, b, color] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.85;
    ctx.fillRect(bx + bw * a, by, bw * (b - a), bh);
  }
  ctx.globalAlpha = 1;
  rr(ctx, bx, by, bw, bh, 8);
  ctx.strokeStyle = 'rgba(255,240,205,0.7)';
  ctx.lineWidth = 2;
  ctx.stroke();
  // Snap / slack warning fills.
  if (f.snapMeter > 0.02) {
    ctx.fillStyle = `rgba(255,60,30,${0.25 + f.snapMeter * 0.5})`;
    ctx.fillRect(bx + bw * 0.92, by, bw * 0.08, bh);
  }
  // Needle.
  const nx = bx + bw * clamp(f.tension / 112, 0, 1);
  ctx.fillStyle = '#ffffff';
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 5;
  ctx.beginPath();
  ctx.moveTo(nx, by - 8);
  ctx.lineTo(nx - 8, by - 20);
  ctx.lineTo(nx + 8, by - 20);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(nx - 2.4, by - 4, 4.8, bh + 8);
  ctx.shadowBlur = 0;
  text(ctx, 'slack', bx + bw * 0.05, by + bh + 13, 12.5, '#8fd0e8', 'center', 700);
  text(ctx, 'sweet spot — tires the fish', bx + bw * 0.56, by + bh + 13, 12.5, '#a8dcb0', 'center', 700);
  text(ctx, 'SNAP', bx + bw * 0.96, by + bh + 13, 12.5, '#ff9a7a', 'center', 800);
  // Distance + stamina row.
  const dy = y + 88;
  text(ctx, `Distance ${f.distance.toFixed(1)} m`, bx, dy, 16.5, '#fff3da', 'left', 800);
  // little distance track: dock on the left, fish marker
  const tx = bx + 168, tw = 190;
  ctx.strokeStyle = 'rgba(255,243,218,0.45)';
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(tx, dy);
  ctx.lineTo(tx + tw, dy);
  ctx.stroke();
  ctx.fillStyle = '#ffd98a';
  ctx.fillRect(tx - 2, dy - 8, 4, 16);
  const fx = tx + tw * clamp(f.distance / Math.max(10, f.startDistance), 0, 1);
  ctx.fillStyle = '#8fd0e8';
  ctx.beginPath();
  ctx.ellipse(fx, dy, 10, 5.4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(fx + 9, dy);
  ctx.lineTo(fx + 17, dy - 6);
  ctx.lineTo(fx + 17, dy + 6);
  ctx.closePath();
  ctx.fill();
  // Stamina.
  text(ctx, 'Fish stamina', bx + 392, dy, 15, '#cfe3f2', 'left', 700);
  const sx = bx + 392, sy = dy + 0; // label above bar drawn inline instead
  rr(ctx, sx + 108, dy - 7, 104, 13, 6);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.fill();
  const sf = clamp(f.stamina / f.maxStamina, 0, 1);
  if (sf > 0.02) {
    rr(ctx, sx + 108, dy - 7, Math.max(10, 104 * sf), 13, 6);
    ctx.fillStyle = sf > 0.45 ? '#e88ca0' : '#8fd694';
    ctx.fill();
  }
  void sy;
}

function drawMessage(ctx, G) {
  const alpha = clamp(G.messageT / 0.6, 0, 1);
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.font = '700 21px Georgia, serif';
  const w = Math.min(920, ctx.measureText(G.message).width + 56);
  panel(ctx, (W - w) / 2, 94, w, 46, 'rgba(16,28,48,0.85)');
  shadowText(ctx, G.message, W / 2, 118, 21, '#fff3da', 'center', 700);
  ctx.restore();
}

