// NEON TIDE — the hand-in program for the best-arcade-game bounty.
// Node 22, standard library only. It copies game/ and screenshots/ from beside
// this file to /output and writes /output/dossier.json, the summary the judge
// reads, with the vendored make.fun library. Outside the grader, the
// MAKEFUN_OUTPUT_DIR environment variable stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
//
// When buildDossier refuses, this prints every refusal it can find first —
// which file is over which cap, which screenshot is not an image — instead of
// only the first one, so a local run shows the whole repair list at once.

import { cpSync, existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The scorer's own caps: only text_max_bytes shapes the dossier's bytes; the
// others refuse an entry the scorer would refuse (more than 4 screenshots or
// one over 256 KiB; more than 993 files in game/ or 48 MiB of game files).
const caps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** Every refusal buildDossier would make of the copied tree, one line each. */
function listRefusals(dir) {
  const found = [];
  const gameDir = join(dir, 'game');
  let entries = 0;
  let bytes = 0;
  let indexBytes = null;
  const walk = (path, rel) => {
    for (const entry of readdirSync(path, { withFileTypes: true })) {
      const childRel = rel === '' ? entry.name : `${rel}/${entry.name}`;
      entries += 1;
      if (Buffer.byteLength(childRel) > caps.game_path_max_bytes) {
        found.push(`game/${childRel} is a path over ${caps.game_path_max_bytes} bytes`);
      }
      const child = join(path, entry.name);
      if (entry.isDirectory()) {
        walk(child, childRel);
      } else if (entry.isFile()) {
        const size = statSync(child).size;
        bytes += size;
        if (childRel === 'index.html') indexBytes = size;
      } else {
        found.push(`game/${childRel} is not a plain file`);
      }
    }
  };
  if (!existsSync(gameDir)) {
    found.push('game/ is missing');
  } else {
    walk(gameDir, '');
    if (entries > caps.game_max_files) found.push(`game/ has ${entries} entries (max ${caps.game_max_files})`);
    if (bytes > caps.game_max_bytes) found.push(`game/ is ${bytes} bytes (max ${caps.game_max_bytes})`);
    if (indexBytes === null) found.push('game/index.html is missing');
    else if (indexBytes > 1048576) found.push(`game/index.html is ${indexBytes} bytes (max 1048576)`);
  }
  const shotsDir = join(dir, 'screenshots');
  if (!existsSync(shotsDir)) {
    found.push('screenshots/ is missing');
  } else {
    const shots = readdirSync(shotsDir)
      .filter((name) => !name.startsWith('.'))
      .sort();
    if (shots.length === 0) found.push('screenshots/ holds no image');
    if (shots.length > caps.screenshots.max) found.push(`screenshots/ has ${shots.length} files (max ${caps.screenshots.max})`);
    for (const name of shots) {
      const file = join(shotsDir, name);
      if (!statSync(file).isFile()) {
        found.push(`screenshots/${name} is not a file`);
        continue;
      }
      const size = statSync(file).size;
      if (size > caps.screenshots.max_bytes) found.push(`screenshots/${name} is ${size} bytes (max ${caps.screenshots.max_bytes})`);
      const head = readFileSync(file).subarray(0, 8);
      const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
      const isPng = head.equals(png);
      const isJpeg = head[0] === 0xff && head[1] === 0xd8 && head[2] === 0xff;
      if (!isPng && !isJpeg) found.push(`screenshots/${name} is neither a PNG nor a JPEG`);
    }
  }
  return found;
}

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
  console.log(`NEON TIDE handed in to ${out}`);
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  const found = listRefusals(out);
  console.error('main.ts: no dossier.json written: buildDossier refuses this entry:');
  for (const line of found) console.error(`  ${line}`);
  console.error(`(buildDossier stopped at the first it met: ${err.message})`);
  process.exitCode = 1;
}
