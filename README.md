# SALTLINE DAWN

[![make.fun](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/AstraNex325/saltline-dawn-kart-racer-v2/rank.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/AstraNex325/saltline-dawn-kart-racer-v2/reward.svg)](https://make.fun/c/best-kart-racer-game-20261222-1600)

**SALTLINE DAWN: 7 dawns, 8 fish carts, 3 laps over Saltmarsh Quay — beat the tide before it drowns the causeway, 4 harbour items, 4 refits, freshness-priced catch**

Eight fish-cart drivers race the morning catch three laps around Saltmarsh
Quay to the fish-market auction. The tide floods the mudflat causeway
shortcut lap by lap — dry on lap 1, awash on lap 2, drowned shut on lap 3 —
so every lap prices the causeway (short; grip, freshness and stall risk)
against the high quay road (long, safe). Your catch loses freshness with
time and seawater, tires wear and the engine cooks, and the market-arch pit
lane repairs both. Between dawns of the seven-dawn season (the tide arrives
37 minutes later each dawn) you spend auction coins on four refits.

A [make.fun](https://make.fun/c/best-kart-racer-game-20261222-1600) kart
racer entry. Static files, no build step, no network requests: serve `game/`
with any static server, or run `node serve.ts` and open the local page.

## How to play

- Drive: arrow keys or WASD; mouse hold-and-drag also steers and drives
- Drift: hold Shift while steering, release for a boost
- Item: Space (Gull Flock, Ice Crate, Sail Gust, Anchor Drop)
- Pit: the green lane on the outer edge by the market arch repairs tires
  and engine heat at pit speed
- Advance screens: Enter; buy refits on the season screen with keys 1–4
- Sound: synthesized WebAudio, M mutes

## Layout

- `game/` — the game: `index.html` plus one ES module per system under
  `game/src/` (tide model, causeway pricing, freshness, damage, items,
  refits, rivals, season log, race recorder, track geometry, kart physics,
  input, audio, harbour and HUD rendering, shot staging)
- `screenshots/` — four screenshots of the game itself; the first is the cover
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` with `vendor/makefun-game.ts`
- `shots.json` — the deterministic staging query behind each screenshot

MIT licensed; see `LICENSE`.
