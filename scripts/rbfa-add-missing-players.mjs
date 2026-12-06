#!/usr/bin/env node
/**
 * Ajoute dans championship.ts les joueurs présents dans les feuilles RBFA
 * (lineup + remplaçants entrés) mais absents de l’effectif kick-stats.
 *
 * Prérequis : data/rbfa-raw.json avec details remplis.
 * Usage : node scripts/rbfa-add-missing-players.mjs [--dry-run]
 */
import { readFileSync, writeFileSync, existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DRY = process.argv.includes("--dry-run");

const ALIASES = {
  "372427": "vaux-sur-sure",
  "369885": "roy",
  "367508": "nothomb",
  "372322": "assenois",
  "372464": "bercheux",
  "370867": "arlon",
  "371455": "houffalize",
  "371403": "marloie",
  "368402": "ochamps",
  "375146": "harre-manhay",
  "365876": "libin",
  "371992": "bastogne",
  "367661": "oppagne",
  "373136": "florenville",
  "367074": "gouvy",
  "371977": "aye",
};

function normalizeName(s) {
  return String(s || "")
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function scoreName(a, b) {
  const na = normalizeName(a);
  const nb = normalizeName(b);
  if (!na || !nb) return 0;
  if (na === nb) return 100;
  if (na.includes(nb) || nb.includes(na)) return 80;
  const ta = new Set(na.split(" ").filter((w) => w.length > 2));
  const tb = new Set(nb.split(" ").filter((w) => w.length > 2));
  let inter = 0;
  for (const t of ta) if (tb.has(t)) inter += 1;
  return Math.round((100 * inter) / (new Set([...ta, ...tb]).size || 1));
}

function findPlayerId(players, teamId, firstName, lastName) {
  const fn = normalizeName(firstName);
  const ln = normalizeName(lastName);
  if (!ln) return undefined;
  const pool = players.filter((p) => p.teamId === teamId);

  for (const p of pool) {
    const pfn = normalizeName(p.firstName);
    const pln = normalizeName(p.lastName);
    if (
      pln === ln &&
      fn &&
      pfn &&
      (pfn.startsWith(fn.slice(0, 3)) || fn.startsWith(pfn.slice(0, 3)))
    ) {
      return p.id;
    }
  }

  let best;
  let bestScore = 0;
  for (const p of pool) {
    const s = scoreName(
      `${p.firstName} ${p.lastName}`,
      `${firstName} ${lastName}`
    );
    if (s > bestScore) {
      bestScore = s;
      best = p;
    }
  }
  if (bestScore >= 70 && best) return best.id;

  if (ln.length >= 3) {
    const sameLast = pool.filter((p) => normalizeName(p.lastName) === ln);
    if (sameLast.length === 1) {
      const pfn = normalizeName(sameLast[0].firstName);
      if (!fn || !pfn) return sameLast[0].id;
      if (pfn.slice(0, 2) === fn.slice(0, 2) || scoreName(pfn, fn) >= 50) {
        return sameLast[0].id;
      }
    }
  }
  return undefined;
}

function guessPosition(badges, shirtNumber) {
  const b = String(badges || "").toUpperCase();
  if (b.includes("GK") || shirtNumber === 1) return "GB";
  if (b.includes("(D)") || b.includes("DEF")) return "DEF";
  if (b.includes("(M)") || b.includes("MID")) return "MIL";
  if (b.includes("(F)") || b.includes("ATT") || b.includes("FW")) return "ATT";
  return "MIL";
}

function startMinute(playerEvents, started) {
  if (started) return 0;
  let inMin = null;
  for (const e of playerEvents || []) {
    if (String(e.type || "").toLowerCase() !== "in") continue;
    const m = Number(e.minute) || 0;
    inMin = inMin == null ? m : Math.min(inMin, m);
  }
  return inMin;
}

function loadPlayers(src) {
  const players = [];
  const re =
    /\{\s*id:\s*"(p-[^"]+)",\s*teamId:\s*"([^"]+)",\s*number:\s*(\d+),\s*firstName:\s*"([^"]*)",\s*lastName:\s*"([^"]*)"/g;
  let m;
  while ((m = re.exec(src))) {
    players.push({
      id: m[1],
      teamId: m[2],
      number: Number(m[3]),
      firstName: m[4],
      lastName: m[5],
    });
  }
  return players;
}

function kickTeamId(teamMap, rbfaId) {
  const row = teamMap[rbfaId] || teamMap[String(rbfaId)];
  if (row?.kickId) return row.kickId;
  return ALIASES[String(rbfaId)] || null;
}

function escapeTs(s) {
  return String(s || "").replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

const rawPath = path.join(ROOT, "data/rbfa-raw.json");
if (!existsSync(rawPath)) {
  console.error("Manque data/rbfa-raw.json — lancez d’abord rbfa-extract.");
  process.exit(1);
}

const raw = JSON.parse(readFileSync(rawPath, "utf8"));
const teamMap = raw.teamMap || {};
const champPath = path.join(ROOT, "src/data/championship.ts");
let champSrc = readFileSync(champPath, "utf8");
const players = loadPlayers(champSrc);

const nextSeq = new Map();
for (const p of players) {
  const n = Number(String(p.id).split("-").pop()) || 0;
  nextSeq.set(p.teamId, Math.max(nextSeq.get(p.teamId) || 0, n));
}

const missingByKey = new Map();
const details = raw.details || {};
console.log(`Détails RBFA: ${Object.keys(details).length}`);

for (const detail of Object.values(details)) {
  const homeKick = kickTeamId(teamMap, detail.homeTeam?.id);
  const awayKick = kickTeamId(teamMap, detail.awayTeam?.id);
  if (!homeKick || !awayKick) continue;

  const ingest = (rows, started) => {
    for (const row of rows || []) {
      for (const side of ["home", "away"]) {
        const p = row[side];
        if (!p || (!p.firstName && !p.lastName)) continue;
        const teamId = side === "home" ? homeKick : awayKick;
        if (startMinute(p.events, started) == null) continue;
        if (findPlayerId(players, teamId, p.firstName || "", p.lastName || "")) {
          continue;
        }
        const key = `${teamId}::${normalizeName(p.firstName)}::${normalizeName(p.lastName)}`;
        if (missingByKey.has(key)) continue;
        const shirt = Number(p.shirtNumber) || 0;
        missingByKey.set(key, {
          teamId,
          firstName: p.firstName || "",
          lastName: p.lastName || "",
          number: shirt,
          position: guessPosition(p.badges, shirt),
        });
      }
    }
  };

  ingest(detail.lineup, true);
  ingest(detail.substitutes, false);
}

const toAdd = [...missingByKey.values()].sort(
  (a, b) =>
    a.teamId.localeCompare(b.teamId) ||
    a.lastName.localeCompare(b.lastName, "fr") ||
    a.firstName.localeCompare(b.firstName, "fr")
);

console.log(`Joueurs manquants: ${toAdd.length}`);
for (const p of toAdd) {
  console.log(
    `  + ${p.teamId}: ${p.firstName} ${p.lastName} (#${p.number || "?"}) ${p.position}`
  );
}

if (!toAdd.length) {
  console.log("Rien à ajouter.");
  process.exit(0);
}

if (DRY) {
  console.log("(dry-run — aucune écriture)");
  process.exit(0);
}

const blocks = toAdd.map((p) => {
  const seq = (nextSeq.get(p.teamId) || 0) + 1;
  nextSeq.set(p.teamId, seq);
  const id = `p-${p.teamId}-${seq}`;
  // number dans championship = dossard si dispo, sinon seq
  const number = p.number > 0 ? p.number : seq;
  players.push({
    id,
    teamId: p.teamId,
    number,
    firstName: p.firstName,
    lastName: p.lastName,
  });
  return `  {
    id: "${id}",
    teamId: "${p.teamId}",
    number: ${number},
    firstName: "${escapeTs(p.firstName)}",
    lastName: "${escapeTs(p.lastName)}",
    position: "${p.position}",
    nationality: "BEL",
    age: 0,
  }`;
});

// Insérer à la fin du tableau players (avant export const matches).
const matchesMarker = "export const matches";
const matchesIdx = champSrc.indexOf(matchesMarker);
if (matchesIdx < 0) {
  console.error("Impossible de trouver export const matches");
  process.exit(1);
}

const before = champSrc.slice(0, matchesIdx);
const after = champSrc.slice(matchesIdx);
const closeIdx = before.lastIndexOf("];");
if (closeIdx < 0) {
  console.error("Impossible de trouver la fin de players[]");
  process.exit(1);
}

const head = before.slice(0, closeIdx).replace(/\s*$/, "");
const insertion = ",\n" + blocks.join(",\n") + ",\n";

champSrc = head + insertion + before.slice(closeIdx) + after;
writeFileSync(champPath, champSrc);
console.log(`Ajouté ${toAdd.length} joueurs dans ${champPath}`);
