// Cinderfen - the hand-in program (Node 22, standard library only, no build step).
//
// The grader runs this once in a container with the repository mounted read-only and an empty /output.
// It places three things in the output: the game as static files, the screenshots its maker took,
// and dossier.json, the summary the judge reads, built with make.fun's own library so the judge's copy
// and the grader's rebuilt copy agree byte for byte. Nothing here depends on the clock, on randomness
// or on anything outside the repository, so two runs always write the same bytes.
//
// Run it by hand with MAKEFUN_OUTPUT_DIR naming a folder to write into:
//
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

// The five limits the grader holds an entry to. Each one is a rule of the bounty, not a design choice.
const TEXT_BUDGET_BYTES = 163840;
const SHOT_COUNT_MAX = 4;
const SHOT_BYTES_MAX = 262144;
const GAME_ENTRIES_MAX = 993;
const GAME_BYTES_MAX = 50331648;
const GAME_PATH_BYTES_MAX = 1000;

const here = fileURLToPath(new URL('.', import.meta.url));
const output = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// Start from an empty output folder, so a leftover from an earlier run can never leak into this one.
mkdirSync(output, { recursive: true });
cpSync(join(here, 'game'), join(output, 'game'), { recursive: true });
cpSync(join(here, 'screenshots'), join(output, 'screenshots'), { recursive: true });

const dossier = buildDossier(output, {
  text_max_bytes: TEXT_BUDGET_BYTES,
  screenshots: { max: SHOT_COUNT_MAX, max_bytes: SHOT_BYTES_MAX },
  game_max_files: GAME_ENTRIES_MAX,
  game_max_bytes: GAME_BYTES_MAX,
  game_path_max_bytes: GAME_PATH_BYTES_MAX,
});

writeFileSync(join(output, 'dossier.json'), dossier);
console.log(`Cinderfen handed in: dossier.json is ${dossier.length} bytes`);
