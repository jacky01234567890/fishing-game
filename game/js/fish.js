// fish.js — procedural fish portraits. Every species is drawn from its data
// (body/belly/fin/accent colours, pattern, slenderness, whiskers, plates,
// snout) so a Ribbon Trout never looks like a Mist Catfish, whether it is
// leaping on the line, posing on the catch card, or listed in the log.


// Draw a fish centred at (x, y), facing +x when flip=1 and -x when flip=-1.
// `size` is body length in pixels. `bend` (-1..1) flexes the tail for swim
// and leap poses; `t` drives fin flutter.
function drawFish(ctx, sp, x, y, size, { flip = 1, bend = 0, t = 0, alpha = 1, silhouette = false } = {}) {
  const len = size;
  const height = size * 0.42 * (sp.slender || 1);
  const body = silhouette ? 'rgba(10,28,44,0.55)' : sp.body;
  const belly = silhouette ? 'rgba(10,28,44,0.55)' : sp.belly;
  const fin = silhouette ? 'rgba(10,28,44,0.5)' : sp.fin;
  const accent = silhouette ? 'rgba(10,28,44,0.5)' : sp.accent;

  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.globalAlpha = alpha;

  const tailSwing = bend * height * 0.55 + Math.sin(t * 9) * height * 0.06;
  const noseX = len * 0.5 + (sp.snout ? len * 0.16 : 0);
  const tailBaseX = -len * 0.34;

  // --- tail fin (forked, swings with the bend) ---
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(tailBaseX, 0);
  ctx.quadraticCurveTo(tailBaseX - len * 0.16, -height * 0.52 + tailSwing * 0.7, tailBaseX - len * 0.26, -height * 0.62 + tailSwing);
  ctx.quadraticCurveTo(tailBaseX - len * 0.17, tailSwing * 0.85, tailBaseX - len * 0.26, height * 0.62 + tailSwing);
  ctx.quadraticCurveTo(tailBaseX - len * 0.16, height * 0.52 + tailSwing * 0.7, tailBaseX, 0);
  ctx.closePath();
  ctx.fill();

  // --- dorsal fin ---
  const flutter = Math.sin(t * 11) * height * 0.05;
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -height * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -height * (0.86 + (sp.plates ? 0.12 : 0)) + flutter, len * 0.22, -height * 0.4);
  ctx.quadraticCurveTo(len * 0.02, -height * 0.3, -len * 0.18, -height * 0.42);
  ctx.closePath();
  ctx.fill();

  // --- body ---
  const grad = ctx.createLinearGradient(0, -height * 0.55, 0, height * 0.55);
  grad.addColorStop(0, body);
  grad.addColorStop(0.55, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(noseX, 0);
  ctx.bezierCurveTo(len * 0.3, -height * 0.62, -len * 0.05, -height * 0.58, tailBaseX, -height * 0.14 + tailSwing * 0.35);
  ctx.quadraticCurveTo(tailBaseX - len * 0.03, tailSwing * 0.4, tailBaseX, height * 0.14 + tailSwing * 0.35);
  ctx.bezierCurveTo(-len * 0.05, height * 0.58, len * 0.3, height * 0.62, noseX, 0);
  ctx.closePath();
  ctx.fill();

  // Clip pattern work to the body silhouette.
  ctx.save();
  ctx.clip();
  drawPattern(ctx, sp, len, height, accent, silhouette);
  // glossy top light
  if (!silhouette) {
    const sheen = ctx.createLinearGradient(0, -height * 0.6, 0, height * 0.1);
    sheen.addColorStop(0, 'rgba(255,255,255,0.4)');
    sheen.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = sheen;
    ctx.fillRect(-len * 0.55, -height * 0.62, len * 1.25, height * 0.75);
  }
  ctx.restore();

  // --- pectoral fin ---
  ctx.fillStyle = fin;
  ctx.save();
  ctx.translate(len * 0.16, height * 0.16);
  ctx.rotate(0.7 + Math.sin(t * 13) * 0.18);
  ctx.beginPath();
  ctx.ellipse(0, height * 0.2, len * 0.055, height * 0.3, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // --- gill curve + mouth ---
  if (!silhouette) {
    ctx.strokeStyle = rgba(sp.accent, 0.55);
    ctx.lineWidth = Math.max(1.4, size * 0.012);
    ctx.beginPath();
    ctx.arc(len * 0.24, 0, height * 0.42, -1.15, 1.15);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(30,40,50,0.65)';
    ctx.beginPath();
    ctx.arc(noseX - len * 0.015, height * 0.05, len * 0.045, 0.5, 2.4);
    ctx.stroke();
  }

  // --- whiskers (catfish / Old Lantern) ---
  if (sp.whiskers && !silhouette) {
    ctx.strokeStyle = rgba(sp.accent, 0.9);
    ctx.lineWidth = Math.max(1.4, size * 0.014);
    ctx.lineCap = 'round';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(noseX - len * 0.03, s * height * 0.1);
      ctx.quadraticCurveTo(noseX + len * 0.14, s * height * 0.34, noseX + len * 0.05, s * height * 0.62 + Math.sin(t * 6 + s) * 3);
      ctx.stroke();
    }
  }

  // --- eye ---
  if (!silhouette) {
    const ex = len * 0.34, ey = -height * 0.14, er = clamp(size * 0.045, 2.2, 9);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex, ey, er, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#17222e';
    ctx.beginPath(); ctx.arc(ex + er * 0.25, ey, er * 0.58, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(ex + er * 0.45, ey - er * 0.3, er * 0.22, 0, Math.PI * 2); ctx.fill();
  }

  ctx.restore();
}

function drawPattern(ctx, sp, len, height, accent, silhouette) {
  if (silhouette) return;
  ctx.fillStyle = accent;
  switch (sp.pattern) {
    case 'stripe': {
      ctx.globalAlpha = 0.85;
      ctx.fillRect(-len * 0.4, -height * 0.1, len * 0.95, height * 0.2);
      break;
    }
    case 'bands': {
      ctx.globalAlpha = 0.5;
      for (let i = 0; i < 5; i++) {
        const bx = -len * 0.3 + i * len * 0.16;
        ctx.beginPath();
        ctx.ellipse(bx, 0, len * 0.035, height * 0.52, 0.18, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'spots': {
      ctx.globalAlpha = 0.75;
      // Deterministic pseudo-random spots from the species id, so the same
      // fish keeps its markings between frames.
      let seed = 0;
      for (const ch of sp.id) seed = (seed * 31 + ch.charCodeAt(0)) >>> 0;
      const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
      for (let i = 0; i < 26; i++) {
        const sx = -len * 0.36 + rnd() * len * 0.8;
        const sy = (rnd() - 0.62) * height * 0.85;
        ctx.beginPath();
        ctx.arc(sx, sy, len * (0.012 + rnd() * 0.02), 0, Math.PI * 2);
        ctx.fill();
      }
      // the ribbon itself for the trout
      if (sp.id === 'trout') {
        ctx.globalAlpha = 0.8;
        ctx.fillRect(-len * 0.4, -height * 0.06, len * 0.95, height * 0.13);
      }
      break;
    }
    case 'patches': {
      ctx.globalAlpha = 0.9;
      const blobs = [[-0.22, -0.18, 0.16], [0.05, 0.16, 0.13], [0.3, -0.2, 0.11], [-0.02, -0.3, 0.09]];
      for (const [bx, by, br] of blobs) {
        ctx.beginPath();
        ctx.ellipse(bx * len, by * height, br * len, br * height * 1.5, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'glowline': {
      ctx.globalAlpha = 0.95;
      ctx.shadowColor = accent;
      ctx.shadowBlur = 12;
      ctx.fillRect(-len * 0.42, -height * 0.045, len * 0.92, height * 0.09);
      ctx.shadowBlur = 0;
      break;
    }
    case 'scales': {
      ctx.globalAlpha = 0.4;
      ctx.strokeStyle = accent;
      ctx.lineWidth = Math.max(1.2, len * 0.008);
      for (let row = 0; row < 4; row++) {
        for (let i = 0; i < 8; i++) {
          const sx = -len * 0.34 + i * len * 0.1 + (row % 2) * len * 0.05;
          const sy = -height * 0.34 + row * height * 0.22;
          ctx.beginPath();
          ctx.arc(sx, sy, len * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
          ctx.stroke();
        }
      }
      break;
    }
    case 'lantern': {
      // Old Lantern's glowing belly + a row of lantern dots along the flank.
      const glow = ctx.createRadialGradient(len * 0.05, height * 0.3, 2, len * 0.05, height * 0.3, len * 0.42);
      glow.addColorStop(0, 'rgba(255,205,110,0.95)');
      glow.addColorStop(1, 'rgba(255,160,60,0)');
      ctx.fillStyle = glow;
      ctx.fillRect(-len * 0.5, -height * 0.6, len * 1.2, height * 1.2);
      ctx.fillStyle = accent;
      ctx.shadowColor = '#ffb35c';
      ctx.shadowBlur = 14;
      for (let i = 0; i < 6; i++) {
        ctx.beginPath();
        ctx.arc(-len * 0.32 + i * len * 0.14, height * 0.08, len * 0.028, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.shadowBlur = 0;
      break;
    }
    default:
      break; // 'plain' — mist catfish keeps its mystery
  }
  ctx.globalAlpha = 1;

  // Armour plates along the back (sturgeon / Old Lantern).
  if (sp.plates) {
    ctx.fillStyle = accent;
    ctx.globalAlpha = 0.85;
    for (let i = 0; i < 7; i++) {
      const px = -len * 0.34 + i * len * 0.115;
      const py = -height * (0.5 - Math.abs(i - 3) * 0.035);
      ctx.beginPath();
      ctx.moveTo(px - len * 0.045, py + height * 0.1);
      ctx.lineTo(px, py - height * 0.16);
      ctx.lineTo(px + len * 0.045, py + height * 0.1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// A leaping fish on the line: body arched, droplets trailing. Used by the
// fight scene when a hooked fish breaks the surface.
function drawLeapingFish(ctx, sp, x, y, size, angle, t) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  drawFish(ctx, sp, 0, 0, size, { flip: -1, bend: Math.sin(t * 14) * 0.9, t });
  ctx.restore();
}
