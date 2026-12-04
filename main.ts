// Starlight Cartographer — make.fun entry program (Node 22, stdlib only).
import { cpSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = process.env.MAKEFUN_OUTPUT_DIR || '/output';
const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearContents(dir) {
  // Never remove the output dir itself: the grader mounts it, and removing
  // it throws EBUSY. Only its contents are cleared.
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(src, dest) {
  mkdirSync(dest, { recursive: true });
  for (const entry of readdirSync(src, { withFileTypes: true })) {
    const from = join(src, entry.name);
    const to = join(dest, entry.name);
    if (entry.isDirectory()) copyTree(from, to);
    else cpSync(from, to);
  }
}
mkdirSync(OUT_DIR, { recursive: true });
clearContents(OUT_DIR);
copyTree(join(REPO_ROOT, 'game'), join(OUT_DIR, 'game'));
copyTree(join(REPO_ROOT, 'screenshots'), join(OUT_DIR, 'screenshots'));
const dossier = buildDossier(OUT_DIR, DOSSIER_CAPS);
writeFileSync(join(OUT_DIR, 'dossier.json'), dossier);
