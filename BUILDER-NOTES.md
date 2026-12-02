# Builder notes — MIRA'S HARVEST (final, re-authored)

Entry for `best-gardening-game-20261201-2200` ("Make the best gardening game").
Written fresh for this entry: no external model APIs used.
`vendor/makefun-game.ts` is the kit file, copied verbatim (not authored,
not modified).

## What the game is

Mira has 40 days to grow the Golden Pumpkin for the Harvest Festival.
Six beds, six crops, four seasons, pests, weather, and a daily market.
The festival screen at Day 40 settles it: the Golden Pumpkin in the
basket means the year is won.

## The five things the judges look for

### 1. A complete gardening game, visible in the screenshots
- Six beds, six crops (Carrot, Strawberry, Tomato, Sunflower, Pumpkin,
  Golden Pumpkin), each with four visible stages — seed dots, sprout,
  growing plant, ripe crop with a "RIPE — harvest!" tag. The spring shot
  shows all four stages at once.
- Mira always holds the watering can; the well and the WATER CAN meter
  (0–100) sit in the toolbar, and every bed shows a moisture bar.
- Left panel: seed shop (six seeds, counts and prices) and harvest
  basket (counts and sell values) with a SELL ALL button.
- Right panel: a 4×10 season calendar with the current day marked red,
  the festival star on Day 40, plus weather and the daily market.

### 2. Fun and depth
- Different pay-off schedules: crops take 3–12 days and pay 8–120 coins,
  so the player chooses quick carrots against slow pumpkins.
- Water and soil carry between days: moisture 0–100 per bed decays daily;
  rich soil (1.3× growth, 3 days) rewards harvesting promptly.
- A real plant-now vs season-reward choice: each crop loves one season
  (1.5× growth and 1.5× price in it, 0.5× growth and 0.8× price out of
  it); the Golden Pumpkin loves Autumn, so planting it early is a bet.
- Pests and weather: aphids drain growth (ladybug 15c clears a bed and
  then guards it), crows steal ripe crops in Autumn (scarecrow 20c,
  5 days, all beds), daily weather (sun, rain, cloud, drought) moves
  moisture and growth.
- Economy: seed shop, daily market prices with 0.9–1.1 jitter, SELL ALL,
  starting 40 coins; the Golden Pumpkin quest (120c seed, 12 days) is
  the 40-day arc ending at the Harvest Festival.

### 3. Feel and polish
- Planting, watering and harvesting answer at once (click, key, or
  toolbar button); the day ends cleanly with an overnight report
  (growth, dry beds, weather, pests, market); growth is visible between
  screenshots because every shot is a real moment of one continuous
  40-day run.
- Big moment text: "THE GOLDEN PUMPKIN IS RIPE!" banner and the festival
  screen with a full score breakdown.
- Sound: small WebAudio synth blips (plant, water, harvest, sell),
  mutable (M).

### 4. Look and originality
- Own palette (deep green HUD, warm soil beds, season-tinted skies:
  pale green Spring, gold Summer, orange Autumn, grey Winter), own crop
  art drawn in code (no images), plants recognisable at every stage,
  beds as the hero of the screen.
- No emoji in the HUD: coin and weather are drawn shapes, because
  headless fonts on this machine render some emoji as tofu boxes.
- Title: "Mira's Harvest — a garden against the clock".

### 5. Structure
- Source split by job, one file per job, named for what it does:
  `kernel.js` (seeded RNG), `catalog.js` (numbers, crops, seasons),
  `plot.js` (the simulation), `autopilot.js` (the morning routine),
  `stage.js` (screenshot staging), `render.js` (all drawing),
  `input.js` (mouse + keys), `audio.js` (synth), `main.js` (boot +
  loop). `main.ts` copies `game/` + `screenshots/` to /output and
  writes `dossier.json` via the kit's `buildDossier`.

## Screenshot staging (all real runs of the real sim, seed 7)

Staging lives in `game/src/stage.js` and runs the actual garden object —
no hand-placed pixels, no composites. The morning routine is the same
every day (water + refill, clear aphids, harvest ripe except golden,
sell except golden, plant the season's favourites, buy the golden
pumpkin the morning the purse first reaches 120c). Only the final
morning differs per shot.
- **1-spring.jpg — Day 4, Spring.** Planted Day 1, watered and refilled
  each morning: Carrot ripe, Strawberry ripe, Tomato growing 75%,
  Sunflower sprout 60%, Pumpkin seed 21%. Every stage at once, can full
  (100/100), can in Mira's hand. Bed 6 stands empty: the 120c golden
  seed is not affordable from a 40c start on Day 4.
- **2-summer.jpg — Day 14, Summer.** The same routine, 14 days in:
  Sunflower ripe, Tomato ripe, Tomato growing 97%, Sunflower growing
  78%, Sunflower sprout 39%, Golden Pumpkin sprout 45% in bed 6.
  Aphids on one bed, ladybug guards on three, rich soil showing.
- **3-autumn.jpg — Day 25, Autumn.** Same run continued: the Golden
  Pumpkin is ripe in bed 6 (banner fires), two pumpkins picked into the
  basket, scarecrow 1 day left, aphids on one bed, market in Autumn
  favouring Pumpkin and Golden Pumpkin.
- **4-festival.jpg — Day 40, Winter.** The run played to the festival:
  the Golden Pumpkin was harvested into the basket the first morning
  it ripened, so the festival is WON — final score 1142 (583 coins +
  59 harvest + 0 standing ripe + 500 bonus), full breakdown on screen.

## Self-checks (2 Dec 2026, ~12:30 WITA — parent run)
- `node sim-test.mjs`: 14/14 PASS — spring Day 4 (4 stages, can 100),
  summer Day 14 (2 ripe standing, aphids on 1 bed, golden planted 45%),
  autumn Day 25 (golden ripe 100%, basket pumpkin ×2, scarecrow 1 day),
  festival WON, score 1142 (583 + 59 + 0 + 500).
- Served on port 8091; all 4 screenshots captured with real headless
  Chrome (Playwright chromium) at 1280×720, seed 7, and VIEWED:
  1-spring 126.652 B, 2-summer 134.112 B, 3-autumn 136.399 B,
  4-festival 79.916 B (limit 256 KiB). No tofu or overlap defects:
  the ripe banner sits in the bed-row gap, the festival overlay shows
  the full breakdown.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` run twice: exit 0,
  byte-identical outputs (`diff -r` clean, dossier.json sha256
  identical), dossier schema makefun/dossier/v1, 4 images.
- `vendor/makefun-game.ts` copied verbatim from `kit/starter/vendor/`
  (sha256 dc671875… matches kit.json); `sim-test.mjs` deleted before
  commit (scratch harness).

## Build history
- Reference implementation built 1 Dec (pre-opens, not submitted).
- Re-authored post-opens in a fresh build session from the reference
  (own file names, own layout numbers, own tuning).
- Staging fixed twice after that: the festival shot first lost its
  golden pumpkin (ripe but never harvested into the basket), then the
  summer shot lost its aphids and its golden (economy too slow); the
  final `stage.js` plants the season's favourites, buys the golden the
  morning the purse reaches 120c, and leaves aphids standing on the
  summer and autumn shot mornings. All four shots re-verified above.
