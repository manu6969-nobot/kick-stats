#!/usr/bin/env node
/**
 * Associe chaque match kick-stats à la période RBFA de sa fiche officielle.
 *
 * Les identifiants RBFA de la série sont groupés par journée (8 matchs).
 * Une rencontre avancée, reportée ou dont l’aller-retour a été inversé
 * garde l’identifiant, donc la période, de cette fiche.
 *
 * Usage: node scripts/rbfa-match-periods.mjs
 * Lit data/rbfa-raw.json et data/rbfa-team-map.json, écrit data/rbfa-match-periods.json.
 */
import { readFileSync, writeFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const FIRST_RBFA_MATCH_ID = 7565511;
const MATCHES_PER_DAY = 8;

function periodFromRbfaId(rbfaId) {
  const index = Number(rbfaId) - FIRST_RBFA_MATCH_ID;
  if (!Number.isInteger(index) || index < 0) {
    throw new Error(`Identifiant RBFA hors série: ${rbfaId}`);
  }
  const rbfaMatchday = Math.floor(index / MATCHES_PER_DAY) + 1;
  const period = rbfaMatchday <= 10 ? 1 : rbfaMatchday <= 20 ? 2 : 3;
  return { rbfaMatchday, period };
}

function loadKickMatches() {
  const src = readFileSync(path.join(ROOT, "src/data/championship.ts"), "utf8");
  const matches = [];
  const re =
    /\{\s*id:\s*"(m\d+)",\s*matchday:\s*(\d+),\s*date:\s*"([^"]+)",\s*kickoff:\s*"([^"]+)",\s*status:\s*"[^"]+",\s*homeTeamId:\s*"([^"]+)",\s*awayTeamId:\s*"([^"]+)"/g;
  let m;
  while ((m = re.exec(src))) {
    matches.push({
      id: m[1],
      matchday: Number(m[2]),
      date: m[3],
      homeTeamId: m[5],
      awayTeamId: m[6],
    });
  }
  return matches;
}

const raw = JSON.parse(readFileSync(path.join(ROOT, "data/rbfa-raw.json"), "utf8"));
const teamMap = JSON.parse(
  readFileSync(path.join(ROOT, "data/rbfa-team-map.json"), "utf8")
);
const kickByFixture = new Map(
  loadKickMatches().map((match) => [
    `${match.homeTeamId}|${match.awayTeamId}`,
    match,
  ])
);

const byMatchId = {};
const moved = [];

for (const fixture of raw.calendar) {
  const home = teamMap[fixture.homeTeam?.id]?.kickId;
  const away = teamMap[fixture.awayTeam?.id]?.kickId;
  if (!home || !away) {
    throw new Error(`Équipe non mappée pour le match RBFA ${fixture.id}`);
  }
  const kick = kickByFixture.get(`${home}|${away}`);
  if (!kick) {
    throw new Error(`Pas de match kick-stats pour ${home} - ${away} (${fixture.id})`);
  }
  const { rbfaMatchday, period } = periodFromRbfaId(fixture.id);
  byMatchId[kick.id] = {
    period,
    rbfaId: String(fixture.id),
    rbfaMatchday,
  };
  const kickPeriod = kick.matchday <= 10 ? 1 : kick.matchday <= 20 ? 2 : 3;
  if (period !== kickPeriod) {
    moved.push({
      matchId: kick.id,
      fixture: `${home}-${away}`,
      playedOn: kick.date,
      kickMatchday: kick.matchday,
      rbfaMatchday,
      period,
    });
  }
}

if (Object.keys(byMatchId).length !== 240) {
  throw new Error(`Attendu 240 matchs, obtenu ${Object.keys(byMatchId).length}`);
}

const out = {
  seriesId: raw.seriesId || "CHP_131416",
  source: "Identifiants RBFA de la série, groupés par journée de 8 matchs",
  byMatchId,
};

const dest = path.join(ROOT, "data/rbfa-match-periods.json");
writeFileSync(dest, `${JSON.stringify(out, null, 2)}\n`);
console.log(`Écrit ${dest} (${Object.keys(byMatchId).length} matchs)`);
for (const row of moved) {
  console.log(
    `  ${row.matchId} ${row.fixture} joué ${row.playedOn} : journée calendrier ${row.kickMatchday} → période RBFA ${row.period} (fiche journée ${row.rbfaMatchday})`
  );
}
