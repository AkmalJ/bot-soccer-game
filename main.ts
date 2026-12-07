// BLITZ ARENA 4v4 — hand-in program for the make.fun soccer bounty.
//
// What this program does, in plain terms: it takes the finished game in
// game/ and the four screenshots in screenshots/, copies both into the
// output directory exactly as they stand, and then writes dossier.json
// into that same output using the kit's own buildDossier, so the dossier
// the grader rebuilds from the output can match byte for byte.
//
// The run is deterministic: files are copied in sorted name order, no
// clock or random value reaches the output, and the output directory
// itself is never removed (only files this program wrote are refreshed).

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

const repoDir = dirname(fileURLToPath(import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// The caps the competition fixes for the dossier: a 160 KiB source text
// cap, at most 4 screenshots of at most 256 KiB each, and the game tree
// caps (993 entries, 48 MiB, 1,000-byte paths).
const DOSSIER_CAPS = {
  text_max_bytes: 163_840,
  screenshots: { max: 4, max_bytes: 262_144 },
  game_max_files: 993,
  game_max_bytes: 48 * 1024 * 1024,
  game_path_max_bytes: 1_000,
} as const;

function sortedEntries(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true })
    .map((entry) => entry.name)
    .sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
}

// Copy one tree (game/ or screenshots/) into the output, refreshing files
// this program placed there on an earlier run but never deleting the
// output directory itself.
function copyTree(sourceName: string): void {
  const from = join(repoDir, sourceName);
  const to = join(outputDir, sourceName);
  if (!existsSync(from)) {
    throw new Error(`main.ts: the repository holds no ${sourceName}/ directory`);
  }
  mkdirSync(to, { recursive: true });
  for (const name of sortedEntries(from)) {
    cpSync(join(from, name), join(to, name), { recursive: true, force: true });
  }
}

function main(): void {
  mkdirSync(outputDir, { recursive: true });
  copyTree("game");
  copyTree("screenshots");

  // Build the dossier from the output tree itself, so what the grader
  // rebuilds from /output is the same byte stream by construction.
  const dossier = buildDossier(outputDir, DOSSIER_CAPS);
  const dossierPath = join(outputDir, "dossier.json");
  if (existsSync(dossierPath)) rmSync(dossierPath);
  writeFileSync(dossierPath, dossier);
}

main();
