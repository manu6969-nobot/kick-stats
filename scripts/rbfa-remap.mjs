#!/usr/bin/env node
/**
 * Re-mappe data/rbfa-raw.json → live-results (sans rappeler l’API).
 * Corrige notamment le mapping VAUX-SUR-SURE.
 *
 *   node scripts/rbfa-remap.mjs --apply
 */
import { readFileSync, writeFileSync, existsSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { extractAppearances } from "./rbfa-appearances.mjs";
import { findPlayerId } from "./rbfa-player-match.mjs";
import { isStaffOnlyEvent } from "./rbfa-staff.mjs";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APPLY = process.argv.includes("--apply");

const ALIASES = {
  "372427": "vaux-sur-sure", // R.E.S. VAUX-SUR-SURE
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

function loadChampionship() {
  const src = readFileSync(path.join(ROOT, "src/data/championship.ts"), "utf8");
  const teams = [];
  const teamRe =
    /\{\s*id:\s*"([^"]+)",\s*name:\s*"([^"]+)",\s*shortName:\s*"([^"]+)"/g;
  let m;
  while ((m = teamRe.exec(src))) {
    teams.push({ id: m[1], name: m[2], shortName: m[3] });
  }
  const players = [];
  const playerRe =
    /\{\s*id:\s*"(p-[^"]+)",\s*teamId:\s*"([^"]+)",\s*number:\s*(\d+),\s*firstName:\s*"([^"]*)",\s*lastName:\s*"([^"]*)"/g;
  while ((m = playerRe.exec(src))) {
    players.push({
      id: m[1],
      teamId: m[2],
      number: Number(m[3]),
      firstName: m[4],
      lastName: m[5],
    });
  }
  const matches = [];
  const matchRe =
    /\{\s*id:\s*"(m\d+)",\s*matchday:\s*(\d+),\s*date:\s*"([^"]+)",\s*kickoff:\s*"([^"]+)",\s*status:\s*"([^"]+)",\s*homeTeamId:\s*"([^"]+)",\s*awayTeamId:\s*"([^"]+)"/g;
  while ((m = matchRe.exec(src))) {
    matches.push({
      id: m[1],
      matchday: Number(m[2]),
      date: m[3],
      kickoff: m[4],
      status: m[5],
      homeTeamId: m[6],
      awayTeamId: m[7],
    });
  }
  return { teams, players, matches };
}

function mapEventKind(kind) {
  const k = String(kind || "")
    .toLowerCase()
    .replace(/[_\s-]+/g, "");
  if (k === "goal" || k === "penalty") return "goal";
  if (k === "owngoal") return "own_goal";
  if (k === "yellow") return "yellow";
  if (k === "secondyellow" || k === "yellowred") return "second_yellow";
  if (k === "red") return "red";
  if (k === "in") return "sub_in";
  if (k === "out") return "sub_out";
  return null;
}

function eventDetail(kind, firstName, lastName) {
  const name = `${firstName || ""} ${lastName || ""}`.trim();
  const k = String(kind || "")
    .toLowerCase()
    .replace(/[_\s-]+/g, "");
  if (k === "penalty") return name ? `penalty · ${name}` : "penalty";
  if (k === "owngoal") return name ? `CSC · ${name}` : "CSC";
  return name || undefined;
}

function flattenEvents(detail, homeKickId, awayKickId, players) {
  const out = [];
  const rbfaHome = detail.homeTeam?.id;
  for (const group of detail.events || []) {
    // RBFA: la minute est sur GroupedEvents, pas sur MatchDetailEvent.
    const groupMinute = Number(group.minute) || 0;
    for (const side of ["home", "away"]) {
      for (const ev of group[side] || []) {
        const type = mapEventKind(ev.kind);
        if (!type) continue;
        if (isStaffOnlyEvent(detail, ev.firstName || "", ev.lastName || "")) {
          continue;
        }
        const teamId =
          ev.teamId === rbfaHome || side === "home" ? homeKickId : awayKickId;
        const minute = Number(ev.minute) || groupMinute;
        out.push({
          id: `rbfa-${detail.id}-${minute}-${ev.kind}-${ev.lastName || "x"}`,
          minute,
          type,
          teamId,
          playerId: findPlayerId(
            players,
            teamId,
            ev.firstName || "",
            ev.lastName || ""
          ),
          detail: eventDetail(ev.kind, ev.firstName, ev.lastName),
        });
      }
    }
  }
  return out.sort((a, b) => a.minute - b.minute);
}

const champ = loadChampionship();
const byId = Object.fromEntries(champ.teams.map((t) => [t.id, t]));
const raw = JSON.parse(readFileSync(path.join(ROOT, "data/rbfa-raw.json"), "utf8"));
const existingLivePath = path.join(ROOT, "data/live-results.json");
const existingLive = existsSync(existingLivePath)
  ? JSON.parse(readFileSync(existingLivePath, "utf8"))
  : { matches: {} };

function isOpenKickMatch(x) {
  if (x.status === "finished" || x.status === "live") return false;
  const lr = existingLive.matches?.[x.id];
  if (lr && (lr.status === "finished" || lr.status === "live")) return false;
  return x.status === "scheduled" || x.status === "postponed";
}

const teamMap = {};
for (const [rid, row] of Object.entries(raw.teamMap || {})) {
  const kickId = ALIASES[rid] || row.kickId;
  teamMap[rid] = {
    ...row,
    kickId,
    kickName: byId[kickId]?.name || row.kickName,
  };
}

const live = { updatedAt: new Date().toISOString(), matches: {} };
const mapped = [];
const unmatched = [];
const dateFixes = [];

for (const m of raw.calendar || []) {
  const detail = raw.details?.[m.id];
  const homeRbfa = m.homeTeam || detail?.homeTeam;
  const awayRbfa = m.awayTeam || detail?.awayTeam;
  const homeId = teamMap[homeRbfa?.id]?.kickId;
  const awayId = teamMap[awayRbfa?.id]?.kickId;
  const start = m.startTime || detail?.startTime || "";
  const dateIso = start.slice(0, 10);
  const outcome = detail?.outcome || m.outcome || {};
  const finished =
    detail?.state === "finished" ||
    outcome.status === "finished" ||
    outcome.isFinished ||
    (outcome.homeTeamGoals != null && outcome.awayTeamGoals != null);

  if (!homeId || !awayId) {
    unmatched.push({
      rbfaId: m.id,
      date: dateIso,
      home: homeRbfa?.name,
      away: awayRbfa?.name,
      reason: "équipe non mappée",
    });
    continue;
  }

  const sameFixture = (x) =>
    x.homeTeamId === homeId && x.awayTeamId === awayId;
  let kickMatch = champ.matches.find(
    (x) => x.date === dateIso && sameFixture(x)
  );
  if (!kickMatch && dateIso) {
    const t = Date.parse(dateIso);
    if (Number.isFinite(t)) {
      kickMatch = [-1, 1, -2, 2]
        .map((d) => new Date(t + d * 86400000).toISOString().slice(0, 10))
        .map((d) =>
          champ.matches.find((x) => x.date === d && sameFixture(x))
        )
        .find(Boolean);
    }
  }
  if (!kickMatch) {
    // Report RBFA : date déplacée, même confrontations
    kickMatch = champ.matches.find((x) => sameFixture(x) && isOpenKickMatch(x));
  }
  if (!kickMatch) {
    unmatched.push({
      rbfaId: m.id,
      date: dateIso,
      home: byId[homeId]?.name,
      away: byId[awayId]?.name,
      reason: "pas de match kick-stats à cette date",
    });
    continue;
  }
  // Synchronise la date kick-stats si RBFA a reporté le match
  if (dateIso && kickMatch.date !== dateIso && isOpenKickMatch(kickMatch)) {
    const kickoff =
      (start.match(/T(\d{2}:\d{2})/) || [])[1] || kickMatch.kickoff;
    dateFixes.push({
      id: kickMatch.id,
      from: kickMatch.date,
      to: dateIso,
      kickoff,
    });
    kickMatch.date = dateIso;
    kickMatch.kickoff = kickoff;
  }
  if (!finished) continue;

  const events = detail
    ? flattenEvents(detail, homeId, awayId, champ.players)
    : [];
  const appearances = detail
    ? extractAppearances(detail, homeId, awayId, (teamId, firstName, lastName) =>
        findPlayerId(champ.players, teamId, firstName, lastName)
      )
    : [];
  const officials = (detail?.officials || [])
    .filter((o) => o && o.personAssigned !== false && (o.firstName || o.lastName))
    .map((o) => ({
      firstName: o.firstName || "",
      lastName: o.lastName || "",
      role: o.function || "referee",
    }));
  live.matches[kickMatch.id] = {
    status: "finished",
    homeScore: outcome.homeTeamGoals ?? null,
    awayScore: outcome.awayTeamGoals ?? null,
    events,
    officials,
    appearances,
  };
  mapped.push({
    kickId: kickMatch.id,
    rbfaId: m.id,
    score: `${outcome.homeTeamGoals}-${outcome.awayTeamGoals}`,
    events: events.length,
  });
}

const outPath = path.join(ROOT, "data/live-results.from-rbfa.json");
writeFileSync(outPath, JSON.stringify(live, null, 2) + "\n");
writeFileSync(
  path.join(ROOT, "data/rbfa-team-map.json"),
  JSON.stringify(teamMap, null, 2) + "\n"
);

raw.teamMap = teamMap;
raw.mapped = mapped;
raw.unmatched = unmatched;
raw.dateFixes = dateFixes;
writeFileSync(
  path.join(ROOT, "data/rbfa-raw.json"),
  JSON.stringify(raw, null, 2) + "\n"
);

if (APPLY && dateFixes.length) {
  let champSrc = readFileSync(
    path.join(ROOT, "src/data/championship.ts"),
    "utf8"
  );
  let patched = 0;
  for (const fix of dateFixes) {
    const re = new RegExp(
      `(id:\\s*"${fix.id}",\\s*matchday:\\s*\\d+,\\s*)date:\\s*"[^"]+",\\s*kickoff:\\s*"[^"]+",\\s*status:\\s*"[^"]+"`
    );
    if (!re.test(champSrc)) continue;
    champSrc = champSrc.replace(
      re,
      `$1date: "${fix.to}",\n    kickoff: "${fix.kickoff}",\n    status: "scheduled"`
    );
    patched += 1;
    console.log(
      `Date ${fix.id}: ${fix.from} → ${fix.to} ${fix.kickoff}`
    );
  }
  if (patched) {
    writeFileSync(path.join(ROOT, "src/data/championship.ts"), champSrc);
    console.log(`Championship dates sync: ${patched}`);
  }
} else if (dateFixes.length) {
  console.log(
    `Reports détectés (dry-run, passe --apply pour écrire): ${dateFixes
      .map((f) => `${f.id} ${f.from}→${f.to}`)
      .join(", ")}`
  );
}

console.log(`Mappés: ${mapped.length} · Non mappés: ${unmatched.length}`);
console.log(`Écrit ${outPath}`);

if (APPLY) {
  const dest = path.join(ROOT, "data/live-results.json");
  let existing = { updatedAt: live.updatedAt, matches: {} };
  if (existsSync(dest)) existing = JSON.parse(readFileSync(dest, "utf8"));
  // Remplace les résultats issus de RBFA (tous les matchs mappés) + garde le reste
  existing.updatedAt = live.updatedAt;
  existing.matches = { ...existing.matches, ...live.matches };
  writeFileSync(dest, JSON.stringify(existing, null, 2) + "\n");
  console.log(
    `Appliqué ${dest} (${Object.keys(existing.matches).length} entrées)`
  );
}
