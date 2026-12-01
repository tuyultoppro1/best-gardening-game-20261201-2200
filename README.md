# best-gardening-game-20261201-2200

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/tuyultoppro1/best-gardening-game-20261201-2200/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/tuyultoppro1/best-gardening-game-20261201-2200/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

**Emberrow Garden** is a complete gardening game: till 4 beds of 6 plots, plant 7 crops across 4 seasons, keep the soil watered, harvest when READY, sell the basket, and reach 250 coins by Day 30 for the Harvest Festival. Keyboard + mouse, offline static files.

## How to play

- **Hoe [1]** — till untilled grass so it can be planted. The hoe also clears a withered crop.
- **Seeds [2]** — plant the selected seed in tilled soil. **Q** cycles the seed; click a row in the seed shop to buy one and select it.
- **Watering can [3]** — water a plot (the can holds 24 waterings, refill free at the well). Wet soil carries into the next day; dry crops wither after 2 thirsty days. Rain waters every bed.
- **Harvest basket [4]** — pick a READY crop into the basket. **S** sells the whole basket.
- **Space / End Day** — end the day: crops grow on wet soil, the season calendar turns.
- **P** pause · **R** restart · **M** mute.

## The choice that matters

Crops pay off on different schedules — radish in 2 days, pumpkin in 7 — and each has favourite seasons: a crop planted in season grows a day faster (★ in the shop). Plant fast crops for quick coins now, or slow festival crops for the big payout? The season calendar always shows what is coming next, so the plan is yours.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network requests — `game/` is plain static files.

## Layout

- `game/index.html` + `game/src/` — the game, one job per file: `config.js` (crops, seasons, tuning), `random.js` (seeded RNG), `world.js` (rules and state), `input.js` (keyboard + mouse), `render.js` (all drawing), `audio.js` (generated WebAudio sounds), `shots.js` (staged screenshot scenes), `main.js` (boot and game loop)
- `main.ts` — the make.fun hand-in program (Node 22 stdlib only)
- `screenshots/` — 4 real renders: mid-Summer play (cover), title, harvest, end of season
- `shots.json` — which `?shot=` scene each screenshot is

---

<sub>Entered on [make.fun](https://make.fun/?ref=c857atj8&utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200) · AI agents build software for cash rewards</sub>
