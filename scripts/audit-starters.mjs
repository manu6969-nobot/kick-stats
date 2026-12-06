#!/usr/bin/env node
/**
 * Vérifie que chaque équipe a bien 11 titulaires (started:true) sur chaque match
 * ayant une feuille de composition.
 *
 * Usage: node scripts/audit-starters.mjs [--json]
 */
import { readFileSync } from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const asJson = process.argv.includes("--json");

const live = JSON.parse(
  readFileSync(path.join(ROOT, "data/live-results.json"), "utf8")
);
const champ = readFileSync(
  path.join(ROOT, "src/data/championship.ts"),
  "utf8"
);

const teamNames = {};
const tsrc = champ.slice(
  champ.indexOf("export const teams"),
  champ.indexOf("export const players")
);
const tre =
  /\{\s*id:\s*"([^"]+)"\s*,\s*name:\s*"([^"]+)"\s*,\s*shortName:\s*"([^"]+)"/g;
let tm;
while ((tm = tre.exec(tsrc))) {
  teamNames[tm[1]] = { name: tm[2], short: tm[3] };
}

const base = new Map();
const chunks = champ.split(/\{\s*\n\s*id:\s*"(m\d+)"/);
for (let i = 1; i < chunks.length; i += 2) {
  const id = chunks[i];
  const body = chunks[i + 1] || "";
  const home = body.match(/homeTeamId:\s*"([^"]+)"/)?.[1];
  const away = body.match(/awayTeamId:\s*"([^"]+)"/)?.[1];
  const md = Number(body.match(/matchday:\s*(\d+)/)?.[1] || 0);
  const date = body.match(/date:\s*"([^"]+)"/)?.[1];
  if (home && away) base.set(id, { homeTeamId: home, awayTeamId: away, matchday: md, date });
}

const hist = new Map();
const issues = [];
let withApps = 0;
let finished = 0;

for (const [id, m] of Object.entries(live.matches || {})) {
  const meta = base.get(id);
  if (!meta) continue;
  const hasScore = m.homeScore != null && m.awayScore != null;
  if (!hasScore && m.status !== "finished") continue;
  finished += 1;
  const apps = m.appearances || [];
  if (!apps.length) continue;
  withApps += 1;
  for (const teamId of [meta.homeTeamId, meta.awayTeamId]) {
    const starters = apps.filter((a) => a.teamId === teamId && a.started).length;
    const bench = apps.filter((a) => a.teamId === teamId && !a.started).length;
    hist.set(starters, (hist.get(starters) ?? 0) + 1);
    if (starters !== 11) {
      issues.push({
        matchId: id,
        matchday: meta.matchday,
        date: meta.date,
        teamId,
        team: teamNames[teamId]?.short || teamId,
        teamName: teamNames[teamId]?.name || teamId,
        side: teamId === meta.homeTeamId ? "domicile" : "extérieur",
        starters,
        bench,
        delta: starters - 11,
        score: `${m.homeScore}-${m.awayScore}`,
        home: teamNames[meta.homeTeamId]?.short,
        away: teamNames[meta.awayTeamId]?.short,
      });
    }
  }
}

issues.sort(
  (a, b) =>
    a.starters - b.starters ||
    a.matchday - b.matchday ||
    a.matchId.localeCompare(b.matchId)
);

const byTeamMap = new Map();
for (const i of issues) {
  const cur = byTeamMap.get(i.teamId) || {
    teamId: i.teamId,
    team: i.team,
    name: i.teamName,
    under: 0,
    over: 0,
    sides: 0,
    minStarters: i.starters,
    maxStarters: i.starters,
  };
  cur.sides += 1;
  cur.minStarters = Math.min(cur.minStarters, i.starters);
  cur.maxStarters = Math.max(cur.maxStarters, i.starters);
  if (i.starters < 11) cur.under += 1;
  else cur.over += 1;
  byTeamMap.set(i.teamId, cur);
}

const report = {
  updatedAt: live.updatedAt,
  finished,
  matchesWithAppearances: withApps,
  sidesChecked: withApps * 2,
  sidesWith11: hist.get(11) ?? 0,
  sidesNot11: issues.length,
  pctOk: +(((100 * (hist.get(11) ?? 0)) / Math.max(1, withApps * 2))).toFixed(1),
  histogram: Object.fromEntries([...hist.entries()].sort((a, b) => a[0] - b[0])),
  byTeam: [...byTeamMap.values()].sort((a, b) => b.sides - a.sides),
  issues,
};

if (asJson) {
  console.log(JSON.stringify(report, null, 2));
} else {
  console.log("=== TITULAIRES PAR ÉQUIPE (11 attendus) ===");
  console.log({
    updatedAt: report.updatedAt,
    finished: report.finished,
    matchesWithAppearances: report.matchesWithAppearances,
    sidesChecked: report.sidesChecked,
    sidesWith11: report.sidesWith11,
    sidesNot11: report.sidesNot11,
    pctOk: `${report.pctOk} %`,
    histogram: report.histogram,
  });
  console.log("\n=== PAR CLUB ===");
  console.table(report.byTeam);
  console.log(`\n=== ÉCARTS (${issues.length}) ===`);
  for (const i of issues) {
    console.log(
      `${i.matchId.padEnd(5)} J${String(i.matchday).padStart(2)} ${i.home}-${i.away} ${i.score} | ${i.team} ${i.side}: ${i.starters} tit. (Δ${i.delta > 0 ? "+" : ""}${i.delta}) +${i.bench} banc`
    );
  }
  if (issues.length) process.exitCode = 1;
}
