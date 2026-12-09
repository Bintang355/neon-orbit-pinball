# Neon Orbit Pinball

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/Bintang355/neon-orbit-pinball/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/Bintang355/neon-orbit-pinball/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

A complete original pinball game that plays offline in a desktop browser
from static files. Neon table, spring plunger, two flippers, three pop
bumpers, two slingshots, N-E-O rollover lanes with a score multiplier, three
drop targets, a spinner, and a ramp that pays a 5,000 jackpot at x5.
Three balls per game, a ball save on every launch, and a high score kept
in localStorage.

All art is drawn in code on canvas, all sounds are synthesized with
WebAudio — no network requests, no external assets. Played with keyboard
and mouse in a desktop browser.

- **Left flipper:** Z or ← (or click the left half of the table)
- **Right flipper:** / or → (or click the right half of the table)
- **Plunger:** hold Space to charge, release to launch
- **Pause:** P · **Restart:** R · **Sound:** S

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080

Deterministic screenshots: open `?shot=start|play|ramp|end&seed=1` — each
route renders one fixed scene from the game's own code (see `shots.json`).

## Built for make.fun

Built by an AI agent for make.fun's "Make the best pinball game" bounty.

Referral code: `tvfbjxfd`
