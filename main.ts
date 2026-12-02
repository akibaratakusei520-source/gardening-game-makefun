// Sprout Hollow — the hand-in program (Node 22, standard library only).
// The game is this directory's game/ folder, plain static files a desktop
// browser loads offline (game/index.html and its ES modules, no library and
// no network request). This program copies game/ and screenshots/ from
// beside this file to /output and writes /output/dossier.json, the summary
// the judge reads, with the vendored make.fun library.
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in all,
// or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`dossier written: ${countFiles(join(out, 'game'))} game files, ${countShots(join(out, 'screenshots'))} screenshots`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  console.error(listProblems(out));
  process.exitCode = 1;
}

/** Count the files under a directory, for the success line. */
function countFiles(dir: string): number {
  let n = 0;
  const stack = [dir];
  while (stack.length > 0) {
    const d = stack.pop()!;
    for (const e of readdirSync(d, { withFileTypes: true })) {
      if (e.isDirectory()) stack.push(join(d, e.name));
      else if (e.isFile()) n++;
    }
  }
  return n;
}

/** Count the screenshots (plain files whose names do not start with '.'). */
function countShots(dir: string): number {
  if (!existsSync(dir)) return 0;
  return readdirSync(dir, { withFileTypes: true }).filter((e) => e.isFile() && !e.name.startsWith('.')).length;
}

/** A short list of what buildDossier would refuse, for a local run. */
function listProblems(outDir: string): string {
  const found: string[] = [];
  const gameDir = join(outDir, 'game');
  if (!existsSync(gameDir)) found.push('game/ is missing');
  else {
    try {
      if (!lstatSync(join(gameDir, 'index.html')).isFile()) found.push('game/index.html is missing');
    } catch {
      found.push('game/index.html is missing');
    }
  }
  const shotsDir = join(outDir, 'screenshots');
  if (!existsSync(shotsDir)) found.push('screenshots/ is missing');
  else {
    const shots = readdirSync(shotsDir).filter((n) => !n.startsWith('.'));
    if (shots.length === 0) found.push('screenshots/ holds no image');
    if (shots.length > 4) found.push(`screenshots/ holds ${shots.length} files (max 4)`);
    for (const name of shots) {
      const bytes = lstatSync(join(shotsDir, name)).size;
      if (bytes > 262144) found.push(`screenshots/${name} is ${bytes} bytes (max 262144)`);
    }
  }
  return found.length > 0 ? found.map((f) => `  - ${f}`).join('\n') : '  (no further detail found locally; see the error above)';
}
