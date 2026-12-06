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
  assists: number;
  goalsPerMatch: number;
  minutesPerGoal: number | null;
  yellowCards: number;
  secondYellows: number;
  redDirect: number;
};

/** Données prêtes pour le sélecteur client (clubs + joueurs). */
export function buildCompareCatalog(allMatches: Match[]) {
  const standings = computeStandings(allMatches);
  const rankByTeam = new Map(
    standings.map((row, index) => [row.teamId, index + 1])
  );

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

  const teamName = (id: TeamId) =>
    teams.find((t) => t.id === id)?.shortName ?? id;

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
        teamName: teamName(player.teamId),
        number: player.number,
        position: positionLabel(player.position),
        appearances,
        starts: stats?.starts ?? 0,
        subsIn: stats?.subsIn ?? 0,
        minutes,
        avgMinutes: appearances > 0 ? Math.round(minutes / appearances) : 0,
        goals,
        assists: stats?.assists ?? 0,
        goalsPerMatch: appearances > 0 ? goals / appearances : 0,
        minutesPerGoal:
          goals > 0 && minutes > 0 ? Math.round(minutes / goals) : null,
        yellowCards: stats?.yellowCards ?? 0,
        secondYellows,
        redDirect: Math.max(0, redCards - secondYellows),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name, "fr"));

  return { clubs, joueurs };
}
