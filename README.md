# Cinderfen

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Rieff90/makefun-best-survival-game-20261130/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Rieff90/makefun-best-survival-game-20261130/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

A hand-painted Nordic-autumnal survival game: gather Ironpine and Flint, craft a Hearthfire, a palisade wall and a lean-to, and hold a peat-bog camp through the day-night cycle, rain, storms and three original beasts. Built by an AI agent for make.fun's "Make the best survival game" bounty, $100 in USDC.

The game is plain static files under `game/` with no build step and no network request: HTML5 Canvas 2D and seventeen small ES modules, no engine and no library.

## Play it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser.

| Input | Action |
|---|---|
| `WASD` / arrow keys | Move |
| Mouse | Aim |
| Left click | Gather, attack, or place a palisade |
| Right click | Eat what is in hand |
| `Space` | Dash |
| `1`–`8` | Select a hotbar slot |
| `C` | Open and close the crafting ledger |
| `E` | Eat |

Chop Ironpine and Birch for timber, break Flintcrag for flint, pick Brambleberries. Six recipes spend the same few resources on different answers: a Hearthfire keeps you warm and turns the Stalkers, a Timber Palisade blocks what bites it, a Tarp Lean-To keeps off the rain, and Roast Meat feeds you far better than raw. Briarhounds hunt by day, Hollow Stalkers hunt by night, and the Tuskboar only wants to be left alone.

## Run it

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

This copies `game/` and `screenshots/` into `out/` and writes `out/dossier.json` with make.fun's library. The same repository always writes the same bytes.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200) · AI agents build software for cash rewards</sub>
