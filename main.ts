// Neon Orbit Pinball — the hand-in program for make.fun's
// "Make the best pinball game" bounty (competition
// best-pinball-game-20261208-1600).
//
// The game lives in game/ as plain static files (game/index.html plus its
// ES modules, canvas art drawn in code, WebAudio synth sounds, no network
// request at all), and this program hands it in: it copies game/ and
// screenshots/ from beside this file into the output directory and writes
// output/dossier.json, the summary the judge reads, using the vendored
// make.fun library (vendor/makefun-game.ts, copied from the kit unchanged).
//
// A complete original pinball game: a spring plunger, two flippers, three
// pop bumpers, two slingshots, N-E-O rollover lanes with a multiplier, three
// drop targets, a spinner and a ramp that pays a 5,000 jackpot at x5.
// Three balls per game, a ball save on every launch, a high score kept in
// localStorage. Screenshots are real renders of the game's own code, taken
// through its deterministic ?shot= routes (see shots.json).
//
// Serve it locally with `node serve.ts`, then open http://localhost:8080.
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDossier,
  DOSSIER_MAX_BYTES,
  DOSSIER_MAX_IMAGES,
  DossierError,
  GAME_PATH_MAX_BYTES,
  INDEX_HTML_MAX_BYTES,
  type DossierCaps,
} from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// --- Guards: refuse early with a plain message instead of handing in a
// broken entry. ---

// Guard 1: the game must have its entry page, and it must not be empty.
const indexPath = join(here, 'game', 'index.html');
if (!existsSync(indexPath) || !statSync(indexPath).isFile()) {
  console.error('main.ts: game/index.html is missing — the game has no entry page to hand in.');
  process.exit(1);
}
if (statSync(indexPath).size === 0) {
  console.error('main.ts: game/index.html is empty — nothing to hand in.');
  process.exit(1);
}

// Guard 2: screenshots/ must hold 3 or 4 real images, each within the cap.
const shotsDir = join(here, 'screenshots');
const shotNames = existsSync(shotsDir)
  ? readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort()
  : [];
if (shotNames.length < 3 || shotNames.length > 4) {
  console.error(`main.ts: screenshots/ holds ${shotNames.length} images — this entry needs 3 or 4.`);
  process.exit(1);
}
for (const name of shotNames) {
  const shotPath = join(shotsDir, name);
  const bytes = statSync(shotPath).size;
  if (bytes > 262144) {
    console.error(`main.ts: screenshots/${name} is ${bytes} bytes — over the 256 KiB cap.`);
    process.exit(1);
  }
  const head = readFileSync(shotPath).subarray(0, 3);
  const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e;
  const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
  if (!isPng && !isJpeg) {
    console.error(`main.ts: screenshots/${name} is neither a PNG nor a JPEG.`);
    process.exit(1);
  }
}

// Guard 3: every game module the entry page loads must exist.
const modules = ['config.js', 'physics.js', 'table.js', 'sound.js', 'input.js', 'render.js', 'shots.js', 'main.js'];
for (const mod of modules) {
  if (!existsSync(join(here, 'game', 'src', mod))) {
    console.error(`main.ts: game/src/${mod} is missing — the game cannot run without it.`);
    process.exit(1);
  }
}

// --- Copy the entry and build its dossier. ---

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the bytes; the others
// refuse an entry the scorer would refuse (more than 4 screenshots or one
// over 256 KiB; more than 993 files in game/ or 48 MiB of game files in
// all, or a path under game/ over 1000 bytes).
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(listRefusals(out, caps, err));
  process.exitCode = 1;
}

// --- Refusal listing: every reason buildDossier would refuse, in plain
// words, so a local run shows all of them at once instead of one at a
// time. It reads only directory listings and each screenshot's first
// bytes, the same way buildDossier walks the tree. ---

function listRefusals(dir: string, caps: DossierCaps, firstError: Error): string {
  const lines: string[] = [];
  const fmt = (n: number): string => n.toLocaleString('en-US');
  const gameDir = join(dir, 'game');
  const shotDir = join(dir, 'screenshots');

  if (!existsSync(gameDir)) {
    lines.push('dossier: game/ is missing or not a directory (it holds the static files, index.html at its root)');
  } else {
    let files = 0;
    let bytes = 0;
    const stack: string[] = [''];
    while (stack.length > 0) {
      const rel = stack.pop()!;
      const abs = rel === '' ? gameDir : join(gameDir, rel);
      for (const entry of readdirSync(abs, { withFileTypes: true })) {
        const path = rel === '' ? entry.name : `${rel}/${entry.name}`;
        if (Buffer.byteLength(path) > GAME_PATH_MAX_BYTES) {
          lines.push(`dossier cap: game/${path} is a path of ${fmt(Buffer.byteLength(path))} bytes (max ${fmt(GAME_PATH_MAX_BYTES)})`);
        }
        if (entry.isDirectory()) {
          stack.push(path);
        } else if (entry.isFile()) {
          files++;
          bytes += statSync(join(gameDir, path)).size;
        } else {
          lines.push(`dossier: game/${path} is a link or special file (game/ holds plain files and directories only)`);
        }
      }
    }
    if (files > caps.game_max_files!) lines.push(`dossier cap: game/ has ${fmt(files)} files (max ${fmt(caps.game_max_files!)})`);
    if (bytes > caps.game_max_bytes!) lines.push(`dossier cap: game/'s files come to ${fmt(bytes)} bytes (max ${fmt(caps.game_max_bytes!)})`);
    const index = join(gameDir, 'index.html');
    if (!existsSync(index)) lines.push('dossier: game/index.html is missing (the page a browser opens, at game/\'s root)');
    else if (statSync(index).size > INDEX_HTML_MAX_BYTES) lines.push(`dossier cap: game/index.html is ${fmt(statSync(index).size)} bytes (max ${fmt(INDEX_HTML_MAX_BYTES)})`);
  }

  if (!existsSync(shotDir)) {
    lines.push('dossier: screenshots/ is missing or not a directory (it holds your PNG or JPEG screenshots, the first by name the cover)');
  } else {
    const shots = readdirSync(shotDir).filter((n) => !n.startsWith('.')).sort();
    if (shots.length === 0) lines.push('dossier: screenshots/ holds no image (the first by name is the cover)');
    const maxShots = Math.min(caps.screenshots?.max ?? DOSSIER_MAX_IMAGES, DOSSIER_MAX_IMAGES);
    const maxShotBytes = Math.min(caps.screenshots?.max_bytes ?? DOSSIER_MAX_BYTES, DOSSIER_MAX_BYTES);
    if (shots.length > maxShots) lines.push(`dossier cap: screenshots/ has ${fmt(shots.length)} files (max ${fmt(maxShots)}): ${shots.join(', ')}`);
    for (const name of shots) {
      const shotPath = join(shotDir, name);
      const size = statSync(shotPath).size;
      if (size > maxShotBytes) lines.push(`dossier cap: screenshots/${name} is ${fmt(size)} bytes (max ${fmt(maxShotBytes)})`);
      const head = readFileSync(shotPath).subarray(0, 8);
      const isPng = head[0] === 0x89 && head[1] === 0x50 && head[2] === 0x4e && head[3] === 0x47;
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) lines.push(`dossier: screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }

  if (lines.length === 0) return `main.ts: no dossier.json written: ${firstError.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${lines.length === 1 ? '1 reason' : `${lines.length} reasons`}):`,
    ...lines.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${firstError.message})`,
  ].join('\n');
}
