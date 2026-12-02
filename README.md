# Mira's Harvest — a garden against the clock

A complete gardening game in plain static files. Mira has 40 days —
four seasons of ten days — to grow a Golden Pumpkin and carry it into
the Harvest Festival basket. Everything is drawn in code on one
canvas; there are no images, no fonts and no network requests.

## How to play

- **Plant:** pick a seed in the Seed Shop (click, or keys 1–6), then
  click an empty bed. Seeds cost coins; you start with 40.
- **Water:** pick the Water tool (W) and click a bed. Each bed holds
  moisture 0–100 and dries out a little every night; a dry bed does
  not grow. The can holds 100 and refills free at the well (click the
  well, or R).
- **Harvest:** pick the Harvest tool (H) and click a ripe crop. Ripe
  crops go into the basket; harvesting also leaves the bed's soil rich
  for 3 days (1.3× growth).
- **Sell:** SELL ALL (X) sells everything in the basket at today's
  market prices — except the Golden Pumpkin, which is never sold. It
  is the festival prize.
- **Pests:** aphids arrive from Day 6 and nibble one night's growth
  from a crop (each crop is stung at most once). A ladybug (L, 15c)
  clears a bed and then guards it. In Autumn, crows steal ripe crops;
  a scarecrow (K, 20c) keeps them away for 5 days, all beds.
- **End the day:** N (or the End Day button). Each night ends with an
  overnight report — growth, dry beds, weather, pests, market.
- **Sound:** small WebAudio blips for plant / water / harvest / sell.
  M mutes.

## The seasons and the market

Each crop loves one season: Carrot and Strawberry love Spring, Tomato
and Sunflower love Summer, Pumpkin and Golden Pumpkin love Autumn.
In season a crop grows 1.5× as fast and sells for 1.5×; a
neighbouring season grows at 1.0×; the opposite season grows at 0.5×
and sells for 0.8×. The daily market adds a 0.9–1.1 jitter. Weather —
sun, cloud, rain, drought — moves every bed's moisture each night;
rain is a free watering.

| Crop | Days | Seed | Sells for | Loves |
| --- | --- | --- | --- | --- |
| Carrot | 3 | 3c | 8c | Spring |
| Strawberry | 4 | 5c | 11c | Spring |
| Tomato | 4 | 6c | 14c | Summer |
| Sunflower | 5 | 8c | 20c | Summer |
| Pumpkin | 7 | 12c | 28c | Autumn |
| Golden Pumpkin | 12 | 120c | 120c | Autumn |

## Winning

On Day 40 the Harvest Festival opens. You win if a Golden Pumpkin is
in the basket. Score = coins + crops harvested + 10 per ripe crop
still standing + 500 if you won. The festival screen shows the full
breakdown.

## Running it

```sh
node serve.ts        # http://localhost:8080
```

Screenshots are staged from the real simulation (`?shot=spring|summer|
autumn|festival&seed=7` — see `shots.json` and `BUILDER-NOTES.md`).

## Files

- `game/index.html` — the page, one canvas
- `game/src/kernel.js` — deterministic random helpers
- `game/src/catalog.js` — crops, seasons, weather, economy numbers
- `game/src/plot.js` — the garden simulation (state + rules)
- `game/src/render.js` — all canvas drawing
- `game/src/input.js` — mouse + keyboard
- `game/src/audio.js` — WebAudio blips
- `game/src/autopilot.js` — the morning routine used by staging
- `game/src/stage.js` — screenshot staging (real runs, seed 7)
- `game/src/main.js` — boot + frame loop
- `main.ts` — the hand-in program (Node 22 stdlib, writes dossier.json)
- `serve.ts` — development server (Node 22 stdlib)
