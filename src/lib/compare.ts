import { players, teams } from "@/data/championship";
import type { Match, TeamId } from "@/data/types";
import {
  computeStandings,
  getPlayerStats,
  getTeamSeasonStats,
  playerDisplayName,
  positionLabel,
  type TeamFormResult,
} from "@/lib/stats";

export type CompareMode = "clubs" | "joueurs";

export type ClubCompareEntry = {
  id: string;
  name: string;
  shortName: string;
  rank: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  points: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  cleanSheets: number;
  failedToScore: number;
  yellowCards: number;
  redCards: number;
  goalsPerGame: number;
  concededPerGame: number;
  pointsPerGame: number;
  form: TeamFormResult[];
};

/** Match terminé allégé pour le H2H côté client. */
export type SlimFinishedMatch = {
  id: string;
  date: string;
  matchday: number;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
};

export type PlayerRecentMatch = {
  matchId: string;
  date: string;
  matchday: number;
  opponentId: string;
  opponentShort: string;
  home: boolean;
  teamGoals: number;
  oppGoals: number;
  result: TeamFormResult;
  minutes: number;
  started: boolean;
  goals: number;
  yellowCards: number;
  redCards: number;
};

export type PlayerCompareEntry = {
  id: string;
  name: string;
  teamId: string;
  teamName: string;
  number: number;
  position: string;
  appearances: number;
  starts: number;
  subsIn: number;
  minutes: number;
  avgMinutes: number;
  goals: number;
  penalties: number;
  assists: number;
  goalsPerMatch: number;
  minutesPerGoal: number | null;
  yellowCards: number;
  secondYellows: number;
  redDirect: number;
  /** 5 derniers matchs joués (plus récent en premier). */
  recent: PlayerRecentMatch[];
};

export type ClubH2HSummary = {
  played: number;
  aWins: number;
  bWins: number;
  draws: number;
  aGoals: number;
  bGoals: number;
  meetings: SlimFinishedMatch[];
};

/** Historique face-à-face A vs B (meetings du plus récent au plus ancien). */
export function summarizeClubH2H(
  teamA: string,
  teamB: string,
  finished: SlimFinishedMatch[]
): ClubH2HSummary {
  const meetings = finished
    .filter(
      (m) =>
        (m.homeTeamId === teamA && m.awayTeamId === teamB) ||
        (m.homeTeamId === teamB && m.awayTeamId === teamA)
    )
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) || b.matchday - a.matchday
    );

  let aWins = 0;
  let bWins = 0;
  let draws = 0;
  let aGoals = 0;
  let bGoals = 0;

  for (const m of meetings) {
    const aScore = m.homeTeamId === teamA ? m.homeScore : m.awayScore;
    const bScore = m.homeTeamId === teamB ? m.homeScore : m.awayScore;
    aGoals += aScore;
    bGoals += bScore;
    if (aScore > bScore) aWins += 1;
    else if (bScore > aScore) bWins += 1;
    else draws += 1;
  }

  return {
    played: meetings.length,
    aWins,
    bWins,
    draws,
    aGoals,
    bGoals,
    meetings,
  };
}

function teamShort(id: TeamId) {
  return teams.find((t) => t.id === id)?.shortName ?? id;
}

function listPlayerRecent(
  playerId: string,
  teamId: TeamId,
  allMatches: Match[],
  limit = 5
): PlayerRecentMatch[] {
  const finished = allMatches
    .filter(
      (m) =>
        (m.status === "finished" || m.status === "live") &&
        m.homeScore != null &&
        m.awayScore != null
    )
    .sort(
      (a, b) =>
        b.date.localeCompare(a.date) ||
        b.kickoff.localeCompare(a.kickoff)
    );

  const out: PlayerRecentMatch[] = [];

  for (const match of finished) {
    if (out.length >= limit) break;

    const app = match.appearances?.find((a) => a.playerId === playerId);
    const involved =
      Boolean(app) ||
      match.events.some(
        (e) => e.playerId === playerId || e.assistId === playerId
      );
    if (!involved) continue;

    const sideTeamId = app?.teamId ?? teamId;
    if (match.homeTeamId !== sideTeamId && match.awayTeamId !== sideTeamId) {
      continue;
    }

    const sideHome = match.homeTeamId === sideTeamId;
    const teamGoals = sideHome ? match.homeScore! : match.awayScore!;
    const oppGoals = sideHome ? match.awayScore! : match.homeScore!;
    const opponentId = sideHome ? match.awayTeamId : match.homeTeamId;
    const result: TeamFormResult =
      teamGoals > oppGoals ? "W" : teamGoals < oppGoals ? "L" : "D";

    const goals = match.events.filter(
      (e) => e.type === "goal" && e.playerId === playerId
    ).length;
    const yellowCards = match.events.filter(
      (e) =>
        (e.type === "yellow" || e.type === "second_yellow") &&
        e.playerId === playerId
    ).length;
    const redCards = match.events.filter(
      (e) =>
        (e.type === "red" || e.type === "second_yellow") &&
        e.playerId === playerId
    ).length;

    out.push({
      matchId: match.id,
      date: match.date,
      matchday: match.matchday,
      opponentId,
      opponentShort: teamShort(opponentId),
      home: sideHome,
      teamGoals,
      oppGoals,
      result,
      minutes: app ? Math.max(0, app.minutes || 0) : involved ? 90 : 0,
      started: app ? Boolean(app.started) : true,
      goals,
      yellowCards,
      redCards,
    });
  }

  return out;
}

/** Données prêtes pour le sélecteur client (clubs + joueurs). */
export function buildCompareCatalog(allMatches: Match[]) {
  const standings = computeStandings(allMatches);
  const rankByTeam = new Map(
    standings.map((row, index) => [row.teamId, index + 1])
  );

  const finishedMatches: SlimFinishedMatch[] = allMatches
    .filter(
      (m) =>
        m.status === "finished" &&
        m.homeScore != null &&
        m.awayScore != null
    )
    .map((m) => ({
      id: m.id,
      date: m.date,
      matchday: m.matchday,
      homeTeamId: m.homeTeamId,
      awayTeamId: m.awayTeamId,
      homeScore: m.homeScore!,
      awayScore: m.awayScore!,
    }));

  const clubs: ClubCompareEntry[] = teams
    .map((team) => {
      const season = getTeamSeasonStats(team.id, allMatches, 5);
      return {
        id: team.id,
        name: team.name,
        shortName: team.shortName,
        rank: rankByTeam.get(team.id) ?? standings.length,
        played: season.played,
        won: season.won,
        drawn: season.drawn,
        lost: season.lost,
        points: season.points,
        goalsFor: season.goalsFor,
        goalsAgainst: season.goalsAgainst,
        goalDiff: season.goalDiff,
        cleanSheets: season.cleanSheets,
        failedToScore: season.failedToScore,
        yellowCards: season.yellowCards,
        redCards: season.redCards,
        goalsPerGame: season.goalsPerGame,
        concededPerGame: season.concededPerGame,
        pointsPerGame: season.played ? season.points / season.played : 0,
        form: season.form,
      };
    })
    .sort((a, b) => a.rank - b.rank);

  const joueurs: PlayerCompareEntry[] = players
    .map((player) => {
      const stats = getPlayerStats(player.id, allMatches);
      const appearances = stats?.appearances ?? 0;
      const minutes = stats?.minutes ?? 0;
      const goals = stats?.goals ?? 0;
      const secondYellows = stats?.secondYellows ?? 0;
      const redCards = stats?.redCards ?? 0;
      return {
        id: player.id,
        name: playerDisplayName(player),
        teamId: player.teamId,
        teamName: teamShort(player.teamId),
        number: player.number,
        position: positionLabel(player.position),
        appearances,
        starts: stats?.starts ?? 0,
        subsIn: stats?.subsIn ?? 0,
        minutes,
        avgMinutes: appearances > 0 ? Math.round(minutes / appearances) : 0,
        goals,
        penalties: stats?.penalties ?? 0,
        assists: stats?.assists ?? 0,
        goalsPerMatch: appearances > 0 ? goals / appearances : 0,
        minutesPerGoal:
          goals > 0 && minutes > 0 ? Math.round(minutes / goals) : null,
        yellowCards: stats?.yellowCards ?? 0,
        secondYellows,
        redDirect: Math.max(0, redCards - secondYellows),
        recent: listPlayerRecent(player.id, player.teamId, allMatches, 5),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));

  return { clubs, joueurs, finishedMatches };
}
