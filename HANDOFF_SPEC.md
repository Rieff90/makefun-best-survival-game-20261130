# HANDOFF_SPEC.md — Cinderfen (`best-survival-game-20261130-2200`)

**Execution Track:** `Track B (Cleanroom Handoff — transcript checks active)`
**Cleanroom Rule:** Write every file fresh using native Write/Edit tools in a new local session started AFTER competition open (`2026-11-30T22:00:00Z`). NEVER read, `cat`, or merge the `proto/best-survival-game-20261130-2200` branch. Perform at least 2 separate iterative edits on core source files (`game/src/renderer.js`, `game/src/hud.js`, `main.ts`) so `thinking_revised` passes cleanly.

---

## 1. Repository Layout & Gate Caps

Create the following files in the entry repository root:
- `LICENSE` — OSI-approved MIT license (copy or author fresh).
- `vendor/makefun-game.ts` — Copied **byte-for-byte unchanged** from the competition kit (`starter/vendor/makefun-game.ts`).
- `main.ts` — Node 22 entrypoint (stdlib only, >= 1 authored line) that copies `game/` and `screenshots/` to `process.env.MAKEFUN_OUTPUT_DIR ?? '/output'` and writes `dossier.json` via `buildDossier(out, caps)` with `text_max_bytes: 163840`, `screenshots: { max: 4, max_bytes: 262144 }`, `game_max_files: 993`, `game_max_bytes: 50331648`, `game_path_max_bytes: 1000`.
- `serve.ts` — Simple local static HTTP server serving `game/` on `http://localhost:8080` for Chrome play-testing & screenshot capture.
- `shots.json` — List of the 4 deterministic shot URLs (`1-day-camp.jpg`..`4-storm-dusk.jpg`).
- `screenshots/` — Exactly **4 real browser-rendered JPEG screenshots** (`1-day-camp.jpg`, `2-night-siege.jpg`, `3-gather-craft.jpg`, `4-storm-dusk.jpg`), each **1280×800** (16:10, matches judge 768×480 cover at exact 0.6× scale with zero letterboxing) and **<= 240 KiB** (strict gate cap: 256 KiB).
- `game/` — Pure offline static files (zero external URLs, zero CDNs, zero Google Fonts, zero vendored JS bloat):
  - `game/index.html` — Minimal shell with `<canvas id="game-canvas" width="1280" height="800">`, `<link rel="stylesheet" href="./style.css">`, `<script type="module" src="./src/main.js"></script>`.
  - `game/style.css` — Full-viewport dark-peat framing (`#141210`), centered 16:10 canvas with `#4a3a28` brass-wood border.
  - `game/src/` — **16 single-responsibility ES modules** (maximizes Criterion 5 source outline clarity).

---

## 2. Module Architecture & Exported API (Criterion 5)

Split `game/src/` into these 16 focused files with descriptive top-level exports so `dossier-view/v1`'s outline reads cleanly:

1. `game/src/config.js` — Exports `VIEW_WIDTH` (1280), `VIEW_HEIGHT` (800), `WORLD_WIDTH` (2600), `WORLD_HEIGHT` (1900), `TILE_SIZE` (48), `DAY_LENGTH_SECONDS` (150), `PALETTE`, `ITEM_DEFS`, `HOTBAR_ORDER`.
2. `game/src/random.js` — Exports `createRng(seed)` (Mulberry32), `hash2D(ix, iy, seed)`, `valueNoise2D(x, y, seed)`, `fbm2D(x, y, seed, octaves)`.
3. `game/src/world.js` — Exports `sampleBiome(x, y, seed)`, `isWaterAt(world, x, y)`, `generateWorld(seed)`, `spawnLootDrop(world, x, y, itemId, count)`.
   - Two ponds: Misty Fen pond at `(0.22 * W, 0.72 * H, rx=225, ry=150)` and Northern tarn at `(0.78 * W, 0.24 * H, rx=165, ry=115)`.
   - 3 biomes: `glade` (amber-moss woodland), `ridge` (granite highland), `fen` (peat marshland).
   - ~165 harvestable nodes (`ironpine`, `birch`, `flintcrag`, `berrybush`) spaced >= 64px apart and >= 150px clear of center camp; ~240 ground props (`fern`, `pebble`, `mushroom`).
4. `game/src/daynight.js` — Exports `createDayNightState(initialTime, initialDay)`, `updateDayNight(state, dt)`, `syncDayNightDerived(state)`.
   - Continuous `timeOfDay` in `[0, 1)`: Dawn (`0.00–0.12`), Day (`0.12–0.56`, temp `17°C`, darkness `0.04`), Dusk (`0.56–0.72`, temp `15°C->4°C`, darkness `0.06->0.68`), Night (`0.72–1.00`, temp `2°C->-4°C`, darkness `0.68->0.84`, threatMultiplier `2.0`).
5. `game/src/weather.js` — Exports `createWeatherState(kind)`, `updateWeather(weather, dt, rng)`.
   - 4 states: `CLEAR`, `BREEZE`, `RAIN`, `STORM`. Maintains 150 slanted raindrop particles, 34 drifting autumn leaf particles, and storm lightning flashes.
6. `game/src/inventory.js` — Exports `createInventory()`, `getSelectedItem(inv)`, `addItem(inv, itemId, amount)`, `hasIngredients(inv, cost)`, `consumeIngredients(inv, cost)`.
   - 8 hotbar slots in exact order: `spear`, `torch`, `timber`, `flint`, `berries`, `raw_meat`, `roast_meat`, `palisade`.
7. `game/src/building.js` — Exports `STRUCTURE_DEFS`, `createStructure(kind, x, y, fuelRatio)`, `updateStructures(structures, dt, weatherKind)`, `isNearActiveHearth(structures, x, y, range)`, `computeCampComfort(structures, x, y)`.
   - Structures:
     - `hearthfire`: radius 26, maxHp 120, maxFuel 100, lightRadius 270, warmthBonus 26.
     - `brazier`: radius 18, maxHp 90, maxFuel 120, lightRadius 210, warmthBonus 14.
     - `palisade`: radius 24, maxHp 150, blocks creatures, deals `8` thorn damage on attack.
     - `shelter` (Tarp Lean-To): radius 40, maxHp 180, warmthBonus 12, `rainShield: true` (reduces storm/rain chill by 75%).
8. `game/src/crafting.js` — Exports `RECIPES`, `canCraftRecipe(recipe, inv, structures, player)`, `craftRecipe(recipe, inv, structures, player)`.
   - 6 recipes encoding clear survival trade-offs:
     - **Hearthfire** (`4 Ironpine + 2 Flint`) — Warmth + wards Stalkers.
     - **Timber Palisade** (`3 Ironpine`) -> 2 items — Blocks beasts + spikes.
     - **Flint Brazier** (`2 Ironpine + 3 Flint`) — Perimeter night light.
     - **Tarp Lean-To** (`5 Ironpine + 2 Flint`) — Shields rain & cold.
     - **Pitch Torch** (`2 Ironpine + 1 Flint`) -> 1 item — Portable light & heat.
     - **Roast Meat** (`1 Raw Meat`, requires active Hearthfire within 145px) -> `+46 Hunger, +26 HP` vs raw meat's `+12 Hunger, -4 HP`.
9. `game/src/player.js` — Exports `createPlayer(x, y)`, `updatePlayer(state, dt)`, `eatSelectedFood(state)`.
   - WASD/Arrow movement (speed 215, Space dash 410), mouse aim, hunger decay (`0.52/s`), warmth balance against ambient temp + weather chill vs Hearthfire/Torch/Shelter comfort, passive HP regen when Hunger > 72 & Warmth > 50, HP drain if Hunger or Warmth hits 0.
10. `game/src/creatures.js` — Exports `CREATURE_DEFS`, `createCreature(kind, x, y, id)`, `updateCreatures(state, dt)`.
    - 3 original, visually distinct creatures:
      - **Briarhound** (amber-rust woodland wolf with thorn mane & fangs, HP 64, speed 138, dmg 14, drops 1 Raw Meat, red dashed lunge telegraph).
      - **Hollow Stalker** (nocturnal charcoal-antlered shadow beast with glowing `#ff9f2e` eyes, HP 82, speed 152, dmg 20, drops 2 Flint, recoils from active Hearthfire within 175px).
      - **Tuskboar** (stocky bog boar with curved ivory tusks, HP 72, speed 112, dmg 16, drops 2 Raw Meat, neutral until provoked).
11. `game/src/combat.js` — Exports `performPrimaryAction(state)`, `collectNearbyDrops(state)`, `spawnBurstParticles(particles, x, y, color, count)`, `updateParticlesAndPopups(state, dt)`.
    - Directional arc hit check (Flint Spear: reach 74, dmg 28; bare/tool: reach 54, dmg 14), white hit-flash, knockback, camera shake, wood-chip/flint-spark particles, floating popups (`+3 Ironpine`, `-28`, `WARMTH +24`), and felled tree stumps.
12. `game/src/audio.js` — Exports `createAudioEngine()` using pure Web Audio API oscillators (`playChop`, `playHit`, `playCraft`, `playEat`) — zero audio asset files.
13. `game/src/renderer.js` — Exports `createTerrainCache(world)`, `renderWorld(ctx, state)`.
14. `game/src/hud.js` — Exports `renderHud(ctx, state)`.
15. `game/src/shots.js` — Exports `applyShotPreset(state, shotName)`.
16. `game/src/main.js` — Boots canvas, binds keyboard (`WASD`, `1-8`, `C`, `E`, `Space`, `R`) & mouse (`LMB` gather/attack/place/craft, `RMB` eat/cancel), runs fixed-delta loop (or synchronous single-frame render when `?shot=` is present), exposes `window.__cinderfen`.

---

## 3. Visual Art Direction & Palette (Criterion 4)

- **Aesthetic:** Hand-painted Nordic-autumnal woodland ("Cinderfen").
- **Smooth Terrain (NO grid banding!):** Render biomes into a `260×190` `ImageData` buffer using `fbm2D` (`scale 0.0018` + detail `0.0045`), blending Glade moss (`rgb(82,99,52)`), autumn ochre meadow (`rgb(124,105,44)`), Ridge granite soil (`rgb(90,84,70)`), and Fen peat (`rgb(46,68,55)`), then upscale smoothly onto the `2600×1900` terrain cache. Overlay ~1,600 delicate grass tufts, radial warm dirt camp clearing at center, layered ponds with shoreline foam, and ferns/pebbles/mushrooms.
- **Scale & Silhouettes:** Draw the cloaked ranger at `1.22×` scale and creatures at `1.25×` scale with ground drop shadows (`rgba(12,10,8,0.38)`), legs/boots, weapon/torch in hand, and miniature painted ground drops (stacked logs, faceted flint shards, leafy berry clusters — never plain flat circles).
- **Dynamic Lighting Composite:** When `totalDark = min(0.84, dayNight.darkness + stormDark) > 0.05`, fill an offscreen `1280×800` light canvas with dusk/storm/midnight tint (`rgba(9,13,32,a)` at night), carve smooth radial gradients using `destination-out` around every active Hearthfire (`r=270`), Brazier (`r=210`), and Torch (`r=195`), composite onto main canvas, then add `lighter` warm amber bloom (`rgba(255,148,48,0.30)`) over fires.
- **World-Matched Carved-Wood & Brass HUD:**
  - Panels: `rgba(34,24,17,0.90)` fill, `#c79b52` brass border (`2.5px`), `#e8c47a` corner rivets, `Georgia, serif` typography.
  - Top-Left Vitals (`x=18, y=16, w=282, h=118`): Three `24px`-tall bars with dark text drop-shadows for crisp contrast — `HEALTH` (`#c93838`), `HUNGER` (`#d98a2b`), `WARMTH` (`#e6b83c`).
  - Top-Center Brass Astrolabe (`w=304, h=62`): Sun/crescent moon icon + `DAY N · PHASE` (`20px bold`) + `WEATHER: KIND · TEMP°C` (`13px`).
  - Bottom-Center 8-Slot Hotbar (`62×62` slots, `8px` gap): Hand-drawn vector item icons, slot numbers `1..8`, bold stack counts, bright `#e8c47a` active highlight.
  - Bottom-Left Minimap (`148×108`): Camp firelight (orange), palisades (gold), threats (red), player (white dot).
  - Right-Side Crafting Ledger (`w=302`, toggled with `C`): Lists all 6 recipes with ingredient counts colored green (affordable) or coral (missing).

---

## 4. The 4 Deterministic Screenshot Presets (`?shot=<name>&seed=1`)

Every screenshot MUST be a real Chrome render of `game/index.html?shot=<name>&seed=1` at `1280×800`, saved as JPEG (`quality ~88`, `< 240 KiB`), with zero post-editing:

1. `1-day-camp.jpg` (`?shot=day-camp&seed=1`) — **Cover Shot (768×480 top of judge sheet):**
   - `Day 2 · DAY`, `BREEZE`, player at camp center (`cx-42, cy+16`) holding Flint Spear, `HP 86`, `Hunger 74`, `Warmth 92`.
   - Built structures: active Hearthfire (`cx+38, cy+12`), Tarp Lean-To (`cx-122, cy-66`), Flint Brazier (`cx+140, cy-82`), 5 Timber Palisades forming an eastern defensive arc.
   - Gathered proof: chopped Ironpine stump + miniature log & berry ground drops + `+3 Ironpine` floating popup + populated 8-slot hotbar.
   - Threats on screen: 2 Briarhounds approaching on the right (`cx+318, cy-18` with lunge telegraph & damaged HP; `cx+365, cy+72`) cleared of overlapping trees, plus 1 Tuskboar on the upper-left (`cx-295, cy-125`).
2. `2-night-siege.jpg` (`?shot=night-siege&seed=1`) — **Night & Firelight Combat:**
   - `Day 2 · NIGHT` (`timeOfDay=0.84`), `CLEAR`, dramatic radial Hearthfire + 2 Brazier lightcones against deep midnight forest.
   - Player mid-Flint-Spear swing (`swingTimer=0.18`) striking a Hollow Stalker (`hitFlash=0.16`, `-28` popup, sparks), second Hollow Stalker telegraphing from the darkness, `WARMTH +24` popup over Hearthfire.
3. `3-gather-craft.jpg` (`?shot=gather-craft&seed=1`) — **Gathering & Crafting Trade-Offs:**
   - `Day 1 · DAY` (`timeOfDay=0.52`), `BREEZE`, `craftingOpen = true` showing the full 6-recipe Crafting Ledger on the right.
   - Player actively mining a Flintcrag boulder (`+3 Flint` popup, sparks, dropped flint & berries nearby), Tuskboar grazing in lower-left clearing.
4. `4-storm-dusk.jpg` (`?shot=storm-dusk&seed=1`) — **Weather, Mood & Shoreline Defense:**
   - `Day 3 · DUSK` (`timeOfDay=0.67`), `STORM` (`intensity=1.0`, `lightningFlash=0.14`), positioned near the Misty Fen pond shoreline (`fx = 0.22*W + 285, fy = 0.72*H - 35`).
   - Diagonal rain streaks, fortified camp with Hearthfire, Tarp Lean-To (`SHELTERED` popup), Brazier, 3 Palisades, and advancing Briarhound + Hollow Stalker.

---

## 5. Mandatory Automated Verification Assertion Suite

Before bundling transcripts or pushing to GitHub, the local agent MUST run an automated verification check confirming ALL 10 assertions pass (zero failures):

1. **Kit Vendor Integrity:** `sha256(vendor/makefun-game.ts)` matches the kit's `starter/vendor/makefun-game.ts` byte for byte.
2. **File & Size Caps:** `game/` has `<= 993` files+dirs, total size `<= 48 MiB`, `game/index.html <= 1 MiB`, no symlinks, every path `<= 1000` UTF-8 bytes.
3. **Zero Network References:** Regex scan across all `game/**/*.{html,js,mjs,css}` finds zero `http://`, `https://`, `//`, or external CDN/font URLs; every `<script>`, `<link>`, and ES `import` resolves to an existing regular file under `game/`.
4. **Screenshot Count, Names, Dimensions & Bytes:** `screenshots/` contains exactly 4 files (`1-day-camp.jpg`..`4-storm-dusk.jpg`), each valid JPEG (`FF D8 FF`), exact `1280×800` (`long <= 1280`, `short >= 480`), and `<= 256 KiB` (target `< 200 KiB`).
5. **Live Browser Boot & Zero Console Errors:** Loading each `?shot=` URL in headless/desktop Chrome boots `window.__cinderfen` cleanly with `0` uncaught errors and non-empty `structures` + `creatures`.
6. **Deterministic Dual-Run `main.ts`:** Running `MAKEFUN_OUTPUT_DIR=out1 node main.ts` and `MAKEFUN_OUTPUT_DIR=out2 node main.ts` (Node >= 22.18) exits `0` both times and produces byte-identical `out1/dossier.json` and `out2/dossier.json` (`<= 1.5 MiB`).
7. **License & Repo Hygiene:** Root `LICENSE` is a valid OSI license (MIT); no secrets, no `.env`, no `makefun-keypair.json`, and no `proto/` code committed.
8. **Simulated Contact Sheet Visual Check:** Downscale `1-day-camp.jpg` to `768×480` and shots 2–4 to `250×156` side by side; verify HEALTH/HUNGER/WARMTH, DAY/NIGHT dial, 8-slot hotbar, Hearthfire, Palisades, Shelter, gathered drops, and hostile creatures are unmistakable at thumbnail scale.
9. **Transcript Readiness:** Session started AFTER `2026-11-30T22:00:00Z`, `>= 5` assistant turns with text/thinking, `>= 2` separate edits on core files (`thinking_revised`), `>= 1` authored line in `main.ts`, `>= 30%` authored / `<= 40%` unwritten (`thinking_reproduces`).
10. **Official CLI Gate Check:** `node <kit>/cli/makefun.mjs check --repo . --commit <sha> --transcripts <bundle.tar.gz>` passes ALL gate and transcript checks before local Solana-signed `submit`.
