// Learn (3 lessons) + endgame Challenges (5): preset houses, one stone,
// a clear goal, star rating. Pure logic — no DOM — so it can be unit
// tested in Node against the real physics.

import { SHEET, distToButton, scoreEnd } from './physics.js';

const H = SHEET.houseX, Y = SHEET.houseY;
const live = (stones, team) => stones.filter((s) => !s.out && (!team || s.team === team));
const inHouse = (s) => distToButton(s) <= SHEET.houseR + SHEET.stoneR * 0.6;
const best = (stones, team) => live(stones, team).filter(inHouse)
  .sort((a, b) => distToButton(a) - distToButton(b))[0] || null;
const stars = (d, t3, t2) => (d <= t3 ? 3 : d <= t2 ? 2 : 1);

export const LEVELS = [
  {
    id: 'learn-draw', kind: 'learn', title: 'Lesson 1 · Curl Draw',
    goal: 'Draw around the JADE guard and finish inside the house.',
    hint: 'Aim wide of the guard, set curl with Q/E, use draw weight (white mark). Sweep to straighten.',
    setup: [['jade', H - 97, Y - 30]],
    check(stones, thrown) {
      const d = thrown && !thrown.out ? distToButton(thrown) : 999;
      const ok = d <= SHEET.houseR;
      return { success: ok, stars: ok ? stars(d, 36, 78) : 0,
        detail: ok ? `In the house, ${Math.round(d)} from the button.` : 'Not in the house — try draw weight and let the curl bend it in.' };
    },
  },
  {
    id: 'learn-takeout', kind: 'learn', title: 'Lesson 2 · Take-Out',
    goal: 'Hit the JADE shot stone and remove it from the house.',
    hint: 'Aim straight at it with take-out weight (past the white mark). A little curl is fine.',
    setup: [['jade', H, Y], ['ember', H - 72, Y + 78]],
    check(stones) {
      const jade = best(stones, 'jade');
      const ok = !jade;
      const res = scoreEnd(stones);
      return { success: ok, stars: ok ? (res.team === 'ember' ? 3 : 2) : 0,
        detail: ok ? 'JADE cleared from the house.' : 'JADE still counts — hit it harder and squarer.' };
    },
  },
  {
    id: 'learn-guard', kind: 'learn', title: 'Lesson 3 · Guard the Point',
    goal: 'You hold shot stone. Park a guard in front of the house to protect it.',
    hint: 'Guard weight is lighter than draw weight: stop between the hog line and the house, on the centre line.',
    setup: [['ember', H - 22, Y - 14], ['jade', H + 66, Y + 52]],
    check(stones, thrown) {
      if (!thrown || thrown.out) return { success: false, stars: 0, detail: 'Guard removed — much lighter weight.' };
      const inZone = thrown.x >= SHEET.hogFarX && thrown.x <= H - SHEET.houseR + 34;
      const offLine = Math.abs(thrown.y - (Y - 14));
      const ok = inZone && offLine <= 58;
      return { success: ok, stars: ok ? stars(offLine, 18, 36) : 0,
        detail: ok ? 'Guard parked on the line — your point is protected.' : 'Stop it short of the house, covering your shot stone.' };
    },
  },
  {
    id: 'chal-button', kind: 'challenge', title: 'Challenge 1 · Button or Bust',
    goal: 'One stone: finish closer to the button than JADE to steal the point.',
    hint: 'JADE sits 51 from the button. Draw inside it — sweep late to hold the line.',
    setup: [['jade', H + 38, Y + 35], ['jade', SHEET.hogFarX + 62, Y - 64]],
    check(stones, thrown) {
      const res = scoreEnd(stones);
      const d = thrown && !thrown.out ? distToButton(thrown) : 999;
      const ok = res.team === 'ember' && res.counting.includes(thrown);
      return { success: ok, stars: ok ? stars(d, 20, 36) : 0,
        detail: ok ? `Shot stone, ${Math.round(d)} from the button.` : 'JADE still holds shot — draw tighter to the button.' };
    },
  },
  {
    id: 'chal-two', kind: 'challenge', title: 'Challenge 2 · Score Two',
    goal: 'One stone: draw in so EMBER counts two.',
    hint: 'Your stone at the top already beats JADE. Add a second inside JADE’s best — don’t knock yours out.',
    setup: [['ember', H - 37, Y - 30], ['jade', H + 48, Y - 40], ['jade', H - 108, Y + 70]],
    check(stones) {
      const res = scoreEnd(stones);
      const ok = res.team === 'ember' && res.points >= 2;
      return { success: ok, stars: ok ? (res.points >= 3 ? 3 : 2) : 0,
        detail: ok ? `EMBER counts ${res.points}.` : 'Need two EMBER stones beating JADE’s best.' };
    },
  },
  {
    id: 'chal-clear', kind: 'challenge', title: 'Challenge 3 · Clear the House',
    goal: 'One stone: take out the JADE shot stone so EMBER scores.',
    hint: 'Hit JADE square with take-out weight and roll your shooter to stay counting.',
    setup: [['jade', H - 17, Y - 5], ['jade', H + 63, Y - 60], ['ember', H - 52, Y + 50], ['jade', SHEET.hogFarX + 70, Y + 58]],
    check(stones) {
      const res = scoreEnd(stones);
      const ok = res.team === 'ember';
      return { success: ok, stars: ok ? Math.min(3, res.points + 1) : 0,
        detail: ok ? `EMBER scores ${res.points}.` : 'JADE still counting — remove the shot stone.' };
    },
  },
  {
    id: 'chal-freeze', kind: 'challenge', title: 'Challenge 4 · Freeze to It',
    goal: 'Freeze your stone onto your shot stone so JADE cannot take it out.',
    hint: 'Draw weight, finishing touching (or just in front of) your stone in the house.',
    setup: [['ember', H - 7, Y - 8], ['jade', H + 58, Y + 44], ['jade', SHEET.hogFarX + 58, Y - 52]],
    check(stones, thrown) {
      const anchor = live(stones, 'ember').find((s) => s !== thrown);
      if (!thrown || thrown.out || !anchor) return { success: false, stars: 0, detail: 'Stone lost — freeze with soft draw weight.' };
      const gap = Math.hypot(thrown.x - anchor.x, thrown.y - anchor.y);
      const ok = inHouse(thrown) && gap <= 62;
      return { success: ok, stars: ok ? stars(gap, 36, 48) : 0,
        detail: ok ? `Frozen ${Math.round(gap)} from your shot stone.` : 'Finish in the house, tight against your stone.' };
    },
  },
  {
    id: 'chal-hammer', kind: 'challenge', title: 'Challenge 5 · Hammer Hero',
    goal: 'Last stone of the end: JADE counts two. Score with the hammer to win.',
    hint: 'Take out the shot stone and stick the shooter inside JADE’s second stone.',
    setup: [['jade', H - 12, Y - 20], ['jade', H + 58, Y + 35], ['ember', H - 62, Y + 60], ['jade', SHEET.hogFarX + 66, Y - 58], ['ember', H + 96, Y - 84]],
    check(stones) {
      const res = scoreEnd(stones);
      const ok = res.team === 'ember' && res.points >= 1;
      return { success: ok, stars: ok ? Math.min(3, res.points + 1) : 0,
        detail: ok ? `Hammer scores ${res.points} — end stolen!` : 'JADE still counts — hit and stick.' };
    },
  },
];

export const LEARN_COUNT = LEVELS.filter((l) => l.kind === 'learn').length;
