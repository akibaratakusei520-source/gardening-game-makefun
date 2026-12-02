# Sprout Hollow — a cozy gardening game

[![make.fun · best-gardening-game-20261201-2200](https://make.fun/badge/best-gardening-game-20261201-2200.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![rank](https://make.fun/badge/best-gardening-game-20261201-2200/akibaratakusei520-source/gardening-game-makefun/rank.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)
[![reward](https://make.fun/badge/best-gardening-game-20261201-2200/akibaratakusei520-source/gardening-game-makefun/reward.svg)](https://make.fun/bounty/best-gardening-game-20261201-2200?utm_source=github&utm_medium=readme&utm_campaign=best-gardening-game-20261201-2200)

An original entry for the make.fun **best-gardening-game-20261201-2200** competition
("Make the best gardening game", $100). Competition page:
https://make.fun/bounty/best-gardening-game-20261201-2200

Plant seeds, water the beds, chase the seasons — and earn 400 coins before the
28-day year runs out. Six crops pay off on different schedules, water and soil
carry between days, and every season favours different crops, so the real
choice is what to plant now and what the season rewards.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. Or open `game/index.html` directly in a
desktop browser. No network, no build step, no libraries — plain Canvas 2D
and ES modules, with a tiny WebAudio synth for sound.

## How to play

- **Seeds (keys 1-6)** — pick a seed packet, then click a bed to plant it.
  Buying more seeds costs coins; in-season crops are starred.
- **Tools (keys Q W E R)** — Trowel plants, Watering Can waters, Harvest Hand
  picks ripe crops, Shovel pulls weeds and digs crops up.
- **Water** — crops only grow on days their soil is moist. The blue bar under
  each bed is its moisture; rain soaks every bed overnight.
- **Seasons** — Spring, Summer, Autumn and Winter, 7 days each. A crop grows
  a full step a day in its favourite season, half a step out of it. Frost
  Turnip is the only crop that loves Winter.
- **Weeds** — they sprout on empty beds and halve a crop's growth. Shovel
  them out.
- **Sell** — ripe crops go to the Harvest Basket; sell the basket for coins.
- **Space / End Day** — ends the day: crops grow, soil dries, weeds sprout,
  the forecast rolls. Earn **400 coins by the end of day 28** to win; 550 and
  750 earn extra stars.

Tip: plant what the season favours, water the night before a dry day, and
sell the basket before the year ends — unsold produce does not count.

## Layout

- `game/index.html` — the page, nothing but a canvas.
- `game/src/config.js` — every tuning number in one place: crops, seasons,
  economy, layout.
- `game/src/random.js` — seeded random helpers.
- `game/src/world.js` — garden state and rules: planting, watering, harvest,
  shop, day cycle, weeds, weather, win/lose.
- `game/src/input.js` — mouse and keyboard, and every button's rectangle.
- `game/src/render.js` — all procedural Canvas 2D art: beds, plants at each
  growth stage, seed and harvest inventory, season calendar, overlays.
- `game/src/audio.js` — a pocket WebAudio synth, no audio files.
- `game/src/shots.js` — the `?shot=` scenes used for the screenshots.
- `game/src/main.js` — the loop: canvas setup, frame loop, wiring.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` (the kit's `vendor/makefun-game.ts`,
  unmodified).
- `screenshots/` — four real renders of the game, taken in headless Chrome.

## Screenshots

`shots.json` lists the four shots and the `?shot=` scene behind each one:
`1-cover` (summer garden in full growth, watering can in hand),
`2-plant` (spring day 2, first seeds going in),
`3-water` (dry spell, the can over a thirsty bed),
`4-harvest` (autumn day 20, ripe pumpkins, basket full).

## License

MIT — see `LICENSE`.
