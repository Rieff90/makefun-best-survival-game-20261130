# PLAN.md — Cinderfen (`best-survival-game-20261130-2200`)

## 1. Execution Track & Competition Economics
- **Execution Track:** `Track B (Cleanroom Handoff - transcript checks active)` (`transcripts_required: true`, `authorship: 12`, `repo_created_after_open: true`, `license: osi`, `Force_Last`, `handed_over_places: none`).
- **Competition:** [Make the best survival game (`best-survival-game-20261130-2200`)](https://make.fun/bounty/best-survival-game-20261130-2200)
- **Entry Fee:** `$0.00` (free entry)
- **Prize Pool:** `$100.00 USDC` on Solana across 50 paid places (`1st: $20`, `2nd: $11`, `3rd: $7`, `4th: $5`, `5th: $3`, `6th–14th: $2`, `15th–50th: $1`).
- **Deadline:** `2026-12-01T22:00:00Z` (`2026-12-02 05:00 WIB`), blind rounds (`04:00Z`, `10:00Z`, `16:00Z`, `22:00Z`).
- **Handoff Rule:** Prototype code lives strictly on `proto/best-survival-game-20261130-2200` for human inspection only. The `main` branch holds ONLY `PLAN.md` and `HANDOFF_SPEC.md` so the local Windows agent (`Claude Code` or `hermes-agent`) authors 100% of the final repo fresh after competition open and passes `thinking_reproduces`, `thinking_revised`, and `thinking_own_work`.

## 2. Target Benchmark & Prize Cutoff
- **Leaderboard Visibility:** Blind (`blindRounds.board: "hidden"`), ~8,859 total submissions.
- **Qualification Cutoff:** Top 200 entrants on the development board advance to the Final Heat -> 3 Swiss rounds -> Top 40 Playoff -> Top 50 paid (Top 10 hosted live on `makefun.gg`).
- **Rubric Target:** Win pairwise matchups judged by `z-ai/glm-5.3-flash` on `dossier-view/v1` (1,536 input tokens: 1 JPEG contact sheet with 768×480 cover + 3 smaller thumbnails + short source outline) across all 5 criteria in strict priority order:
  1. **Complete survival game in screenshots:** Character, world with day & night, health & hunger readouts, small inventory, something gathered, something built, and a threat on screen.
  2. **Fun & depth:** Gather -> craft -> answer danger loop, day-night safety shift, and meaningful resource trade-offs.
  3. **Feel & polish:** Responsive WASD + mouse controls, instant hit/pickup feedback, and wide camera showing approaching threats early.
  4. **Look & originality:** Cohesive weather, lighting, mood, distinct original creatures, and HUD painted in the exact same art style as the world.
  5. **Structure:** Clean single-responsibility ES modules under `game/src/` with descriptive file and function names visible in the source outline.

## 3. Winning Mechanism
Because the AI judge never runs the game and decides pairwise wins primarily from a 1,536-token `dossier-view/v1` contact sheet (768×480 cover + 3 thumbnails) plus a short source outline, winning requires a 16:10 (1280×800) painterly original survival game (**Cinderfen**) whose four real browser-rendered screenshots each communicate all survival pillars unmistakably at thumbnail scale — day camp with threat, dramatic firelit night siege, active gathering & crafting trade-offs, and stormy dusk defense — backed by a clean, zero-dependency, 12-module ES architecture.

## 4. Differentiation & Exclusions
### What We Will Do Differently
- **Original World & Art Direction ("Cinderfen"):** Hand-painted Nordic-autumnal bog-woodland aesthetic rendered procedurally on HTML5 Canvas 2D — mossy peat & amber grass strata, layered swaying Ironpine and Birch trees with soft ground shadows, flint-veined granite boulders, glowing Hearthfire dynamic lightmaps, drifting autumn leaves, rain streaks, and lightning ambiance.
- **World-Matched Diegetic HUD:** Carved dark-oak and hammered-brass HUD panels with warm parchment numerals, high-contrast Crimson (Health), Amber (Hunger), Ember-Gold (Warmth), and Day/Night brass astrolabe dial — explicitly sized for legibility when downscaled to 768×480 and 256×160 thumbnails.
- **Exact 16:10 Aspect Ratio (1280×800):** Matches the judge contact sheet's 768×480 cover box at an exact 0.6× scale with zero letterboxing waste.
- **Visible Survival Trade-Offs & Distinct Original Creatures:** Original creatures (**Briarhound**, **Hollow Stalker**, **Tuskboar**) with distinct silhouettes, eye glows, and attack telegraphs; clear resource trade-offs (burn Timber to fuel Hearthfire warmth vs build Timber Palisades vs craft Flint Spear; eat raw Brambleberries vs roast them at Hearthfire for double value + healing).
- **Textbook Modular Outline (Criterion 5):** 12 focused ES modules (`config.js`, `random.js`, `world.js`, `daynight.js`, `weather.js`, `player.js`, `inventory.js`, `crafting.js`, `building.js`, `creatures.js`, `combat.js`, `audio.js`, `renderer.js`, `hud.js`, `shots.js`, `main.js`) with zero external dependencies and deterministic `?shot=` states for real browser capture.

### What We Will Deliberately Avoid
- **No external engines, CDNs, or web fonts:** Zero risk of `references` gate failure, zero `thinking_reproduces` penalty from vendored bloat, 100% offline static files.
- **No commercial clones:** Zero Minecraft blocks, Don't Starve names, or copied assets/sounds.
- **No microscopic UI or cluttered walls of text:** Avoid tiny 9px labels that turn into unreadable mush on the judge's contact sheet.
- **No fake/composited screenshots:** Every screenshot is a real Chromium render of `game/index.html` running the live game engine.
- **No prototype code on `main`:** Keep `main` strictly cleanroom (`PLAN.md` + `HANDOFF_SPEC.md`) to protect `thinking_reproduces` and `thinking_own_work`.

## 5. Primary Failure Mode & Mitigation
- **Primary Failure Mode:** Either (1) screenshots failing to display all 7 Criterion-1 elements cleanly at thumbnail scale (or exceeding 256 KiB / violating dimensions), or (2) transcript gate rejection (`thinking_reproduces`, `thinking_revised`, `thinking_in_window`, or `handed_over` session) during local Windows execution.
- **Mitigation:**
  - Build and visually inspect a 768×480 + 3-thumbnail simulated contact sheet in the sandbox before handoff, verifying every Criterion-1 element is legible at reduced size and every JPEG is `< 200 KiB` at `1280×800`.
  - Include a strict automated verification script (`verify-entry.mjs` spec in `HANDOFF_SPEC.md`) checking all gate rules, file counts, zero network refs, JPEG dimensions/bytes, `dossier.json` determinism, and dual-run byte identity.
  - Provide Bos Rieff a clean Track B local execution checklist enforcing fresh session start, native Write/Edit authoring, >= 2 iterative edits on core files, and `makefun.mjs check --commit <sha> --transcripts <bundle.tar.gz>` before local Solana-signed `submit`.
