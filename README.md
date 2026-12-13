# Tidebound: The Lantern Shoal

[![make.fun bounty](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/kai0x3/tidebound-fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/kai0x3/tidebound-fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

Entry for the make.fun bounty [Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).

You keep the lantern at the end of the jetty, and the shoal keeps you.
Cast far for deep water, strike when the bobber dives, and ease the line
when a big one runs. Fill the catch log, work the market orders, sell at
the stall, and spend the coins on finer tackle — then do it again at dawn.

## The game

- **A full day on the water** — 06:00 first light to 21:00 lantern dark,
  with a sky, sun and moon that follow the clock, weather that turns
  (flat calm, sea breeze, soft rain, golden hour), and a lighthouse
  sweeping the headland after dark.
- **Real casting** — aim with the mouse, hold to charge, release to throw.
  Farther casts sink deeper, and deeper water holds older, rarer,
  more valuable fish.
- **16 species** — from Silver Sprat and the inevitable Old Boot to the
  Glass Marlin and the Lantern Leviathan. Each keeps its own depth band
  and feeding hours; dawn, rain and lantern-light bring the rare ones.
  The visible shoal under the surface is drawn from the same weights the
  bite roll uses, so what you see is what you can catch.
- **A proper fight** — strike inside the bite window, then hold to reel
  while managing line tension. Fish run in bursts and leap; keep the
  needle out of the red, let them tire, and mind the slack.
- **Three spots** — Lantern Jetty, Sunken Shallows, Deep Channel
  (keys 1/2/3), each favouring different depths.
- **Catch log & market stall (L)** — today's creel counted and weighed,
  three market orders pinned up each morning with coin bonuses, sell the
  day's catch, and buy better rod, line, bait and lantern across
  three tiers each.
- **Shoal journal (J)** — every species as a silhouette until first
  landed, then its count and your best weight.
- **All art and sound generated in code** — canvas painting, WebAudio
  water, plops, reel clicks, gulls. No assets, no network, plays offline
  from static files.

## Controls

| Action | Input |
| --- | --- |
| Aim | Mouse, or ← → |
| Cast | Hold SPACE / mouse to charge, release to throw |
| Strike | SPACE / click when the bobber dives |
| Reel | Hold SPACE / mouse; ease off near the red |
| Change spot | 1 / 2 / 3 |
| Catch log & stall | L (↑ ↓ choose, ENTER buy/sell) |
| Journal | J |
| Help | H |
| Mute | M |

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

Or open `game/index.html` in a desktop browser — it is plain static
files with no build step and no network requests.

Hand-in check:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/` — the playable game (`index.html`, `style.css`, `src/*.js`)
- `main.ts` — hand-in program: copies `game/` + `screenshots/`, writes `dossier.json`
- `vendor/makefun-game.ts` — make.fun dossier library, copied from the kit unchanged
- `screenshots/` — four real renders of the game (see `shots.json`)
- `serve.ts` — tiny local static server for `game/`

MIT licensed; see `LICENSE`.
