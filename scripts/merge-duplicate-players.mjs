#!/usr/bin/env node
/**
 * Fusionne les doublons d’effectif (typos de nom) vers l’ID RBFA canonique.
 *
 *   node scripts/merge-duplicate-players.mjs
 *   node scripts/merge-duplicate-players.mjs --dry-run
 */
import { readFileSync, writeFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DRY = process.argv.includes("--dry-run");

/** ghost (ancien / mal orthographié) → canonique (RBFA) */
const MERGES = {
  "p-arlon-26": "p-arlon-31", // Lommel → Lhommel
  "p-aye-5": "p-aye-26", // Godfroid → Godefroid
  "p-bastogne-21": "p-bastogne-24", // Herve Sikpe → Ayité Hervé Sikpe Gabiam
  "p-marloie-13": "p-marloie-28", // Santi Mosquera → Santiago Mosquera Acosta
  "p-nothomb-7": "p-nothomb-33", // Larrucia → Laruccia
  "p-nothomb-11": "p-nothomb-32", // Thierry → Thiéry
  "p-vaux-sur-sure-7": "p-vaux-sur-sure-25", // Watriaux → Wattiaux
};

function remapId(id) {
  if (!id) return id;
  return MERGES[id] || id;
}

function remapLiveFile(filePath) {
  const data = JSON.parse(readFileSync(filePath, "utf8"));
  let remapped = 0;
  for (const row of Object.values(data.matches || {})) {
    if (Array.isArray(row.events)) {
      for (const ev of row.events) {
        if (ev.playerId && MERGES[ev.playerId]) {
          ev.playerId = MERGES[ev.playerId];
          remapped += 1;
        }
        if (ev.assistId && MERGES[ev.assistId]) {
          ev.assistId = MERGES[ev.assistId];
          remapped += 1;
        }
      }
    }
    if (Array.isArray(row.appearances)) {
      const byPlayer = new Map();
      for (const app of row.appearances) {
        const pid = remapId(app.playerId);
        if (pid !== app.playerId) remapped += 1;
        app.playerId = pid;
        if (!pid) continue;
        const prev = byPlayer.get(pid);
        if (!prev) {
          byPlayer.set(pid, { ...app });
          continue;
        }
        // Même joueur deux fois (ex. Lommel + Lhommel) → une seule ligne.
        prev.minutes = Math.max(prev.minutes || 0, app.minutes || 0);
        prev.started = Boolean(prev.started || app.started);
      }
      row.appearances = [...byPlayer.values()];
    }
  }
  if (!DRY) writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n");
  return remapped;
}

function removeGhostPlayers(champPath) {
  let src = readFileSync(champPath, "utf8");
  const ghosts = Object.keys(MERGES);
  let removed = 0;
  for (const id of ghosts) {
    const re = new RegExp(
      `\\n  \\{\\s*\\n    id: "${id}",[\\s\\S]*?\\n  \\},`,
      "m"
    );
    if (!re.test(src)) {
      console.warn(`  joueur ${id} introuvable dans championship.ts`);
      continue;
    }
    src = src.replace(re, "\n");
    removed += 1;
  }
  if (!DRY) writeFileSync(champPath, src);
  return removed;
}

const livePath = path.join(ROOT, "data/live-results.json");
const fromPath = path.join(ROOT, "data/live-results.from-rbfa.json");
const champPath = path.join(ROOT, "src/data/championship.ts");

console.log(DRY ? "Dry-run" : "Apply");
console.log("live-results remaps:", remapLiveFile(livePath));
console.log("from-rbfa remaps:", remapLiveFile(fromPath));
console.log("championship removed:", removeGhostPlayers(champPath));
console.log("Merges:", MERGES);
