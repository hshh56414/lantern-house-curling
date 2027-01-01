// Rendering: a lantern-lit night-market sheet seen from above. Everything
// is drawn with canvas paths — pebbled ice, painted house rings, granite
// stones with handles, brush trails, falling snow and the scoreboard.

import { SHEET } from './physics.js';

export const TEAMS = {
  ember: { name: 'EMBER', color: '#e5484d', dark: '#8f1d22', light: '#ffb3ab' },
  jade: { name: 'JADE', color: '#12a594', dark: '#075e54', light: '#9ff0dd' },
};

const W = 1280, H = 720;
let icePattern = null;

function makeIcePattern(ctx) {
  const c = document.createElement('canvas');
  c.width = c.height = 140;
  const g = c.getContext('2d');
  g.fillStyle = '#dceef5';
  g.fillRect(0, 0, 140, 140);
  let seed = 7;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 900; i++) {
    const x = rnd() * 140, y = rnd() * 140, r = 0.6 + rnd() * 1.7;
    g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.5)' : 'rgba(150,190,215,0.35)';
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  for (let i = 0; i < 26; i++) {
    g.strokeStyle = 'rgba(255,255,255,0.20)';
    g.lineWidth = 1;
    g.beginPath();
    const y = rnd() * 140;
    g.moveTo(0, y); g.bezierCurveTo(45, y + rnd() * 8 - 4, 95, y + rnd() * 8 - 4, 140, y);
    g.stroke();
  }
  return ctx.createPattern(c, 'repeat');
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawLantern(ctx, x, y, t, hue) {
  const sway = Math.sin(t * 0.9 + x * 0.05) * 3;
  ctx.strokeStyle = 'rgba(20,16,40,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - 26); ctx.lineTo(x + sway, y - 10); ctx.stroke();
  const glow = ctx.createRadialGradient(x + sway, y, 2, x + sway, y, 44);
  glow.addColorStop(0, hue === 'warm' ? 'rgba(255,190,90,0.55)' : 'rgba(120,240,215,0.45)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.beginPath(); ctx.arc(x + sway, y, 44, 0, 7); ctx.fill();
  ctx.fillStyle = hue === 'warm' ? '#ffb84d' : '#3fd9c0';
  ctx.beginPath(); ctx.ellipse(x + sway, y, 13, 16, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(120,50,10,0.55)';
  ctx.lineWidth = 1.4;
  for (const dx of [-8, -4, 0, 4, 8]) {
    ctx.beginPath();
    ctx.moveTo(x + sway + dx, y - 15);
    ctx.quadraticCurveTo(x + sway + dx * 1.25, y, x + sway + dx, y + 15);
    ctx.stroke();
  }
  ctx.fillStyle = '#7a2d12';
  ctx.fillRect(x + sway - 6, y - 19, 12, 5);
  ctx.fillRect(x + sway - 6, y + 14, 12, 5);
}

function drawBackdrop(ctx, t) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#141b3d');
  sky.addColorStop(0.55, '#1d2a52');
  sky.addColorStop(1, '#2a2a55');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // Distant rooftops and a pagoda silhouette.
  ctx.fillStyle = '#10162f';
  const roofs = [[0, 96, 210], [190, 78, 260], [430, 92, 300], [710, 74, 280], [970, 90, 310]];
  for (const [x, y, w] of roofs) {
    ctx.beginPath();
    ctx.moveTo(x, y); ctx.lineTo(x + w / 2, y - 34); ctx.lineTo(x + w, y);
    ctx.lineTo(x + w - 18, y + 12); ctx.lineTo(x + 18, y + 12);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(x + 22, y + 10, w - 44, 60);
  }
  ctx.fillStyle = 'rgba(255,205,120,0.85)';
  let seed = 31;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 46; i++) {
    if (rnd() > 0.35) ctx.fillRect(20 + rnd() * 1240, 52 + rnd() * 52, 7, 9);
  }
  // Moon.
  const moon = ctx.createRadialGradient(1168, 52, 4, 1168, 52, 70);
  moon.addColorStop(0, 'rgba(255,244,200,0.9)');
  moon.addColorStop(0.25, 'rgba(255,244,200,0.35)');
  moon.addColorStop(1, 'rgba(255,244,200,0)');
  ctx.fillStyle = moon;
  ctx.beginPath(); ctx.arc(1168, 52, 70, 0, 7); ctx.fill();
  ctx.fillStyle = '#fdf3cf';
  ctx.beginPath(); ctx.arc(1168, 52, 24, 0, 7); ctx.fill();
  // Lantern strings over the sheet.
  for (let i = 0; i < 9; i++) drawLantern(ctx, 110 + i * 132, 66 + (i % 2) * 12, t, i % 3 === 1 ? 'jade' : 'warm');
  for (let i = 0; i < 7; i++) drawLantern(ctx, 170 + i * 160, 668 + (i % 2) * 8, t + 2, i % 3 === 2 ? 'jade' : 'warm');
}

function drawSheet(ctx) {
  if (!icePattern) icePattern = makeIcePattern(ctx);
  // Wooden deck frame.
  ctx.fillStyle = '#4a2c1a';
  roundRect(ctx, SHEET.left - 26, SHEET.top - 26, SHEET.right - SHEET.left + 52, SHEET.bottom - SHEET.top + 52, 26);
  ctx.fill();
  ctx.fillStyle = '#5d3a22';
  roundRect(ctx, SHEET.left - 16, SHEET.top - 16, SHEET.right - SHEET.left + 32, SHEET.bottom - SHEET.top + 32, 20);
  ctx.fill();
  ctx.fillStyle = icePattern;
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 14);
  ctx.fill();
  const sheen = ctx.createLinearGradient(SHEET.left, SHEET.top, SHEET.right, SHEET.bottom);
  sheen.addColorStop(0, 'rgba(255,255,255,0.20)');
  sheen.addColorStop(0.5, 'rgba(255,255,255,0)');
  sheen.addColorStop(1, 'rgba(90,140,190,0.16)');
  ctx.fillStyle = sheen;
  roundRect(ctx, SHEET.left, SHEET.top, SHEET.right - SHEET.left, SHEET.bottom - SHEET.top, 14);
  ctx.fill();

  const line = (x, color, width, dash) => {
    ctx.strokeStyle = color; ctx.lineWidth = width;
    ctx.setLineDash(dash || []);
    ctx.beginPath(); ctx.moveTo(x, SHEET.top + 6); ctx.lineTo(x, SHEET.bottom - 6); ctx.stroke();
    ctx.setLineDash([]);
  };
  // Centre line.
  ctx.strokeStyle = 'rgba(70,110,160,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(SHEET.left + 8, SHEET.houseY); ctx.lineTo(SHEET.right - 8, SHEET.houseY); ctx.stroke();
  line(SHEET.hogNearX, 'rgba(70,110,160,0.55)', 4);
  line(SHEET.hogFarX, '#e5484d', 5);
  line(SHEET.backX, 'rgba(70,110,160,0.55)', 4);
  line(SHEET.houseX, 'rgba(70,110,160,0.4)', 2, [8, 8]);
  ctx.fillStyle = 'rgba(40,70,110,0.75)';
  ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('HOG LINE', SHEET.hogFarX, SHEET.top + 24);
  ctx.fillText('BACK LINE', SHEET.backX - 6, SHEET.bottom - 12);

  // The house: painted rings.
  const rings = [
    [SHEET.houseR, '#2f6fb4'], [SHEET.houseR * 0.74, '#f4f9fc'],
    [SHEET.houseR * 0.48, '#e5484d'], [SHEET.houseR * 0.24, '#f4f9fc'],
  ];
  for (const [r, color] of rings) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, r, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(30,60,100,0.25)';
    ctx.lineWidth = 2; ctx.stroke();
  }
  ctx.fillStyle = '#173a5e';
  ctx.beginPath(); ctx.arc(SHEET.houseX, SHEET.houseY, 7, 0, 7); ctx.fill();

  // The hack.
  ctx.fillStyle = '#33506e';
  roundRect(ctx, SHEET.hackX - 26, SHEET.houseY - 8, 52, 16, 6); ctx.fill();
  ctx.fillStyle = 'rgba(40,70,110,0.8)';
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.fillText('HACK', SHEET.hackX, SHEET.houseY + 38);
}

export function drawStone(ctx, s, opts = {}) {
  const team = TEAMS[s.team] || TEAMS.ember;
  ctx.save();
  ctx.translate(s.x, s.y);
  ctx.fillStyle = 'rgba(20,40,70,0.30)';
  ctx.beginPath(); ctx.ellipse(3, 5, SHEET.stoneR, SHEET.stoneR * 0.82, 0, 0, 7); ctx.fill();
  const body = ctx.createRadialGradient(-6, -7, 3, 0, 0, SHEET.stoneR + 2);
  body.addColorStop(0, '#f2f5f7');
  body.addColorStop(0.55, '#b9c4cc');
  body.addColorStop(1, '#6e7d88');
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.arc(0, 0, SHEET.stoneR, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(40,55,70,0.6)';
  ctx.lineWidth = 1.6; ctx.stroke();
  // Speckled granite.
  ctx.fillStyle = 'rgba(70,85,100,0.5)';
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4 + s.angle, r = 6 + (i % 4) * 2.6;
    ctx.beginPath(); ctx.arc(Math.cos(a) * r, Math.sin(a) * r, 1.3, 0, 7); ctx.fill();
  }
  // Coloured band and handle, rotating with spin.
  ctx.rotate(s.angle);
  ctx.strokeStyle = team.color;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, 0, SHEET.stoneR - 4.5, 0, 7); ctx.stroke();
  ctx.fillStyle = team.dark;
  roundRect(ctx, -3.2, -11, 6.4, 22, 3); ctx.fill();
  ctx.fillStyle = team.color;
  roundRect(ctx, -8.5, -3.4, 17, 6.8, 3.4); ctx.fill();
  ctx.restore();
  if (opts.counting) {
    ctx.strokeStyle = '#ffd34d';
    ctx.lineWidth = 3.4;
    ctx.setLineDash([7, 5]);
    ctx.beginPath(); ctx.arc(s.x, s.y, SHEET.stoneR + 7, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }
  if (opts.shot) {
    ctx.fillStyle = '#ffd34d';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('SHOT', s.x, s.y - SHEET.stoneR - 12);
  }
}

function drawBrushTrail(ctx, trail) {
  // The swept path: a bright polished ribbon with brush strokes across it.
  for (let i = 1; i < trail.length; i++) {
    const a = trail[i - 1], b = trail[i];
    const alpha = Math.max(0, 0.5 - (trail.length - i) * 0.004);
    ctx.strokeStyle = `rgba(255,255,255,${alpha})`;
    ctx.lineWidth = 30;
    ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(120,180,225,0.55)';
  ctx.lineWidth = 2;
  for (let i = 2; i < trail.length; i += 2) {
    const p = trail[i];
    ctx.beginPath();
    ctx.moveTo(p.x - 13, p.y - 9); ctx.lineTo(p.x + 13, p.y + 9);
    ctx.moveTo(p.x - 13, p.y + 9); ctx.lineTo(p.x + 13, p.y - 9);
    ctx.stroke();
  }
}

function drawBroom(ctx, x, y, t) {
  const wag = Math.sin(t * 26) * 12;
  ctx.save();
  ctx.translate(x + 26, y + wag * 0.4);
  ctx.rotate(0.5 + Math.sin(t * 26) * 0.22);
  ctx.strokeStyle = '#8a5a2b';
  ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(38, -52); ctx.stroke();
  ctx.fillStyle = '#e8b23a';
  roundRect(ctx, -17, -4, 34, 13, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(150,100,20,0.8)';
  ctx.lineWidth = 1.6;
  for (let i = -14; i <= 14; i += 4) {
    ctx.beginPath(); ctx.moveTo(i, 8); ctx.lineTo(i + wag * 0.3, 19); ctx.stroke();
  }
  ctx.restore();
}

function drawSnow(ctx, t) {
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  let seed = 99;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 90; i++) {
    const bx = rnd() * W, by = rnd() * H, sp = 14 + rnd() * 30, r = 1 + rnd() * 2.2;
    const x = (bx + Math.sin(t * 0.7 + i) * 16 + W) % W;
    const y = (by + t * sp) % H;
    ctx.globalAlpha = 0.25 + rnd() * 0.55;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(13,18,42,0.82)';
  roundRect(ctx, x, y, w, h, 14); ctx.fill();
  ctx.strokeStyle = 'rgba(255,205,120,0.45)';
  ctx.lineWidth = 1.6; ctx.stroke();
}

function drawScoreboard(ctx, game) {
  panel(ctx, 28, 14, 560, 82);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 21px Georgia, serif';
  ctx.fillText('LANTERN HOUSE', 48, 44);
  ctx.fillStyle = 'rgba(235,242,255,0.85)';
  ctx.font = '600 14px system-ui, sans-serif';
  const hammerTeam = TEAMS[game.hammer].name;
  ctx.fillText(game.mode && game.mode !== 'match'
    ? `${game.mode === 'learn' ? '📚 LESSON' : '🎯 CHALLENGE'} · ONE STONE`
    : `END ${Math.min(game.end, game.endsTotal)} / ${game.endsTotal} · ${game.stonesPerEnd || 8} STONES · HAMMER: ${hammerTeam}`, 48, 70);
  // Per-end scores.
  const x0 = 330, colW = 34;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (let e = 0; e < game.endsTotal; e++) {
    ctx.fillStyle = e + 1 === game.end ? '#ffd34d' : 'rgba(200,215,240,0.7)';
    ctx.fillText(String(e + 1), x0 + e * colW, 36);
    for (const [row, team] of [[0, 'ember'], [1, 'jade']]) {
      const v = game.endScores[e] ? game.endScores[e][team] : null;
      ctx.fillStyle = v ? TEAMS[team].light : 'rgba(200,215,240,0.45)';
      ctx.font = 'bold 16px system-ui, sans-serif';
      ctx.fillText(v === null || v === undefined ? '·' : String(v), x0 + e * colW, 58 + row * 22);
      ctx.font = 'bold 13px system-ui, sans-serif';
    }
  }
  // Totals and stones remaining.
  let tx = 330 + game.endsTotal * colW + 16;
  for (const team of ['ember', 'jade']) {
    ctx.fillStyle = TEAMS[team].color;
    ctx.beginPath(); ctx.arc(tx - 14, team === 'ember' ? 52 : 74, 8, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 20px system-ui, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(game.score[team]), tx, team === 'ember' ? 59 : 81);
  }
  ctx.textAlign = 'left';
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillStyle = 'rgba(235,242,255,0.8)';
  ctx.fillText(`Stones  EMBER ${game.stonesLeft.ember} · JADE ${game.stonesLeft.jade}`, 48, 92 - 4);

}

function wrapText(ctx, text, maxW) {
  const words = text.split(' '); const lines = []; let line = '';
  for (const w of words) {
    const trial = line ? `${line} ${w}` : w;
    if (ctx.measureText(trial).width > maxW && line) { lines.push(line); line = w; }
    else line = trial;
  }
  if (line) lines.push(line);
  return lines;
}

function drawObjective(ctx, game) {
  if (!game.objective) return;
  panel(ctx, 612, 14, 640, 82);
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd34d';
  ctx.font = 'bold 17px system-ui, sans-serif';
  const title = game.objective.split(' — ')[0];
  ctx.fillText(`🎯 ${title}`, 632, 40);
  ctx.fillStyle = '#f2f6ff';
  ctx.font = '600 15px system-ui, sans-serif';
  const goal = game.objective.split(' — ').slice(1).join(' — ');
  wrapText(ctx, goal, 600).slice(0, 2).forEach((line, i) => ctx.fillText(line, 632, 62 + i * 19));
}

function drawPowerMeter(ctx, game) {
  const x = 1010, y = 636, w = 230, h = 20;
  panel(ctx, x - 16, y - 34, w + 32, 76);
  ctx.fillStyle = '#ffd98a';
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText('WEIGHT', x, y - 12);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, h, 9); ctx.fill();
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#3fd9c0'); grad.addColorStop(0.55, '#ffd34d'); grad.addColorStop(1, '#e5484d');
  ctx.fillStyle = grad;
  if (game.power > 0.01) { roundRect(ctx, x, y, w * game.power, h, 9); ctx.fill(); }
  // Draw-weight marker.
  const dx = x + w * 0.42;
  ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(dx, y - 4); ctx.lineTo(dx, y + h + 4); ctx.stroke();
  ctx.fillStyle = 'rgba(235,242,255,0.85)';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DRAW', dx, y + h + 17);
  ctx.fillText('TAKE-OUT', x + w * 0.82, y + h + 17);
}

export function renderGame(ctx, game, t) {
  drawBackdrop(ctx, t);
  drawSheet(ctx);
  if (game.trail.length > 1) drawBrushTrail(ctx, game.trail);

  // Aim preview: dotted curling line to the predicted rest point.
  if (game.state === 'aim' || game.state === 'charging') {
    const pts = game.preview.pts;
    ctx.fillStyle = 'rgba(255,211,77,0.9)';
    pts.forEach((p, i) => {
      if (i % 2) return;
      ctx.beginPath(); ctx.arc(p.x, p.y, 3.4, 0, 7); ctx.fill();
    });
    ctx.strokeStyle = 'rgba(255,211,77,0.95)';
    ctx.lineWidth = 2.4;
    ctx.setLineDash([6, 5]);
    ctx.beginPath(); ctx.arc(game.preview.rest.x, game.preview.rest.y, SHEET.stoneR + 4, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    // Aim target marker.
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(game.aimX - 12, game.aimY); ctx.lineTo(game.aimX + 12, game.aimY);
    ctx.moveTo(game.aimX, game.aimY - 12); ctx.lineTo(game.aimX, game.aimY + 12);
    ctx.stroke();
  }

  const counting = new Set(game.countingStones || []);
  for (const s of game.stones) {
    if (s.out) continue;
    drawStone(ctx, s, { counting: counting.has(s), shot: game.shotStone === s && game.state !== 'aim' });
  }
  if (game.delivered && !game.delivered.out && game.sweeping) {
    drawBroom(ctx, game.delivered.x, game.delivered.y, t);
  }
  drawSnow(ctx, t);
  drawScoreboard(ctx, game);
  drawObjective(ctx, game);
  drawPowerMeter(ctx, game);

  // Message banner.
  if (game.message) {
    ctx.font = 'bold 30px Georgia, serif';
    const w = ctx.measureText(game.message).width + 64;
    panel(ctx, (W - w) / 2, 616, w, 54);
    ctx.fillStyle = '#ffe9b8';
    ctx.textAlign = 'center';
    ctx.fillText(game.message, W / 2, 652);
  }
  // Turn / help line.
  ctx.fillStyle = 'rgba(235,242,255,0.92)';
  ctx.font = '600 16px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(game.helpText || '', 32, 700);
  if (game.spinLabel) {
    ctx.textAlign = 'right';
    ctx.fillStyle = '#ffd98a';
    ctx.font = 'bold 16px system-ui, sans-serif';
    ctx.fillText(game.spinLabel, 1248, 700);
  }
}
