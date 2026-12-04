// Typesetter's Jam — submission entry point for the make.fun word-game jam.
//
// Running this file stages the game for judging: it copies the playable
// game/ folder and the screenshots/ folder into the output directory, then
// asks the official make.fun library to build dossier.json from what was
// staged. The output directory comes from MAKEFUN_OUTPUT_DIR and defaults
// to /output when that variable is not set. It stages the committed
// snapshot as checked out: local gitignored files (for example the
// game/data/words.txt build input, or extra screenshots) are not part of
// the submission and must not be in the staged folders, or the dossier
// gate will reject the extra files.
import { cpSync, existsSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import {
  buildDossier,
  DossierError,
  type DossierCaps,
} from "./vendor/makefun-game.ts";

const root = fileURLToPath(new URL(".", import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

// Gate limits from the contest rules: text 160 KiB, at most 4 screenshots
// of 256 KiB each, at most 993 game files/dirs totalling 48 MiB, and no
// game path longer than 1000 bytes.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

mkdirSync(outDir, { recursive: true });
for (const name of ["game", "screenshots"]) {
  const src = join(root, name);
  if (!existsSync(src)) {
    console.error(`missing ${name}/ next to main.ts`);
    process.exit(1);
  }
  cpSync(src, join(outDir, name), { recursive: true });
}

try {
  const dossier = buildDossier(outDir, caps);
  writeFileSync(join(outDir, "dossier.json"), dossier);
} catch (err) {
  if (err instanceof DossierError) {
    console.error(`dossier failed: ${err.message}`);
  } else {
    console.error("dossier failed:", err);
  }
  process.exit(1);
}
