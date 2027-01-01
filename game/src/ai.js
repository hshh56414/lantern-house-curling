// The AI skip: reads the house, then picks a guard, a draw or a take-out
// and converts it to aim, weight and curl with difficulty-scaled error.

import { SHEET, distToButton } from './physics.js';

export const DIFFICULTIES = {
  easy: { label: 'EASY', aimErr: 46, powerErr: 0.075, aggression: 0.35 },
  medium: { label: 'MEDIUM', aimErr: 26, powerErr: 0.045, aggression: 0.65 },
  hard: { label: 'HARD', aimErr: 13, powerErr: 0.024, aggression: 0.9 },
};

function gauss() {
  return (Math.random() + Math.random() + Math.random() - 1.5) / 1.5;
}

// Weight that stops a stone near distance d from the hack (matches physics).
function weightForDistance(d) {
  const speed = Math.sqrt(2 * 58 * Math.max(60, d));
  return Math.min(1, Math.max(0.05, (speed - 150) / 390));
}

export function planAiShot(stones, team, stonesLeft, hasHammer, difficulty, stonesPerEnd = 4) {
  const diff = DIFFICULTIES[difficulty] || DIFFICULTIES.medium;
  const live = stones.filter((s) => !s.out);
  const mine = live.filter((s) => s.team === team);
  const theirs = live.filter((s) => s.team !== team);
  const inHouse = (s) => distToButton(s) <= SHEET.houseR + 10;
  const theirBest = theirs.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b))[0];
  const myBest = mine.filter(inHouse).sort((a, b) => distToButton(a) - distToButton(b))[0];
  const early = stonesLeft > stonesPerEnd / 2;

  let kind = 'draw';
  let aimX = SHEET.houseX, aimY = SHEET.houseY;
  let power = weightForDistance(SHEET.houseX - SHEET.hackX);

  if (theirBest && (!myBest || distToButton(theirBest) < distToButton(myBest))) {
    // Losing the house: take their shot stone out, harder late in the end.
    if (!early || Math.random() < diff.aggression) {
      kind = 'takeout';
      aimX = theirBest.x; aimY = theirBest.y;
      power = Math.min(1, weightForDistance(theirBest.x - SHEET.hackX) + 0.30);
    }
  } else if (myBest && early && Math.random() < 0.55) {
    // Sitting shot early: put a guard in front of the house.
    kind = 'guard';
    aimX = SHEET.hogFarX + 70;
    aimY = SHEET.houseY + (myBest.y > SHEET.houseY ? -34 : 34);
    power = weightForDistance(aimX - SHEET.hackX);
  } else if (theirBest && myBest && distToButton(myBest) < distToButton(theirBest) && !hasHammer && stonesLeft === 1) {
    // Last stone without hammer, already counting: freeze onto our own.
    kind = 'freeze';
    aimX = myBest.x - 26; aimY = myBest.y;
    power = weightForDistance(aimX - SHEET.hackX) + 0.02;
  } else {
    // Draw to the button, offset to the open side of the house.
    const blockers = live.filter((s) => s.x > SHEET.hogFarX && s.x < SHEET.houseX && Math.abs(s.y - SHEET.houseY) < 60);
    const side = blockers.length && blockers[0].y > SHEET.houseY ? -1 : 1;
    aimX = SHEET.houseX + gauss() * 18;
    aimY = SHEET.houseY + side * (blockers.length ? 52 : 10) + gauss() * 14;
    power = weightForDistance(Math.hypot(aimX - SHEET.hackX, aimY - SHEET.houseY));
  }

  const spin = aimY >= SHEET.houseY ? -1 : 1;
  return {
    kind,
    aimX: aimX + gauss() * diff.aimErr,
    aimY: aimY + gauss() * diff.aimErr * 0.7,
    power: Math.min(1, Math.max(0.05, power + gauss() * diff.powerErr)),
    spin: Math.random() < 0.12 ? 0 : spin,
  };
}

export const SHOT_NAMES = {
  draw: 'Draw to the button',
  guard: 'Guard',
  takeout: 'Take-out!',
  freeze: 'Freeze',
};
