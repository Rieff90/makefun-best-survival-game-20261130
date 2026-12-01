// Cinderfen - hand-in program (Node 22, standard library only).
// The game is the static game/ folder beside this file. This program copies it, plus the
// screenshots its maker took, into the output directory and writes dossier.json there with
// make.fun's own library, which is vendored unchanged at vendor/makefun-game.ts.
//
//   MAKEFUN_OUTPUT_DIR=out node main.ts
//
// The write is deterministic on purpose: the same repository always yields the same bytes.

import { cpSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, type DossierCaps } from './vendor/makefun-game.ts';

// Where the hand-in goes: the grader's /output, or MAKEFUN_OUTPUT_DIR when run by hand.
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';
const repositoryRoot = fileURLToPath(new URL('.', import.meta.url));

// The grader's limits, handed to the library so it refuses here what it would refuse there.
const handInCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(join(outputDir, 'game'), { recursive: true });
cpSync(join(repositoryRoot, 'game'), join(outputDir, 'game'), { recursive: true });
mkdirSync(join(outputDir, 'screenshots'), { recursive: true });
cpSync(join(repositoryRoot, 'screenshots'), join(outputDir, 'screenshots'), { recursive: true });

const dossierBytes = buildDossier(outputDir, handInCaps);
writeFileSync(join(outputDir, 'dossier.json'), dossierBytes);

console.log(`Cinderfen handed in: dossier.json is ${dossierBytes.length} bytes`);
