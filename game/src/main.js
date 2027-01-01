// Lantern House — night-market curling. You are EMBER (red) against the
// JADE AI skip. Aim with the mouse, set curl with Q/E, hold to charge the
// weight, release to deliver, then hold to sweep your stone home.

import { SHEET, makeStone, launchStone, stepPhysics, anyMoving, judgeRestingStones, scoreEnd, previewPath, distToButton, stoneSpeed } from './physics.js';
import { planAiShot, SHOT_NAMES } from './ai.js';
import { renderGame, TEAMS } from './render.js';
import { unlockAudio, setSlideSound, clack, chime, releaseWhoosh, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const params = new URLSearchParams(location.search);
const STONES_PER_END = 4;

const game = {
  state: 'title', // title | aim | charging | sliding | aiWait | endScore | matchEnd
  stones: [],
  end: 1,
  endsTotal: 4,
  score: { ember: 0, jade: 0 },
  endScores: [],
  stonesLeft: { ember: STONES_PER_END, jade: STONES_PER_END },
  hammer: 'jade',
  turn: 'ember',
  aimX: SHEET.houseX, aimY: SHEET.houseY,
  power: 0.42,
  chargeDir: 1,
  spin: 1,
  delivered: null,
  touched: false,
  sweeping: false,
  trail: [],
  preview: { pts: [], rest: { x: SHEET.houseX, y: SHEET.houseY } },
  message: '',
  helpText: '',
  spinLabel: '',
  countingStones: [],
  shotStone: null,
  difficulty: 'medium',
  aiTimer: 0,
  messageTimer: 0,
  particles: [],
  touchAimed: false, // touch flow: first drag aims, second press charges
};

function other(team) { return team === 'ember' ? 'jade' : 'ember'; }

function say(text, seconds = 2.6) {
  game.message = text;
  game.messageTimer = seconds;
}

function updatePreview() {
  game.preview = previewPath(game.stones, game.aimX, game.aimY, game.power, game.spin);
}

function startMatch() {
  game.score = { ember: 0, jade: 0 };
  game.endScores = [];
  game.end = 1;
  game.hammer = 'jade';
  startEnd();
  say(`End 1 — you throw first, JADE has the hammer`, 3.2);
}

function startEnd() {
  game.stones = [];
  game.trail = [];
  game.countingStones = [];
  game.shotStone = null;
  game.delivered = null;
  game.stonesLeft = { ember: STONES_PER_END, jade: STONES_PER_END };
  game.turn = other(game.hammer);
  beginTurn();
}

function beginTurn() {
  updateShotStone();
  if (game.stonesLeft.ember === 0 && game.stonesLeft.jade === 0) return finishEnd();
  if (game.turn === 'ember') {
    game.state = 'aim';
    game.power = 0.42;
    game.spin = 1;
    game.touchAimed = false;
    updatePreview();
  } else {
    game.state = 'aiWait';
    game.aiTimer = 1.1;
  }
  refreshHelp();
}

function updateShotStone() {
  const inHouse = game.stones.filter((s) => !s.out && distToButton(s) <= SHEET.houseR + 10);
  inHouse.sort((a, b) => distToButton(a) - distToButton(b));
  game.shotStone = inHouse[0] || null;
  const res = scoreEnd(game.stones);
  game.countingStones = res.counting;
}

function refreshHelp() {
  const spinText = game.spin > 0 ? 'CURL ⟳ clockwise (Q/E)' : game.spin < 0 ? 'CURL ⟲ counter-clockwise (Q/E)' : 'NO CURL (Q/E)';
  game.spinLabel = game.state === 'aim' || game.state === 'charging' ? spinText : '';
  document.querySelectorAll('[data-spin]').forEach((b) => b.classList.toggle('active', Number(b.dataset.spin) === game.spin));
  if (game.state === 'aim') game.helpText = game.touchAimed
    ? 'Aim locked — hold to charge weight, release to deliver · Re-aim button to adjust'
    : 'Mouse / drag: aim · Q/E or Curl buttons: set curl · Hold: charge weight · Release: deliver';
  else if (game.state === 'charging') game.helpText = 'Release to deliver — the white mark is draw weight';
  else if (game.state === 'sliding') game.helpText = game.turn === 'ember' ? 'Hold SPACE / mouse to SWEEP — straighter and farther!' : 'JADE stone sliding…';
  else if (game.state === 'aiWait') game.helpText = 'JADE skip is reading the house…';
  else game.helpText = '';
}

function deliver(team, aimX, aimY, power, spin) {
  const stone = makeStone(team, SHEET.hackX, SHEET.houseY);
  game.stones.push(stone);
  game.stonesLeft[team]--;
  game.delivered = stone;
  game.touched = false;
  game.trail = [];
  launchStone(stone, aimX, aimY, power, spin);
  game.state = 'sliding';
  releaseWhoosh();
  refreshHelp();
}

function finishDelivery() {
  setSlideSound(0, false);
  const removed = judgeRestingStones(game.stones, game.delivered, game.touched);
  if (removed.includes(game.delivered)) say('Hogged! Stone removed', 2.2);
  game.delivered = null;
  game.sweeping = false;
  updateShotStone();
  game.turn = other(game.turn);
  // A team out of stones passes the turn back.
  if (game.stonesLeft[game.turn] === 0 && game.stonesLeft[other(game.turn)] > 0) game.turn = other(game.turn);
  beginTurn();
}

function finishEnd() {
  const res = scoreEnd(game.stones);
  const record = { ember: 0, jade: 0 };
  if (res.team) {
    record[res.team] = res.points;
    game.score[res.team] += res.points;
    game.hammer = other(res.team);
    say(`${TEAMS[res.team].name} scores ${res.points} in end ${game.end}`, 3.4);
    chime(res.team === 'ember' ? [659, 880, 1175] : [440, 349]);
  } else {
    say(`Blank end ${game.end} — hammer stays with ${TEAMS[game.hammer].name}`, 3.2);
  }
  game.endScores.push(record);
  game.countingStones = res.counting;
  game.state = 'endScore';
  game.aiTimer = 3.4;
  refreshHelp();
}

function afterEndScore() {
  if (game.end >= game.endsTotal) {
    if (game.score.ember === game.score.jade) {
      game.endsTotal++;
      game.end++;
      say('Tied! Extra end decides it', 3.2);
      startEnd();
      return;
    }
    game.state = 'matchEnd';
    const winner = game.score.ember > game.score.jade ? 'ember' : 'jade';
    say(winner === 'ember' ? `🏆 EMBER wins ${game.score.ember}–${game.score.jade}!` : `JADE wins ${game.score.jade}–${game.score.ember}`, 99);
    chime(winner === 'ember' ? [523, 659, 784, 1047] : [392, 330, 262]);
    document.getElementById('overlay').classList.remove('hidden');
    document.getElementById('overlay-title').textContent = winner === 'ember' ? '🏆 Lantern House Champion!' : 'JADE takes the lanterns';
    document.getElementById('overlay-sub').textContent =
      `Final score EMBER ${game.score.ember} — ${game.score.jade} JADE over ${game.end} ends. Play again?`;
    refreshHelp();
    return;
  }
  game.end++;
  startEnd();
  say(`End ${game.end} — ${TEAMS[other(game.hammer)].name} throws first, ${TEAMS[game.hammer].name} has the hammer`, 3);
}

// ---- Input ---------------------------------------------------------------
function canvasPos(evt) {
  const rect = canvas.getBoundingClientRect();
  const src = evt.touches ? evt.touches[0] : evt;
  return {
    x: (src.clientX - rect.left) * (canvas.width / rect.width),
    y: (src.clientY - rect.top) * (canvas.height / rect.height),
  };
}

let holding = false;
function pressStart(evt) {
  unlockAudio();
  holding = true;
  if (game.state === 'aim') {
    game.state = 'charging';
    game.power = 0.05;
    game.chargeDir = 1;
    refreshHelp();
  } else if (game.state === 'sliding' && game.turn === 'ember') {
    game.sweeping = true;
  }
  if (evt.cancelable) evt.preventDefault();
}
function pressEnd() {
  holding = false;
  if (game.state === 'charging') {
    deliver('ember', game.aimX, game.aimY, game.power, game.spin);
  }
  game.sweeping = false;
}
function setAim(evt) {
  const p = canvasPos(evt);
  game.aimX = Math.max(SHEET.hackX + 60, Math.min(SHEET.right, p.x));
  game.aimY = Math.max(SHEET.top + 16, Math.min(SHEET.bottom - 16, p.y));
  updatePreview();
}
canvas.addEventListener('mousemove', (evt) => {
  if (game.state !== 'aim' && game.state !== 'charging') return;
  setAim(evt);
});
canvas.addEventListener('mousedown', pressStart);
window.addEventListener('mouseup', pressEnd);
// Touch is two-step: the first drag only aims (release locks the aim, it
// does NOT deliver); the next press-and-hold charges, release delivers.
// Before this, touchstart charged immediately with a stale aim and
// touchmove could not adjust it, so phones could not aim at all.
let touchAiming = false;
canvas.addEventListener('touchstart', (evt) => {
  if (game.state === 'aim' && !game.touchAimed) {
    touchAiming = true;
    setAim(evt);
    evt.preventDefault();
    return;
  }
  pressStart(evt);
}, { passive: false });
canvas.addEventListener('touchmove', (evt) => {
  if (touchAiming && game.state === 'aim') setAim(evt);
  evt.preventDefault();
}, { passive: false });
canvas.addEventListener('touchend', (evt) => {
  if (touchAiming) {
    touchAiming = false;
    game.touchAimed = true;
    refreshHelp();
    evt.preventDefault();
    return;
  }
  pressEnd();
});

window.addEventListener('keydown', (evt) => {
  if (evt.repeat) return;
  const k = evt.key.toLowerCase();
  if (k === ' ') { pressStart(evt); evt.preventDefault(); }
  else if (k === 'q' || k === 'a') { game.spin = Math.max(-1, game.spin - 1); updatePreview(); refreshHelp(); }
  else if (k === 'e' || k === 'd') { game.spin = Math.min(1, game.spin + 1); updatePreview(); refreshHelp(); }
  else if (k === 's' && game.state === 'sliding' && game.turn === 'ember') game.sweeping = true;
  else if (k === 'm') toggleMute();
  else if (k === 'r' && game.state !== 'title') { hideOverlay(); startMatch(); }
});
window.addEventListener('keyup', (evt) => {
  const k = evt.key.toLowerCase();
  if (k === ' ') pressEnd();
  if (k === 's') game.sweeping = holding && game.state === 'sliding';
});

// ---- Overlay / buttons ---------------------------------------------------
function hideOverlay() { document.getElementById('overlay').classList.add('hidden'); }
function toggleMute() {
  setMuted(!isMuted());
  document.getElementById('btn-mute').textContent = isMuted() ? '🔇 Sound off' : '🔊 Sound on';
}
document.getElementById('btn-start').addEventListener('click', () => { unlockAudio(); hideOverlay(); startMatch(); });
document.getElementById('btn-restart').addEventListener('click', () => { hideOverlay(); startMatch(); });
for (const btn of document.querySelectorAll('[data-spin]')) {
  btn.addEventListener('click', () => {
    game.spin = Number(btn.dataset.spin);
    updatePreview();
    refreshHelp();
  });
}
document.getElementById('btn-reaim').addEventListener('click', () => {
  if (game.state === 'aim') { game.touchAimed = false; refreshHelp(); }
});
document.getElementById('btn-mute').addEventListener('click', toggleMute);
for (const btn of document.querySelectorAll('[data-diff]')) {
  btn.addEventListener('click', () => {
    game.difficulty = btn.dataset.diff;
    document.querySelectorAll('[data-diff]').forEach((b) => b.classList.toggle('active', b === btn));
  });
}
for (const btn of document.querySelectorAll('[data-ends]')) {
  btn.addEventListener('click', () => {
    game.endsTotal = Number(btn.dataset.ends);
    document.querySelectorAll('[data-ends]').forEach((b) => b.classList.toggle('active', b === btn));
  });
}

// ---- Screenshot staging (?shot=cover|aim|score|title) --------------------
function stageShot(kind) {
  hideOverlay();
  game.endsTotal = 4;
  game.end = 3;
  game.score = { ember: 3, jade: 2 };
  game.endScores = [{ ember: 2, jade: 0 }, { ember: 1, jade: 2 }];
  game.hammer = 'ember';
  const put = (team, x, y, angle = 0.6) => {
    const s = makeStone(team, x, y);
    s.angle = angle;
    game.stones.push(s);
    return s;
  };
  if (kind === 'title') {
    document.getElementById('overlay').classList.remove('hidden');
    game.state = 'title';
    put('ember', SHEET.houseX - 30, SHEET.houseY - 44);
    put('jade', SHEET.houseX + 58, SHEET.houseY + 30);
    put('ember', SHEET.hogFarX + 66, SHEET.houseY - 58);
    game.stonesLeft = { ember: 2, jade: 2 };
    return;
  }
  put('jade', SHEET.houseX + 44, SHEET.houseY - 58, 1.2);
  put('ember', SHEET.houseX - 66, SHEET.houseY + 52, 2.1);
  put('jade', SHEET.hogFarX + 58, SHEET.houseY + 66, 0.3);
  put('ember', SHEET.houseX + 96, SHEET.houseY + 84, 2.8);
  game.stonesLeft = { ember: 2, jade: 1 };
  if (kind === 'aim') {
    game.state = 'aim';
    game.turn = 'ember';
    game.aimX = SHEET.houseX - 16; game.aimY = SHEET.houseY + 30;
    game.power = 0.42; game.spin = 1;
    updatePreview();
    say('End 3 — draw around the guard', 99);
  } else if (kind === 'score') {
    const a = put('ember', SHEET.houseX - 18, SHEET.houseY - 12, 0.9);
    const b = put('ember', SHEET.houseX + 38, SHEET.houseY + 26, 1.7);
    put('jade', SHEET.houseX - 92, SHEET.houseY - 70, 0.2);
    game.countingStones = [a, b];
    game.shotStone = a;
    game.state = 'endScore';
    game.stonesLeft = { ember: 0, jade: 0 };
    say('EMBER scores 2 in end 3', 99);
  } else { // cover: stone sliding with a swept brush trail
    const s = put('ember', 760, 318, 1.1);
    s.vx = 150; s.vy = 14; s.moving = true; s.spin = 1;
    game.delivered = s;
    game.sweeping = true;
    game.state = 'sliding';
    game.turn = 'ember';
    for (let x = 470; x <= 752; x += 16) {
      game.trail.push({ x, y: 300 + (x - 470) * 0.055 + Math.sin(x * 0.05) * 4 });
    }
    say('Sweep! EMBER stone curling to the button', 99);
  }
  updateShotStone();
  if (kind === 'score') { /* keep staged counting rings */ }
  refreshHelp();
}

// ---- Main loop -----------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  const t = now / 1000;

  if (game.messageTimer > 0 && game.messageTimer < 90) {
    game.messageTimer -= dt;
    if (game.messageTimer <= 0) game.message = '';
  }

  if (game.state === 'charging') {
    game.power += game.chargeDir * dt * 0.85;
    if (game.power >= 1) { game.power = 1; game.chargeDir = -1; }
    if (game.power <= 0.05) { game.power = 0.05; game.chargeDir = 1; }
    updatePreview();
  } else if (game.state === 'sliding') {
    const events = stepPhysics(game.stones, dt, game.sweeping, game.delivered);
    for (const e of events) { clack(e.strength); game.touched = true; }
    if (game.delivered && !game.delivered.out) {
      const v = stoneSpeed(game.delivered);
      setSlideSound(v / 540, game.sweeping);
      if (game.sweeping && v > 30) {
        const lastPt = game.trail[game.trail.length - 1];
        if (!lastPt || Math.hypot(game.delivered.x - lastPt.x, game.delivered.y - lastPt.y) > 12) {
          game.trail.push({ x: game.delivered.x, y: game.delivered.y });
        }
      }
      if (game.turn === 'jade' && v > 60 && v < 240 && Math.random() < 0.5) game.sweeping = true;
      if (game.turn === 'jade' && v <= 60) game.sweeping = false;
    }
    if (!anyMoving(game.stones)) finishDelivery();
  } else if (game.state === 'aiWait') {
    game.aiTimer -= dt;
    if (game.aiTimer <= 0) {
      const plan = planAiShot(game.stones, 'jade', game.stonesLeft.jade, game.hammer === 'jade', game.difficulty);
      say(`JADE: ${SHOT_NAMES[plan.kind]}`, 1.8);
      deliver('jade', plan.aimX, plan.aimY, plan.power, plan.spin);
    }
  } else if (game.state === 'endScore') {
    game.aiTimer -= dt;
    if (game.aiTimer <= 0 && !params.get('shot')) afterEndScore();
  }

  renderGame(ctx, game, t);
  requestAnimationFrame(frame);
}

const shot = params.get('shot');
if (shot) stageShot(shot);
else {
  // Attract mode behind the title: a few stones already in the house.
  stageShot('title');
  game.state = 'title';
}
refreshHelp();
requestAnimationFrame(frame);
