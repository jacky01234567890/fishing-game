# Lanternlight Lake — Dawn to Dusk Angling

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/jacky01234567890/fishing-game/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/jacky01234567890/fishing-game/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200)

A complete, original fishing game that runs offline in desktop Chrome: open
`game/index.html` and play — no build step, no network requests, no libraries.
Every fish, lantern, ripple and sound is drawn or synthesised in code.

You fish a lantern-lit mountain lake from a wooden dock, one full day at a
time. The lantern keeper sets a coin quota each morning; fill it before dusk
by casting far, striking on the bite, and winning the reel-in fight without
snapping the line or letting it go slack. Spend your purse between days on a
better rod, stronger line and brighter lures, and fill the fish log with all
ten species — including Old Lantern, the legendary glow-bellied giant that
only stirs as the light fails.

## How to play

- **Aim & cast** — move the mouse (or ↑ ↓) to set the cast angle, **hold**
  mouse / Space to charge the power meter, **release** to throw. 45° flies
  furthest; far casts reach the deep water where the valuable fish live.
- **Bait** — keys **1–3** (or click): Honey Crumb for shallow fish, Glow Worm
  for mid-water, Ember Lure for the deep. Species have favourites.
- **Wait & strike** — nibbles dip the bobber; striking early scares the fish.
  On the “!” and splash, click / Space inside the timing ring to hook it.
- **Fight** — **hold** to reel (distance falls, tension climbs), **release**
  to ease off, especially while the fish surges and leaps. Keep the tension
  needle in the green sweet spot to tire it: red too long snaps the line,
  fully slack lets it shake free.
- **The day** — dawn runs through golden hour to dusk, changing the light and
  which species are feeding. Earn the quota, check the log (**L**), visit the
  shop between days, and go again tomorrow. **X** reels in empty, **P**
  pauses, **M** mutes.

## What's inside

- 10 hand-drawn species (common Dawn Minnow to legendary Old Lantern), each
  with its own colours, pattern, silhouette, weight range, value, favourite
  bait, depth and feeding hours; catch cards show weight, length, value and
  ★ NEW RECORD ★ when you beat your best.
- A living lake: dawn→dusk sky, sun glitter path, mist, pine shore, lantern
  dock, fish shadows cruising under the surface, ripples, splashes, leaping
  hooked fish, and a rod that bends under load.
- Procedural WebAudio: cast whoosh, splashes, bite plips, reel clicks, line
  strain, catch jingles, birdsong and dusk crickets.
- Collection log with counts, best weights and total worth per species, a
  three-upgrade shop, day-end summaries, and a seeded RNG (`?seed=N`).

## Source layout (`game/js/`)

| File | Role |
| --- | --- |
| `main.js` | Frame loop, modes, day clock, screenshot staging |
| `state.js` | Constants, seeded RNG, shared state, drawing helpers |
| `species.js` | The ten fish, three baits, encounter rolls, records |
| `scene.js` | Sky, mountains, pine shore, dock, lanterns, angler + rod |
| `water.js` | Lake surface, glitter, shadows, lilies, reeds, ripples |
| `fish.js` | Procedural fish portraits from species data |
| `cast.js` | Aim, power/angle cast, bobber wait, nibbles, bite |
| `fight.js` | Reel-in battle: tension, surges, leaps, snap/slack |
| `hud.js` | Quota bar, coins, bait selector, power + fight gauges |
| `screens.js` | Title, help, catch card, fish log, shop, day end |
| `audio.js` | Synthesised sound effects and ambience |
| `input.js` | Mouse + keyboard in logical 1280×720 space |

Screenshot staging for the entry images: `game/index.html?shot=cover|cast|catch|log&seed=1`
composes deterministic scenes; normal play is unaffected.

## Licence

MIT — see `LICENSE`.
