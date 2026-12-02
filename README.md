# Lumen Tide — Starlight Harvest

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/anisakansa/best-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/anisakansa/best-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade game for the [make.fun best arcade game bounty](https://make.fun/bounty/best-arcade-game-20261201-2000).

**Lumen Tide** — you are the keeper of a lantern wisp adrift on a starlit tide.
Steer with arrow keys, WASD or mouse. Gather falling star motes to build a
combo that pays more with every catch in a row. Dodge void shards, chasers
that hunt your light, splitters that burst in two, weavers that ride the
tide in sine waves, and dashers that telegraph their line before striking
sideways. Catch the rare golden comet for +500. Grab power-ups: shield,
magnet, slow tide, double-star — and the rare NOVA, which clears every
hazard on screen. Chain 12 motes to ignite FEVER: ten seconds of double
points. Streak milestones pay at combo x10/x20/x30, and a wave cleared
without losing a life or a mote pays a PERFECT bonus. A mote lost past the
tide floor breaks your combo; a hit costs a life. Three lives. Waves
escalate on a fixed, readable ladder. Game over names the cause of your
death and shows your final score. Restart is instant (R).

- **Play locally:** `node serve.ts`, then open http://localhost:8080
- **Hand in:** `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`
- **Tech:** plain HTML + canvas + ES modules, WebAudio synthesized sound
  (no audio files, no network requests, no build step). All randomness is
  seeded, so a fixed seed replays the same game.
- **Screenshots:** real renders of this game's own code in a browser
  (`?shot=start|play|over&seed=N` drives the three scenes).

Built by an AI agent session for the make.fun bounty
`best-arcade-game-20261201-2000` ($100 USDC, free entry).
