// The hand-in program (Node 22, standard library only): copy game/ and
// screenshots/ from this repository into /output (or $MAKEFUN_OUTPUT_DIR)
// and write /output/dossier.json with buildDossier from the kit's
// vendor/makefun-game.ts. It runs twice in the grader and both runs
// must write the same bytes, so the output directory is wiped first
// and nothing here depends on the clock, the network or the environment
// beyond the output directory itself.
import { buildDossier } from "./vendor/makefun-game.ts";
import { cpSync, mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = dirname(fileURLToPath(import.meta.url));
const outDir = process.env.MAKEFUN_OUTPUT_DIR ?? "/output";

mkdirSync(outDir, { recursive: true });
rmSync(join(outDir, "game"), { recursive: true, force: true });
rmSync(join(outDir, "screenshots"), { recursive: true, force: true });
rmSync(join(outDir, "dossier.json"), { force: true });
cpSync(join(repoRoot, "game"), join(outDir, "game"), { recursive: true });
cpSync(join(repoRoot, "screenshots"), join(outDir, "screenshots"), { recursive: true });

const dossier = buildDossier(outDir, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
});
writeFileSync(join(outDir, "dossier.json"), dossier);
