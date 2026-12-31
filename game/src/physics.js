// Stone physics: friction, curl that grows as the stone slows, sweeping,
// and elastic stone-on-stone collisions with a touch of spin transfer.

export const SHEET = {
  left: 70, right: 1210, top: 118, bottom: 602,
  hackX: 185, hogNearX: 345, hogFarX: 845, backX: 1175,
  houseX: 1012, houseY: 360, houseR: 148,
  stoneR: 16,
};

export function makeStone(team, x, y) {
  return { team, x, y, vx: 0, vy: 0, spin: 0, angle: 0, moving: false, out: false, swept: 0 };
}

export function stoneSpeed(s) { return Math.hypot(s.vx, s.vy); }

export function launchStone(s, aimX, aimY, power, spin) {
  const dx = aimX - s.x, dy = aimY - s.y;
  const d = Math.hypot(dx, dy) || 1;
  const speed = 150 + power * 390; // power 0..1 -> draw weight near 0.42
  s.vx = (dx / d) * speed;
  s.vy = (dy / d) * speed;
  s.spin = spin;
  s.moving = true;
  s.out = false;
}

// Advance every moving stone by dt seconds. `sweeping` applies to the
// stone currently being delivered. Returns collision events for sound/fx.
export function stepPhysics(stones, dt, sweeping, delivered) {
  const events = [];
  const sub = 4;
  const h = dt / sub;
  for (let k = 0; k < sub; k++) {
    for (const s of stones) {
      if (!s.moving || s.out) continue;
      const v = stoneSpeed(s);
      if (v <= 0) { s.moving = false; continue; }
      const swept = sweeping && s === delivered;
      if (swept) s.swept += h;
      const friction = swept ? 30 : 58;
      // Curl: lateral acceleration perpendicular to travel, stronger late.
      const curl = s.spin * (swept ? 2.2 : 6.5) * Math.max(0, 1 - v / 560);
      const px = -s.vy / v, py = s.vx / v;
      s.vx += px * curl * h;
      s.vy += py * curl * h;
      const nv = Math.max(0, v - friction * h);
      if (nv === 0) { s.vx = 0; s.vy = 0; s.moving = false; }
      else { const f = nv / v; s.vx *= f; s.vy *= f; }
      s.x += s.vx * h;
      s.y += s.vy * h;
      s.angle += s.spin * h * 1.6;
      if (s.y < SHEET.top + 4 || s.y > SHEET.bottom - 4 || s.x > SHEET.right + 30) {
        if (stoneSpeed(s) < 190 || s.x > SHEET.backX + 40) { /* judged at rest */ }
      }
    }
    // Collisions: equal masses, restitution 0.92.
    for (let i = 0; i < stones.length; i++) {
      for (let j = i + 1; j < stones.length; j++) {
        const a = stones[i], b = stones[j];
        if (a.out || b.out) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const d2 = dx * dx + dy * dy;
        const min = SHEET.stoneR * 2;
        if (d2 >= min * min || d2 === 0) continue;
        const d = Math.sqrt(d2), nx = dx / d, ny = dy / d;
        const overlap = (min - d) / 2;
        a.x -= nx * overlap; a.y -= ny * overlap;
        b.x += nx * overlap; b.y += ny * overlap;
        const rvx = b.vx - a.vx, rvy = b.vy - a.vy;
        const along = rvx * nx + rvy * ny;
        if (along >= 0) continue;
        const impulse = -(1 + 0.92) * along / 2;
        a.vx -= impulse * nx; a.vy -= impulse * ny;
        b.vx += impulse * nx; b.vy += impulse * ny;
        // Spin transfer: a spinning stone kicks the other sideways a little.
        const kick = (a.spin - b.spin) * 3.2;
        b.vx += -ny * kick; b.vy += nx * kick;
        a.moving = stoneSpeed(a) > 2;
        b.moving = stoneSpeed(b) > 2;
        events.push({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, strength: Math.min(1, Math.abs(along) / 260) });
      }
    }
  }
  return events;
}

export function anyMoving(stones) { return stones.some((s) => s.moving && !s.out); }

// Rules at rest: short of the far hog line, past the back line, or off the
// sheet sideways means the stone is removed (unless it touched another stone,
// which we approximate by keeping stones that reached the house area).
export function judgeRestingStones(stones, delivered, touched) {
  const removed = [];
  for (const s of stones) {
    if (s.out || s.moving) continue;
    const offSide = s.y < SHEET.top + SHEET.stoneR * 0.4 || s.y > SHEET.bottom - SHEET.stoneR * 0.4;
    const pastBack = s.x - SHEET.stoneR > SHEET.backX;
    const shortHog = s === delivered && !touched && s.x + SHEET.stoneR < SHEET.hogFarX;
    if (offSide || pastBack || shortHog) { s.out = true; removed.push(s); }
  }
  return removed;
}

export function distToButton(s) {
  return Math.hypot(s.x - SHEET.houseX, s.y - SHEET.houseY);
}

// Only the team closest to the button scores, one per stone beating the
// opponent's best. Stones outside the house cannot score.
export function scoreEnd(stones) {
  const inHouse = stones.filter((s) => !s.out && distToButton(s) <= SHEET.houseR + SHEET.stoneR * 0.6);
  if (!inHouse.length) return { team: null, points: 0, counting: [] };
  const sorted = [...inHouse].sort((a, b) => distToButton(a) - distToButton(b));
  const winner = sorted[0].team;
  const counting = [];
  for (const s of sorted) {
    if (s.team !== winner) break;
    counting.push(s);
  }
  return { team: winner, points: counting.length, counting };
}

// Simulate a delivery on a clone to preview the curling line for aiming.
export function previewPath(stones, aimX, aimY, power, spin) {
  const clones = stones.filter((s) => !s.out).map((s) => ({ ...s }));
  const ghost = makeStone('ghost', SHEET.hackX, SHEET.houseY);
  clones.push(ghost);
  launchStone(ghost, aimX, aimY, power, spin);
  const pts = [];
  for (let t = 0; t < 9 && ghost.moving; t += 1 / 30) {
    stepPhysics(clones, 1 / 30, false, ghost);
    if (pts.length === 0 || Math.hypot(ghost.x - pts[pts.length - 1].x, ghost.y - pts[pts.length - 1].y) > 14) {
      pts.push({ x: ghost.x, y: ghost.y });
    }
    if (ghost.x > SHEET.right) break;
  }
  return { pts, rest: { x: ghost.x, y: ghost.y } };
}
