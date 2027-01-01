# 🏮 Lantern House — Night-Market Curling

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/hshh56414/lantern-house-curling/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/hshh56414/lantern-house-curling/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

**Standard 8-stone curling vs an AI skip — plus 3 lessons and 5 one-stone
endgame challenges — in a single offline page, playable by touch.**

A complete, original curling game in plain static files. No build step, no
dependencies, no network requests — open `game/index.html` in a desktop
browser (or serve the folder) and play offline.

Built for the make.fun bounty **Make the best curling game**
(https://make.fun/bounty/best-curling-game-20261228-2125).

## How to play

You are **EMBER** (red) against the **JADE** AI skip (teal), on a lantern-lit
sheet under falling snow. 4 ends (or 8), **standard 8 stones each per end**
(quick 4-stone mode in the toolbar), alternating deliveries.

New to curling? **📚 Learn** teaches the curl draw, the take-out and guarding
your point in three one-stone lessons. Already know the game? **🎯 Challenges**
drops you into five preset endgames — button or bust, score two, clear the
house, freeze to it, and a hammer-hero steal — each with one stone, a clear
goal banner, a star rating and instant retry/next. The team closest to the button scores one point per stone beating
the opponent's best; the hammer (last stone) passes to whoever loses an end,
and a tied match goes to an extra end.

Real curling rules where they matter: stones stopping short of the far hog
line are removed, stones past the back line or off the sheet are out, and
only stones in the house can score.

| Action | Input |
| --- | --- |
| Aim | Mouse (dotted line previews the curl and rest point) |
| Set curl | **Q** / **E** |
| Charge weight | Hold **SPACE** or mouse — the meter ping-pongs, white mark = draw weight |
| Deliver | Release |
| Sweep | Hold **SPACE** / mouse / **S** while your stone slides — straighter, farther, brush trail on the ice |
| Difficulty / ends / stones (8 std or 4 quick) | Toolbar buttons |
| Lessons / challenges | **📚 Learn** / **🎯 Challenges** on the title screen or toolbar |
| Restart / mute | **R** / **M** |

## Features

- Curl physics that bends more as the stone slows, elastic collisions with
  spin transfer, sweeping that visibly straightens the line
- An AI skip that reads the house and chooses guards, draws, freezes and
  take-outs, at three difficulties
- Standard 8-stone ends (or quick 4), 3 lessons and 5 endgame challenges
  with goal banners, star ratings, retry/next flow
- Touch-first two-step aiming (drag to aim, release to lock, hold to charge)
  and a portrait-phone layout
- End-by-end scoreboard with hammer, shot-stone and counting-stone markers
- Generated WebAudio sound: stone rumble, collision clacks, sweep hiss, chimes
- All art drawn in code: pebbled ice, painted rings, granite stones,
  lanterns, rooftops, snow

## Layout

- `game/` — the playable game (`index.html` + `src/*.js` modules)
- `screenshots/` — 4 screenshots of the game running
- `main.ts` — hands the entry in (copies `game/` + `screenshots/`, writes
  `dossier.json` via `vendor/makefun-game.ts`)
- `vendor/makefun-game.ts` — make.fun kit library, unchanged

Run the hand-in locally: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`

MIT — see LICENSE.
