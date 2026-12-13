# duskwater-angler

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/hihuihuhihu/duskwater-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/hihuihuhihu/duskwater-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**DUSKWATER ANGLER** — a complete, original fishing game. One lake, one dusk, ten species, and something crowned in the deep. Aim with the mouse, hold to charge the cast, strike when the bobber plunges and the **!** pops, then work the fish in: hold to reel, release when it runs, and keep the tension meter out of the red or the line snaps. Every catch is counted, weighed, sold and written into the catch log; coins buy a better rod, stronger braided line and glow bait that draws the rare ones. Beat the day's worth of 350¢ before the sun is gone and the moon takes the water — or keep fishing free into the night, when the Moonmoth Fish rises.

The lake is painted live on one canvas: a sinking sun and rising moon, pine ridges, god rays and sun glitter on the water, fourteen ambient fish cruising below the surface, a lantern-lit dock, and a rod that bends with the fight. All sound is synthesized (splashes, reel clicks, strain creaks, catch chimes, a soft dusk pad). No libraries, no network — plain static files that open in a desktop browser.

## The ten species

Pale Minnow · Amber Perch · Reed Dace · Ember Trout · Fen Pike · Mudwhisker · Lantern Koi · Old Gravelback · Moonmoth Fish · **The Dusk King** (one per lake, they say — crowned in gold, heavy as a secret).

Deeper casts reach deeper fish; glow bait makes the rare and legendary tiers notice you. The log tracks species found out of 10.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or build the hand-in with:

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

- **Mouse** — aim the cast marker (or ←/→)
- **Hold CLICK / SPACE, release** — charge and cast; deeper water hides bigger fish
- **Click / SPACE on the !** — strike, fast, before it spits the hook
- **Hold to reel, release when it runs** — watch the tension meter; red means a snapped line
- **L** catch log · **B** tackle shop · **P** pause · **M** sound

One dusk lasts six minutes. Earn 350¢ to beat the day's worth, then fish another dusk or keep going free under the moon.

## Screenshots

Real renders of the game's own code, staged by `game/src/shots.js` from a fixed seed (`?shot=cover|caught|shop|log&seed=7`):

- `1-cover.jpg` — a Lantern Koi on the line, tension in the amber, 5 caught so far
- `2-caught.jpg` — the legendary Moonmoth Fish catch card at nightfall
- `3-shop.jpg` — the tackle shop: Willow Rod, Braided Line, Glow Bait
- `4-log.jpg` — the catch log: what the day was worth

## Files

- `game/index.html` + `game/src/*.js` — the game (config/species, rules, renderer, synthesized audio, screenshot scenes)
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, copied unchanged
- `serve.ts` — a tiny static server for local play

Owner: GitHub hihuihuhihu / make.fun @bulu-kuduk ("Bulu Kuduk").
Payout wallet: see `.makefun/owner.json` (public address only).
License: MIT.

---

<sub>Entered on [make.fun](https://make.fun/bounty/best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
